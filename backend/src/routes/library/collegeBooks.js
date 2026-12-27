import { Router } from "express";
import multer from "multer";
import * as XLSX from "xlsx";
import { requireAuth, requireLibraryAdmin } from "../../middleware/authMiddleware.js";
import { sendGenericError } from "../../utils/errorHandler.js";
import { appCache } from "../../utils/cache.js";
import {
  cleanAccession,
  getBooksAdminClient,
  getBooksReadClient,
  isMissingColumnError,
  normalizeHeader,
} from "./helpers.js";

const router = Router();
const excelUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

const BOOKS_DEPTS_CACHE_KEY = "college_books:departments";
const BOOKS_DEPTS_TTL_MS = 5 * 60 * 1000;
const BOOKS_LIST_CACHE_PREFIX = "college_books:list:";
const BOOKS_LIST_TTL_MS = 30 * 1000;

function invalidateCollegeBooksCaches() {
  appCache.invalidatePrefix("college_books:");
}

async function getCachedDepartments(client) {
  return appCache.getOrSet(
    BOOKS_DEPTS_CACHE_KEY,
    async () => {
      const { data: rpcDepts, error: rpcErr } = await client.rpc(
        "get_distinct_college_book_departments",
      );
      if (!rpcErr && Array.isArray(rpcDepts)) {
        return rpcDepts.map((r) => String(r.department || "").trim()).filter(Boolean);
      }
      const { data: deptRows } = await client
        .from("college_books")
        .select("department")
        .not("department", "is", null)
        .neq("department", "")
        .limit(5000);
      return Array.from(
        new Set((deptRows || []).map((r) => String(r.department).trim()).filter(Boolean)),
      ).sort((a, b) => a.localeCompare(b));
    },
    BOOKS_DEPTS_TTL_MS,
  );
}

router.get("/college-books", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();
    const department = String(req.query.department || "").trim();
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);
    const offset = Math.max(Number(req.query.offset) || 0, 0);

    const cacheKey = `${BOOKS_LIST_CACHE_PREFIX}${JSON.stringify({
      q: q.toLowerCase(),
      department: department.toLowerCase(),
      limit,
      offset,
    })}`;

    const result = await appCache.getOrSet(
      cacheKey,
      async () => {
        const client = getBooksReadClient();
        const buildQuery = (withCopies) => {
          const cols = withCopies
            ? "id, s_no, accession_number, title, author, department, total_copies, available_copies"
            : "id, s_no, accession_number, title, author, department";
          let query = client
            .from("college_books")
            .select(cols, { count: "exact" })
            .order("s_no", { ascending: true, nullsFirst: false })
            .order("accession_number", { ascending: true })
            .range(offset, offset + limit - 1);

          if (department && department !== "all") {
            query = query.ilike("department", department);
          }

          if (q) {
            const safeQ = q.replace(/[%_,()]/g, " ").trim();
            if (safeQ) {
              query = query.or(
                `title.ilike.%${safeQ}%,author.ilike.%${safeQ}%,accession_number.ilike.%${safeQ}%,department.ilike.%${safeQ}%`,
              );
            }
          }
          return query;
        };

        let { data, error, count } = await buildQuery(true);
        if (error && isMissingColumnError(error)) {
          const fallback = await buildQuery(false);
          data = (fallback.data || []).map((b) => ({
            ...b,
            total_copies: 1,
            available_copies: 1,
          }));
          error = fallback.error;
          count = fallback.count;
        }
        if (error) throw error;

        const departments = await getCachedDepartments(client);
        return {
          count: data?.length || 0,
          total: count ?? data?.length ?? 0,
          departments,
          data: data || [],
        };
      },
      BOOKS_LIST_TTL_MS,
    );

    res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    res.json({
      success: true,
      count: result.count,
      total: result.total,
      departments: result.departments,
      data: result.data,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CollegeBooksSearchError",
      status: 500,
      req,
      message: "Failed to load college library books. Please try again.",
    });
  }
});

router.post("/college-books", requireAuth, requireLibraryAdmin, async (req, res) => {
  try {
    const accession = cleanAccession(req.body?.accession_number);
    const title = String(req.body?.title || "").trim();
    const author = String(req.body?.author || "").trim() || null;
    const department = String(req.body?.department || "").trim() || null;
    const sNoNum = parseInt(String(req.body?.s_no ?? "").trim(), 10);
    const totalCopies = Math.max(parseInt(String(req.body?.total_copies ?? 1), 10) || 1, 1);

    if (!accession || !title) {
      return res.status(400).json({
        success: false,
        error: "Accession number and book title are required.",
      });
    }

    const adminClient = getBooksAdminClient();
    const payload = {
      s_no: Number.isFinite(sNoNum) ? sNoNum : null,
      accession_number: accession,
      title,
      author,
      department,
      total_copies: totalCopies,
      available_copies: totalCopies,
    };

    const { data, error } = await adminClient
      .from("college_books")
      .insert([payload])
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          error: `A book with accession number "${accession}" already exists.`,
        });
      }
      throw error;
    }

    invalidateCollegeBooksCaches();
    res.status(201).json({
      success: true,
      message: "Book added to catalog successfully.",
      data,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CollegeBooksCreateError",
      status: 500,
      req,
      message: "Failed to add book to catalog. Please try again.",
    });
  }
});

router.patch("/college-books/:id", requireAuth, requireLibraryAdmin, async (req, res) => {
  try {
    const adminClient = getBooksAdminClient();
    const updates = {};

    if (req.body?.title !== undefined) {
      const title = String(req.body.title).trim();
      if (!title) {
        return res.status(400).json({ success: false, error: "Title cannot be empty." });
      }
      updates.title = title;
    }
    if (req.body?.author !== undefined) {
      updates.author = String(req.body.author).trim() || null;
    }
    if (req.body?.department !== undefined) {
      updates.department = String(req.body.department).trim() || null;
    }
    if (req.body?.total_copies !== undefined) {
      updates.total_copies = Math.max(parseInt(req.body.total_copies, 10) || 1, 1);
    }
    if (req.body?.available_copies !== undefined) {
      updates.available_copies = Math.max(parseInt(req.body.available_copies, 10) || 0, 0);
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, error: "No updates provided." });
    }

    if (
      updates.total_copies !== undefined &&
      updates.available_copies !== undefined &&
      updates.available_copies > updates.total_copies
    ) {
      updates.available_copies = updates.total_copies;
    }

    const { data, error } = await adminClient
      .from("college_books")
      .update(updates)
      .eq("id", req.params.id)
      .select("*")
      .single();

    if (error) throw error;
    invalidateCollegeBooksCaches();
    res.json({
      success: true,
      message: "Book updated successfully.",
      data,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CollegeBooksUpdateError",
      status: 500,
      req,
      message: "Failed to update book. Please try again.",
    });
  }
});

router.post(
  "/college-books/import",
  requireAuth,
  requireLibraryAdmin,
  excelUpload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res
          .status(400)
          .json({ success: false, error: "Please upload an Excel or CSV file." });
      }

      const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet) {
        return res
          .status(400)
          .json({ success: false, error: "Uploaded file contains no sheets." });
      }

      const rows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], {
        defval: "",
        raw: false,
      });

      if (!rows.length) {
        return res.status(400).json({ success: false, error: "Uploaded file is empty." });
      }

      const prepared = [];
      let skipped = 0;

      for (const rawRow of rows) {
        const mapped = {};
        for (const [k, v] of Object.entries(rawRow)) {
          mapped[normalizeHeader(k)] = v;
        }

        const rawSno = mapped.sno ?? mapped.srno ?? mapped.slno ?? "";
        const sNoNum = parseInt(String(rawSno).trim(), 10);
        const accession = cleanAccession(
          mapped.accessionnumber ?? mapped.accessionno ?? mapped.accno ?? mapped.accession ?? "",
        );
        const title = String(mapped.title ?? mapped.booktitle ?? mapped.name ?? "").trim();
        const author = String(mapped.author ?? mapped.authors ?? mapped.writer ?? "").trim();
        const department = String(mapped.department ?? mapped.dept ?? mapped.branch ?? "").trim();

        if (!accession || !title) {
          skipped++;
          continue;
        }

        prepared.push({
          s_no: Number.isFinite(sNoNum) ? sNoNum : null,
          accession_number: accession,
          title,
          author: author || null,
          department: department || null,
        });
      }

      if (!prepared.length) {
        return res.status(400).json({
          success: false,
          error:
            "No valid rows found. Ensure columns include: S.No:, Accession number, Title, Author, Department.",
        });
      }

      // Deduplicate by accession_number (last row wins)
      const uniqueRows = Array.from(
        new Map(prepared.map((row) => [row.accession_number, row])).values(),
      );

      const adminClient = getBooksAdminClient();
      const CHUNK_SIZE = 500;
      let importedCount = 0;

      for (let i = 0; i < uniqueRows.length; i += CHUNK_SIZE) {
        const chunk = uniqueRows.slice(i, i + CHUNK_SIZE);
        const { error } = await adminClient
          .from("college_books")
          .upsert(chunk, { onConflict: "accession_number" });
        if (error) throw error;
        importedCount += chunk.length;
      }

      invalidateCollegeBooksCaches();
      res.json({
        success: true,
        message: `Imported ${importedCount} book(s) successfully.`,
        importedCount,
        skippedCount: skipped,
      });
    } catch (error) {
      return sendGenericError(res, error, {
        context: "CollegeBooksImportError",
        status: 500,
        req,
        message: "Failed to import college books. Please verify the file format and try again.",
      });
    }
  },
);

router.delete("/college-books/:id", requireAuth, requireLibraryAdmin, async (req, res) => {
  try {
    const adminClient = getBooksAdminClient();
    const { error } = await adminClient.from("college_books").delete().eq("id", req.params.id);
    if (error) throw error;
    invalidateCollegeBooksCaches();
    res.json({ success: true, message: "Book deleted successfully." });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CollegeBooksDeleteError",
      status: 500,
      req,
      message: "Failed to delete book from catalog. Please try again.",
    });
  }
});

export default router;
