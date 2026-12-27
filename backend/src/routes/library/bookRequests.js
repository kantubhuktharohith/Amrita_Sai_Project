import { Router } from "express";
import { requireAuth, requireLibraryAdmin } from "../../middleware/authMiddleware.js";
import { sendGenericError } from "../../utils/errorHandler.js";
import { appCache } from "../../utils/cache.js";
import {
  addDaysISO,
  generatePickupCode,
  getBooksAdminClient,
  restoreBookCopy,
} from "./helpers.js";

const router = Router();
const VALID_REQUEST_STATUSES = [
  "pending",
  "ready",
  "collected",
  "returned",
  "rejected",
  "cancelled",
];
const ADMIN_UPDATABLE_STATUSES = new Set([
  "ready",
  "collected",
  "returned",
  "rejected",
  "cancelled",
]);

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
      : addDaysISO(1);

    if (pickupDate < addDaysISO(0)) {
      return res.status(400).json({
        success: false,
        error: "Pickup date cannot be in the past.",
      });
    }

    const adminClient = getBooksAdminClient();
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

    const { data: existingActive } = await adminClient
      .from("book_requests")
      .select("id, status, pickup_code")
      .eq("book_id", bookId)
      .eq("user_id", req.user.id)
      .in("status", ["pending", "ready", "collected"])
      .limit(1);

    if (existingActive?.length > 0) {
      return res.status(409).json({
        success: false,
        error: `You already have an active request for this book (Code: ${existingActive[0].pickup_code}).`,
      });
    }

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

    let created = null;
    let lastInsertErr = null;
    let usedAtomicRpc = false;

    for (let attempt = 0; attempt < 4; attempt++) {
      const pickupCode = generatePickupCode();
      const { data: rpcRes, error: rpcErr } = await adminClient.rpc(
        "create_book_request_atomic",
        {
          p_pickup_code: pickupCode,
          p_book_id: book.id,
          p_user_id: req.user.id,
          p_student_name: studentName || studentEmail || "Student",
          p_student_email: studentEmail || null,
          p_student_department: studentDept || null,
          p_roll_number: rollNumber || null,
          p_pickup_date: pickupDate,
          p_student_note: studentNote,
        },
      );

      if (rpcErr) {
        // RPC not deployed yet -> fall back to conditional update below
        if (rpcErr.code === "PGRST202" || /create_book_request_atomic/i.test(rpcErr.message || "")) {
          break;
        }
        lastInsertErr = rpcErr;
        if (rpcErr.code === "23505") continue;
        break;
      }

      usedAtomicRpc = true;
      if (rpcRes?.error_code === "NOT_FOUND") {
        return res.status(404).json({
          success: false,
          error: "Selected book was not found in the library catalog.",
        });
      }
      if (rpcRes?.error_code === "OUT_OF_STOCK") {
        return res.status(409).json({
          success: false,
          error: "This book is currently reserved or out of stock. Please check back later.",
        });
      }
      if (rpcRes?.error_code === "DUPLICATE") {
        return res.status(409).json({
          success: false,
          error: `You already have an active request for this book (Code: ${rpcRes.pickup_code}).`,
        });
      }
      if (rpcRes?.data) {
        created = rpcRes.data;
        break;
      }
    }

    if (!usedAtomicRpc) {
      // Safe fallback when RPC migration hasn't run yet: decrement with gt(available_copies, 0) guard
      let reservedCopy = false;
      if (book.available_copies !== undefined && book.available_copies !== null) {
        const { data: decremented, error: decErr } = await adminClient
          .from("college_books")
          .update({ available_copies: Math.max(availableCopies - 1, 0) })
          .eq("id", book.id)
          .gt("available_copies", 0)
          .select("id")
          .maybeSingle();
        if (decErr) throw decErr;
        if (!decremented) {
          return res.status(409).json({
            success: false,
            error: "This book is currently reserved or out of stock. Please check back later.",
          });
        }
        reservedCopy = true;
      }

      for (let attempt = 0; attempt < 4; attempt++) {
        const { data, error } = await adminClient
          .from("book_requests")
          .insert([
            {
              pickup_code: generatePickupCode(),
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
        if (error.code !== "23505") break;
      }

      if (!created && reservedCopy) {
        await restoreBookCopy(adminClient, book.id);
      }
    }

    if (!created) throw lastInsertErr || new Error("Could not create book request.");

    appCache.invalidatePrefix("college_books:list:");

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
      message:
        "Failed to submit book request. Please ensure the library management SQL migration has been run.",
    });
  }
});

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
    await restoreBookCopy(adminClient, existing.book_id);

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

router.get("/admin/stats", requireAuth, requireLibraryAdmin, async (req, res) => {
  try {
    const adminClient = getBooksAdminClient();
    const todayStr = addDaysISO(0);

    // Prefer SQL RPC to avoid loading all rows into Node memory
    const { data: rpcStats, error: rpcErr } = await adminClient.rpc(
      "get_library_admin_stats",
      { p_today: todayStr },
    );

    if (!rpcErr && rpcStats && typeof rpcStats === "object") {
      return res.json({
        success: true,
        data: {
          totalBooks: Number(rpcStats.totalBooks) || 0,
          pending: Number(rpcStats.pending) || 0,
          ready: Number(rpcStats.ready) || 0,
          collected: Number(rpcStats.collected) || 0,
          returned: Number(rpcStats.returned) || 0,
          rejected: Number(rpcStats.rejected) || 0,
          cancelled: Number(rpcStats.cancelled) || 0,
          overdue: Number(rpcStats.overdue) || 0,
        },
      });
    }

    // Fallback: parallel head-only COUNT queries (never downloads rows)
    const statuses = ["pending", "ready", "collected", "returned", "rejected", "cancelled"];
    const [totalBooksRes, overdueRes, ...statusResults] = await Promise.all([
      adminClient.from("college_books").select("id", { count: "exact", head: true }),
      adminClient
        .from("book_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "collected")
        .lt("due_date", todayStr),
      ...statuses.map((s) =>
        adminClient
          .from("book_requests")
          .select("id", { count: "exact", head: true })
          .eq("status", s),
      ),
    ]);

    const counts = {
      totalBooks: totalBooksRes.count || 0,
      overdue: overdueRes.count || 0,
    };
    statuses.forEach((s, idx) => {
      counts[s] = statusResults[idx]?.count || 0;
    });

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

router.get("/admin/requests", requireAuth, requireLibraryAdmin, async (req, res) => {
  try {
    const status = String(req.query.status || "all").trim().toLowerCase();
    const q = String(req.query.q || "").trim();
    const limit = Math.max(1, Math.min(Number(req.query.limit) || 100, 500));
    const offset = Math.max(0, Number(req.query.offset) || 0);
    const todayStr = addDaysISO(0);

    const adminClient = getBooksAdminClient();
    let query = adminClient
      .from("book_requests")
      .select("*", { count: "exact" })
      .order("requested_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (status === "overdue") {
      query = query.eq("status", "collected").lt("due_date", todayStr);
    } else if (VALID_REQUEST_STATUSES.includes(status)) {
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

    const { data, error, count } = await query;
    if (error) throw error;

    const rows = data || [];
    const total = count ?? rows.length;
    res.json({
      success: true,
      count: rows.length,
      total,
      data: rows,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + rows.length < total,
      },
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "LibraryAdminRequestsListError",
      status: 500,
      req,
      message: "Failed to load book requests.",
    });
  }
});

router.patch("/admin/requests/:id", requireAuth, requireLibraryAdmin, async (req, res) => {
  try {
    const nextStatus = String(req.body?.status || "").trim().toLowerCase();
    const adminNote =
      req.body?.admin_note !== undefined
        ? String(req.body.admin_note || "").trim().slice(0, 300) || null
        : undefined;
    const pickupDate = String(req.body?.pickup_date || "").trim();
    const dueDate = String(req.body?.due_date || "").trim();

    if (!ADMIN_UPDATABLE_STATUSES.has(nextStatus)) {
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
      updates.due_date = /^\d{4}-\d{2}-\d{2}$/.test(dueDate) ? dueDate : addDaysISO(14);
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

    const wasHoldingCopy = ["pending", "ready", "collected"].includes(existing.status);
    const isReleasingCopy = ["returned", "rejected", "cancelled"].includes(nextStatus);
    if (wasHoldingCopy && isReleasingCopy) {
      await restoreBookCopy(adminClient, existing.book_id);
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
});

export default router;
