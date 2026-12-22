import { Router } from "express";
import multer from "multer";
import * as XLSX from "xlsx";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import { getSupabaseAdminClient, supabase } from "../services/supabase.js";
import {
  getLibraryItemsFromDB,
  addLibraryItemToDB,
  deleteLibraryItemFromDB,
} from "../services/dbStore.js";
import {
  GENERIC_ERROR_MESSAGE,
  logPrivateError,
  sendGenericError,
} from "../utils/errorHandler.js";

const router = Router();
const excelUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

function normalizeHeader(key) {
  return String(key || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function cleanAccession(val) {
  return String(val ?? "")
    .trim()
    .replace(/^['"]+|['"]+$/g, "")
    .trim();
}

function getBooksReadClient() {
  return getSupabaseAdminClient() || supabase;
}

function getBooksAdminClient() {
  const adminClient = getSupabaseAdminClient();
  if (!adminClient) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is required for college books write operations.",
    );
  }
  return adminClient;
}

// GET /api/library/college-books - Search college library catalog (no images)
router.get("/college-books", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();
    const department = String(req.query.department || "").trim();
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);
    const offset = Math.max(Number(req.query.offset) || 0, 0);

    const client = getBooksReadClient();
    let query = client
      .from("college_books")
      .select("id, s_no, accession_number, title, author, department", {
        count: "exact",
      })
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

    const { data, error, count } = await query;
    if (error) throw error;

    // Fetch distinct departments for dropdown filter
    const { data: deptRows } = await client
      .from("college_books")
      .select("department")
      .not("department", "is", null)
      .neq("department", "")
      .limit(5000);
    const departments = Array.from(
      new Set((deptRows || []).map((r) => String(r.department).trim()).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b));

    res.json({
      success: true,
      count: data?.length || 0,
      total: count ?? data?.length ?? 0,
      departments,
      data: data || [],
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CollegeBooksSearchError",
      status: 500,
      req,
    });
  }
});

// POST /api/library/college-books/import - Bulk import Excel/CSV catalog (Admin only)
router.post(
  "/college-books/import",
  requireAuth,
  requireAdmin,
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
        return res
          .status(400)
          .json({ success: false, error: "Uploaded file is empty." });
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
          mapped.accessionnumber ??
            mapped.accessionno ??
            mapped.accno ??
            mapped.accession ??
            "",
        );
        const title = String(
          mapped.title ?? mapped.booktitle ?? mapped.name ?? "",
        ).trim();
        const author = String(
          mapped.author ?? mapped.authors ?? mapped.writer ?? "",
        ).trim();
        const department = String(
          mapped.department ?? mapped.dept ?? mapped.branch ?? "",
        ).trim();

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

      // Deduplicate within file by accession_number (last row wins)
      const dedupedMap = new Map();
      for (const row of prepared) {
        dedupedMap.set(row.accession_number, row);
      }
      const uniqueRows = Array.from(dedupedMap.values());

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
      });
    }
  },
);

// DELETE /api/library/college-books/:id - Delete single book (Admin only)
router.delete("/college-books/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const adminClient = getBooksAdminClient();
    const { error } = await adminClient
      .from("college_books")
      .delete()
      .eq("id", req.params.id);
    if (error) throw error;
    res.json({ success: true, message: "Book deleted successfully." });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CollegeBooksDeleteError",
      status: 500,
      req,
    });
  }
});

// DELETE /api/library/college-books - Clear all college books (Admin only)
router.delete("/college-books", requireAuth, requireAdmin, async (req, res) => {
  try {
    const adminClient = getBooksAdminClient();
    const { error, count } = await adminClient
      .from("college_books")
      .delete({ count: "exact" })
      .not("id", "is", null);
    if (error) throw error;
    res.json({
      success: true,
      message: `Cleared ${count ?? 0} book(s).`,
      deletedCount: count ?? 0,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CollegeBooksClearError",
      status: 500,
      req,
    });
  }
});

// GET /api/library/portal-credentials - Authenticated institutional portal credentials
router.get("/portal-credentials", requireAuth, (_req, res) => {
  try {
    const raw = process.env.LIBRARY_PORTAL_CREDENTIALS_JSON;
    if (!raw) {
      return res.json({ success: true, data: {} });
    }
    const parsed = JSON.parse(raw);
    return res.json({
      success: true,
      data: parsed && typeof parsed === "object" ? parsed : {},
    });
  } catch (error) {
    console.error("Error parsing LIBRARY_PORTAL_CREDENTIALS_JSON:", error.message);
    return res.json({ success: true, data: {} });
  }
});

// GET /api/library/books - Search live books via Google Books API
router.get("/books", async (req, res) => {
  try {
    const query = String(req.query.q || "computer science").trim() || "computer science";
    const googleApiKey = process.env.GOOGLE_BOOKS_API_KEY;

    let result = { source: "none", books: [] };
    if (googleApiKey) {
      const gbRes = await fetch(
        `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=18&printType=books&key=${encodeURIComponent(googleApiKey)}`,
      );
      if (gbRes.ok) {
        const gbData = await gbRes.json();
        if (gbData && Array.isArray(gbData.items) && gbData.items.length > 0) {
          const books = gbData.items.map((item) => {
            const info = item.volumeInfo || {};
            const rawThumb =
              info.imageLinks?.thumbnail ||
              info.imageLinks?.smallThumbnail ||
              "";
            return {
              key: `gb-${item.id}`,
              title: info.title || "Untitled",
              author: info.authors
                ? info.authors.slice(0, 3).join(", ")
                : "Various Authors",
              firstYear: info.publishedDate
                ? info.publishedDate.slice(0, 4)
                : "N/A",
              metaLabel: info.pageCount
                ? `${info.pageCount} pages`
                : info.publisher || "Google Books",
              coverUrl: rawThumb.replace(/^http:\/\//i, "https://"),
              subjects: info.categories ? info.categories.slice(0, 3) : [],
              readUrl:
                info.previewLink ||
                info.infoLink ||
                `https://books.google.com/books?id=${item.id}`,
            };
          });
          result = { source: "google_books", books };
        }
      }
    }

    res.json({
      success: true,
      source: result.source,
      count: result.books.length,
      data: result.books,
    });
  } catch (error) {
    console.error("Error searching library books:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch library books" });
  }
});

// GET /api/library - List all library items, portals, and books
router.get("/", async (req, res) => {
  try {
    const { category, resourceType, department, search } = req.query;
    const items = await getLibraryItemsFromDB({
      category,
      resourceType,
      department,
      search,
    });
    res.json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (error) {
    return sendGenericError(res, error, { context: "LibraryListError", status: 500, req });
  }
});

// POST /api/library - Add new book or digital repository
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      title,
      author,
      category,
      department,
      resourceType,
      resource_type,
      url,
      coverUrl,
      cover_url,
      badge,
      description,
    } = req.body;
    if (!title || !url) {
      logPrivateError("LibraryCreateValidation", { hasTitle: Boolean(title), hasUrl: Boolean(url) }, req);
      return res
        .status(400)
        .json({ success: false, error: GENERIC_ERROR_MESSAGE });
    }

    const created = await addLibraryItemToDB({
      title,
      author,
      category,
      department,
      resourceType: resourceType || resource_type || "book",
      url,
      coverUrl: coverUrl || cover_url,
      badge,
      description,
    });

    res.status(201).json({
      success: true,
      message: "Library resource added successfully",
      data: created,
    });
  } catch (error) {
    return sendGenericError(res, error, { context: "LibraryCreateError", status: 500, req });
  }
});

// DELETE /api/library/:id - Delete library item
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await deleteLibraryItemFromDB(id);
    res.json({
      success: true,
      message: "Library item deleted successfully",
      id,
    });
  } catch (error) {
    return sendGenericError(res, error, { context: "LibraryDeleteError", status: 500, req });
  }
});

export default router;
