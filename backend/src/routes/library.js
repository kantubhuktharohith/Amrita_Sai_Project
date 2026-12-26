import crypto from "node:crypto";
import { Router } from "express";
import multer from "multer";
import * as XLSX from "xlsx";
import {
  requireAuth,
  requireAdmin,
  requireLibraryAdmin,
} from "../middleware/authMiddleware.js";
import { getSupabaseAdminClient, supabase } from "../services/supabase.js";
import {
  getLibraryItemsFromDB,
  addLibraryItemToDB,
  deleteLibraryItemFromDB,
} from "../services/dbStore.js";
import {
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

function generatePickupCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return `LIB-${code}`;
}

function getTomorrowDateStr() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function getDatePlusDaysStr(days = 14) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function getTodayDateStr() {
  return new Date().toISOString().slice(0, 10);
}

function isMissingColumnError(err) {
  const msg = String(err?.message || "");
  return /column .* does not exist/i.test(msg);
}

// GET /api/library/college-books - Search college library catalog (no images)
router.get("/college-books", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();
    const department = String(req.query.department || "").trim();
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);
    const offset = Math.max(Number(req.query.offset) || 0, 0);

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
      message: "Failed to load college library books. Please try again.",
    });
  }
});

// POST /api/library/college-books - Add single book (Library Admin / Admin)
router.post(
  "/college-books",
  requireAuth,
  requireLibraryAdmin,
  async (req, res) => {
    try {
      const accession = cleanAccession(req.body?.accession_number);
      const title = String(req.body?.title || "").trim();
      const author = String(req.body?.author || "").trim() || null;
      const department = String(req.body?.department || "").trim() || null;
      const sNoNum = parseInt(String(req.body?.s_no ?? "").trim(), 10);
      const totalCopies = Math.max(
        parseInt(String(req.body?.total_copies ?? 1), 10) || 1,
        1,
      );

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
  },
);

// PATCH /api/library/college-books/:id - Update book details / copies (Library Admin / Admin)
router.patch(
  "/college-books/:id",
  requireAuth,
  requireLibraryAdmin,
  async (req, res) => {
    try {
      const adminClient = getBooksAdminClient();
      const updates = {};
      if (req.body?.title !== undefined) {
        const title = String(req.body.title).trim();
        if (!title) {
          return res
            .status(400)
            .json({ success: false, error: "Title cannot be empty." });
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
        const total = Math.max(parseInt(req.body.total_copies, 10) || 1, 1);
        updates.total_copies = total;
      }
      if (req.body?.available_copies !== undefined) {
        const avail = Math.max(parseInt(req.body.available_copies, 10) || 0, 0);
        updates.available_copies = avail;
      }

      if (Object.keys(updates).length === 0) {
        return res
          .status(400)
          .json({ success: false, error: "No updates provided." });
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
  },
);

// POST /api/library/college-books/import - Bulk import Excel/CSV catalog (Library Admin / Admin)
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
        message: "Failed to import college books. Please verify the file format and try again.",
      });
    }
  },
);

// DELETE /api/library/college-books/:id - Delete single book (Library Admin / Admin)
router.delete(
  "/college-books/:id",
  requireAuth,
  requireLibraryAdmin,
  async (req, res) => {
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
        message: "Failed to delete book from catalog. Please try again.",
      });
    }
  },
);

/* =========================================================================
 * BOOK REQUESTS / PICKUP RESERVATIONS (Student + Library Admin)
 * ========================================================================= */

// POST /api/library/requests - Student requests a book from home for next-day pickup
router.post("/requests", requireAuth, async (req, res) => {
  try {
    const bookId = String(req.body?.book_id || "").trim();
    const rawPickupDate = String(req.body?.pickup_date || "").trim();
    const studentNote = String(req.body?.student_note || "").trim().slice(0, 300) || null;

    if (!bookId) {
      return res.status(400).json({
        success: false,
        error: "Please select a book to request.",
      });
    }

    const pickupDate = /^\d{4}-\d{2}-\d{2}$/.test(rawPickupDate)
      ? rawPickupDate
      : getTomorrowDateStr();

    const todayStr = getTodayDateStr();
    if (pickupDate < todayStr) {
      return res.status(400).json({
        success: false,
        error: "Pickup date cannot be in the past.",
      });
    }

    const adminClient = getBooksAdminClient();

    // 1. Fetch book details & availability
    const { data: book, error: bookErr } = await adminClient
      .from("college_books")
      .select("*")
      .eq("id", bookId)
      .single();

    if (bookErr || !book) {
      return res.status(404).json({
        success: false,
        error: "Selected book was not found in the library catalog.",
      });
    }

    const availableCopies =
      book.available_copies !== undefined && book.available_copies !== null
        ? Number(book.available_copies)
        : 1;

    if (availableCopies <= 0) {
      return res.status(409).json({
        success: false,
        error: "This book is currently reserved or out of stock. Please check back later.",
      });
    }

    // 2. Prevent duplicate active request by same user for same book
    const { data: existingActive } = await adminClient
      .from("book_requests")
      .select("id, status, pickup_code")
      .eq("book_id", bookId)
      .eq("user_id", req.user.id)
      .in("status", ["pending", "ready", "collected"])
      .limit(1);

    if (existingActive && existingActive.length > 0) {
      return res.status(409).json({
        success: false,
        error: `You already have an active request for this book (Code: ${existingActive[0].pickup_code}).`,
      });
    }

    // 3. Gather student profile details
    let studentName = req.user?.full_name || req.user?.user_metadata?.full_name || "";
    let studentEmail = req.user?.email || "";
    let studentDept = "";
    let rollNumber = "";

    const { data: profile } = await adminClient
      .from("profiles")
      .select("full_name, email, department")
      .eq("user_id", req.user.id)
      .maybeSingle();

    if (profile) {
      studentName = studentName || profile.full_name || "";
      studentEmail = studentEmail || profile.email || "";
      studentDept = profile.department || "";
    }

    if (studentEmail) {
      const { data: studentDir } = await adminClient
        .from("students")
        .select("full_name, department, roll_number")
        .ilike("email_id", studentEmail)
        .maybeSingle();
      if (studentDir) {
        studentName = studentName || studentDir.full_name || "";
        studentDept = studentDept || studentDir.department || "";
        rollNumber = studentDir.roll_number || "";
      }
    }

    // 4. Insert request with unique pickup code
    let created = null;
    let lastInsertErr = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      const pickupCode = generatePickupCode();
      const { data, error } = await adminClient
        .from("book_requests")
        .insert([
          {
            pickup_code: pickupCode,
            book_id: book.id,
            accession_number: book.accession_number,
            book_title: book.title,
            book_author: book.author || null,
            book_department: book.department || null,
            user_id: req.user.id,
            student_name: studentName || studentEmail || "Student",
            student_email: studentEmail || null,
            student_department: studentDept || null,
            roll_number: rollNumber || null,
            status: "pending",
            pickup_date: pickupDate,
            student_note: studentNote,
          },
        ])
        .select("*")
        .single();

      if (!error) {
        created = data;
        break;
      }
      lastInsertErr = error;
      if (error.code !== "23505") break; // Retry only on pickup_code collision
    }

    if (!created) throw lastInsertErr || new Error("Could not create book request.");

    // 5. Reserve 1 copy in college_books
    if (book.available_copies !== undefined && book.available_copies !== null) {
      await adminClient
        .from("college_books")
        .update({ available_copies: Math.max(availableCopies - 1, 0) })
        .eq("id", book.id);
    }

    res.status(201).json({
      success: true,
      message: `Book requested! Your pickup code is ${created.pickup_code}.`,
      data: created,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "BookRequestCreateError",
      status: 500,
      req,
      message: "Failed to submit book request. Please ensure the library management SQL migration has been run.",
    });
  }
});

// GET /api/library/requests/mine - Logged-in student's book requests
router.get("/requests/mine", requireAuth, async (req, res) => {
  try {
    const adminClient = getBooksAdminClient();
    const { data, error } = await adminClient
      .from("book_requests")
      .select("*")
      .eq("user_id", req.user.id)
      .order("requested_at", { ascending: false });

    if (error) throw error;

    res.json({
      success: true,
      count: data?.length || 0,
      data: data || [],
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "BookRequestsMineError",
      status: 500,
      req,
      message: "Failed to load your book requests. Please try again.",
    });
  }
});

// POST /api/library/requests/:id/cancel - Student cancels own pending/ready request
router.post("/requests/:id/cancel", requireAuth, async (req, res) => {
  try {
    const adminClient = getBooksAdminClient();
    const { data: existing, error: fetchErr } = await adminClient
      .from("book_requests")
      .select("*")
      .eq("id", req.params.id)
      .eq("user_id", req.user.id)
      .single();

    if (fetchErr || !existing) {
      return res.status(404).json({
        success: false,
        error: "Book request not found.",
      });
    }

    if (!["pending", "ready"].includes(existing.status)) {
      return res.status(400).json({
        success: false,
        error: "Only pending or ready-for-pickup requests can be cancelled.",
      });
    }

    const { data: updated, error: updateErr } = await adminClient
      .from("book_requests")
      .update({
        status: "cancelled",
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
      .select("*")
      .single();

    if (updateErr) throw updateErr;

    // Restore 1 available copy
    const { data: book } = await adminClient
      .from("college_books")
      .select("id, total_copies, available_copies")
      .eq("id", existing.book_id)
      .maybeSingle();

    if (book && book.available_copies !== undefined && book.available_copies !== null) {
      const total = Math.max(Number(book.total_copies || 1), 1);
      const nextAvail = Math.min(Number(book.available_copies) + 1, total);
      await adminClient
        .from("college_books")
        .update({ available_copies: nextAvail })
        .eq("id", book.id);
    }

    res.json({
      success: true,
      message: "Book request cancelled.",
      data: updated,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "BookRequestCancelError",
      status: 500,
      req,
      message: "Failed to cancel book request. Please try again.",
    });
  }
});

// GET /api/library/admin/stats - Library Admin dashboard counts
router.get("/admin/stats", requireAuth, requireLibraryAdmin, async (req, res) => {
  try {
    const adminClient = getBooksAdminClient();
    const todayStr = getTodayDateStr();

    const [{ count: totalBooks }, { data: allRequests, error: reqErr }] =
      await Promise.all([
        adminClient
          .from("college_books")
          .select("id", { count: "exact", head: true }),
        adminClient.from("book_requests").select("status, due_date"),
      ]);

    if (reqErr) throw reqErr;

    const counts = {
      totalBooks: totalBooks || 0,
      pending: 0,
      ready: 0,
      collected: 0,
      returned: 0,
      rejected: 0,
      cancelled: 0,
      overdue: 0,
    };

    for (const r of allRequests || []) {
      if (r.status in counts) counts[r.status]++;
      if (r.status === "collected" && r.due_date && r.due_date < todayStr) {
        counts.overdue++;
      }
    }

    res.json({ success: true, data: counts });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "LibraryAdminStatsError",
      status: 500,
      req,
      message: "Failed to load library statistics.",
    });
  }
});

// GET /api/library/admin/requests - Library Admin lists all requests
router.get(
  "/admin/requests",
  requireAuth,
  requireLibraryAdmin,
  async (req, res) => {
    try {
      const status = String(req.query.status || "all").trim().toLowerCase();
      const q = String(req.query.q || "").trim();
      const todayStr = getTodayDateStr();

      const adminClient = getBooksAdminClient();
      let query = adminClient
        .from("book_requests")
        .select("*")
        .order("requested_at", { ascending: false })
        .limit(500);

      if (status === "overdue") {
        query = query.eq("status", "collected").lt("due_date", todayStr);
      } else if (
        ["pending", "ready", "collected", "returned", "rejected", "cancelled"].includes(status)
      ) {
        query = query.eq("status", status);
      }

      if (q) {
        const safeQ = q.replace(/[%_,()]/g, " ").trim();
        if (safeQ) {
          query = query.or(
            `pickup_code.ilike.%${safeQ}%,book_title.ilike.%${safeQ}%,accession_number.ilike.%${safeQ}%,student_name.ilike.%${safeQ}%,student_email.ilike.%${safeQ}%,roll_number.ilike.%${safeQ}%`,
          );
        }
      }

      const { data, error } = await query;
      if (error) throw error;

      res.json({
        success: true,
        count: data?.length || 0,
        data: data || [],
      });
    } catch (error) {
      return sendGenericError(res, error, {
        context: "LibraryAdminRequestsListError",
        status: 500,
        req,
        message: "Failed to load book requests.",
      });
    }
  },
);

// PATCH /api/library/admin/requests/:id - Approve / Reject / Collect / Return
router.patch(
  "/admin/requests/:id",
  requireAuth,
  requireLibraryAdmin,
  async (req, res) => {
    try {
      const nextStatus = String(req.body?.status || "").trim().toLowerCase();
      const adminNote =
        req.body?.admin_note !== undefined
          ? String(req.body.admin_note || "").trim().slice(0, 300) || null
          : undefined;
      const pickupDate = String(req.body?.pickup_date || "").trim();
      const dueDate = String(req.body?.due_date || "").trim();

      const allowedStatuses = new Set([
        "ready",
        "collected",
        "returned",
        "rejected",
        "cancelled",
      ]);
      if (!allowedStatuses.has(nextStatus)) {
        return res.status(400).json({
          success: false,
          error: "Invalid request status.",
        });
      }

      const adminClient = getBooksAdminClient();
      const { data: existing, error: fetchErr } = await adminClient
        .from("book_requests")
        .select("*")
        .eq("id", req.params.id)
        .single();

      if (fetchErr || !existing) {
        return res.status(404).json({
          success: false,
          error: "Book request not found.",
        });
      }

      const nowIso = new Date().toISOString();
      const updates = {
        status: nextStatus,
        updated_at: nowIso,
      };
      if (adminNote !== undefined) updates.admin_note = adminNote;

      if (nextStatus === "ready") {
        updates.approved_at = nowIso;
        if (/^\d{4}-\d{2}-\d{2}$/.test(pickupDate)) {
          updates.pickup_date = pickupDate;
        }
      } else if (nextStatus === "collected") {
        updates.collected_at = nowIso;
        updates.due_date = /^\d{4}-\d{2}-\d{2}$/.test(dueDate)
          ? dueDate
          : getDatePlusDaysStr(14);
      } else if (nextStatus === "returned") {
        updates.returned_at = nowIso;
      }

      const { data: updated, error: updateErr } = await adminClient
        .from("book_requests")
        .update(updates)
        .eq("id", existing.id)
        .select("*")
        .single();

      if (updateErr) throw updateErr;

      // Adjust available_copies when releasing a reserved/issued book
      const wasHoldingCopy = ["pending", "ready", "collected"].includes(
        existing.status,
      );
      const isReleasingCopy = ["returned", "rejected", "cancelled"].includes(
        nextStatus,
      );
      if (wasHoldingCopy && isReleasingCopy) {
        const { data: book } = await adminClient
          .from("college_books")
          .select("id, total_copies, available_copies")
          .eq("id", existing.book_id)
          .maybeSingle();

        if (
          book &&
          book.available_copies !== undefined &&
          book.available_copies !== null
        ) {
          const total = Math.max(Number(book.total_copies || 1), 1);
          const nextAvail = Math.min(Number(book.available_copies) + 1, total);
          await adminClient
            .from("college_books")
            .update({ available_copies: nextAvail })
            .eq("id", book.id);
        }
      }

      res.json({
        success: true,
        message: `Request marked as ${nextStatus}.`,
        data: updated,
      });
    } catch (error) {
      return sendGenericError(res, error, {
        context: "LibraryAdminRequestUpdateError",
        status: 500,
        req,
        message: "Failed to update book request.",
      });
    }
  },
);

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
    return sendGenericError(res, error, {
      context: "LibraryListError",
      status: 500,
      req,
      message: "Failed to load library resources. Please try again.",
    });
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
        .json({ success: false, error: "Title and URL are required." });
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
    return sendGenericError(res, error, {
      context: "LibraryCreateError",
      status: 500,
      req,
      message: "Failed to add library resource. Please try again.",
    });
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
    return sendGenericError(res, error, {
      context: "LibraryDeleteError",
      status: 500,
      req,
      message: "Failed to delete library resource. Please try again.",
    });
  }
});

export default router;
