import { Router } from "express";
import { randomUUID } from "crypto";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  supabase,
  getSupabaseClient,
  getSupabaseAdminClient,
} from "../services/supabase.js";
import { appCache } from "../utils/cache.js";
import { logPrivateError, sendGenericError } from "../utils/errorHandler.js";
import { isUserAdmin } from "../utils/collegeEmail.js";
import { verifyAdminToken } from "../utils/adminAuth.js";

const router = Router();
const VALID_CATEGORIES = new Set(["exam_schedule", "upcoming_event"]);
const CAMPUS_UPDATES_CACHE_TTL_MS = 60 * 1000;

function invalidateCampusUpdatesCache() {
  appCache.invalidatePrefix("campus_updates:");
}

// Sample fallback data used until public.campus_updates SQL migration is executed in Supabase
let memoryUpdates = [
  {
    id: "sample-exam-1",
    category: "exam_schedule",
    title: "B.Tech Mid-1 Examinations Timetable Released",
    details: "Check department notice boards for room allotments.",
    display_date: "Jan 18, 2027",
    link_url: null,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "sample-exam-2",
    category: "exam_schedule",
    title: "Lab External Practical Exams Schedule",
    details: "CSE, ECE & EEE batches begin from morning 9:30 AM.",
    display_date: "Feb 02, 2027",
    link_url: null,
    is_active: true,
    created_at: new Date(Date.now() - 60000).toISOString(),
    updated_at: new Date(Date.now() - 60000).toISOString(),
  },
  {
    id: "sample-exam-3",
    category: "exam_schedule",
    title: "Supplementary Exam Fee Last Date",
    details: "Submit forms online without late fee before 5:00 PM.",
    display_date: "Feb 10, 2027",
    link_url: null,
    is_active: true,
    created_at: new Date(Date.now() - 120000).toISOString(),
    updated_at: new Date(Date.now() - 120000).toISOString(),
  },
  {
    id: "sample-event-1",
    category: "upcoming_event",
    title: "Annual Tech Fest — HackAmrita 2027",
    details: "24-hour coding hackathon with cash prizes & certificates.",
    display_date: "Jan 28, 2027",
    link_url: null,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "sample-event-2",
    category: "upcoming_event",
    title: "Campus Placement Drive: Software Engineer Roles",
    details: "Final year students register on the T&P portal.",
    display_date: "Feb 05, 2027",
    link_url: null,
    is_active: true,
    created_at: new Date(Date.now() - 60000).toISOString(),
    updated_at: new Date(Date.now() - 60000).toISOString(),
  },
  {
    id: "sample-event-3",
    category: "upcoming_event",
    title: "AI & Cloud Computing Hands-on Workshop",
    details: "Main Auditorium • Open to all engineering branches.",
    display_date: "Feb 14, 2027",
    link_url: null,
    is_active: true,
    created_at: new Date(Date.now() - 120000).toISOString(),
    updated_at: new Date(Date.now() - 120000).toISOString(),
  },
];

let warnedMissingTable = false;

const isMissingTableError = (err) => {
  const msg = String(err?.message || "");
  return (
    err?.code === "42P01" ||
    err?.code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("Could not find the table")
  );
};

const warnOnce = () => {
  if (!warnedMissingTable) {
    warnedMissingTable = true;
    console.warn(
      "[campusUpdates] Table 'public.campus_updates' not found in Supabase. Using in-memory sample data until backend/supabase/full_schema.sql is run."
    );
  }
};

const getDbClient = (req) =>
  getSupabaseAdminClient() || getSupabaseClient(req.headers.authorization) || supabase;

const normalizeLink = (val) => {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

// GET /api/campus-updates - List exam schedules & upcoming events
router.get("/", async (req, res) => {
  try {
    const { category, all, limit = 50, offset = 0 } = req.query;
    const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 100));
    const safeOffset = Math.max(0, Number(offset) || 0);
    let includeInactive = false;
    if (all === "true") {
      const authHeader = req.headers.authorization;
      const token =
        authHeader && authHeader.startsWith("Bearer ")
          ? authHeader.slice(7).trim()
          : null;
      if (token && verifyAdminToken(token)) {
        includeInactive = true;
      } else if (token) {
        const {
          data: { user },
        } = await supabase.auth.getUser(token);
        if (user) {
          includeInactive = await isUserAdmin(user.id, authHeader, user.email);
        }
      }
      if (!includeInactive) {
        return res.status(403).json({
          success: false,
          error: "Administrator access is required to view inactive updates.",
        });
      }
    }

    const validCategory = category && VALID_CATEGORIES.has(category) ? category : null;

    const fetchUpdates = async () => {
      const db = getDbClient(req);
      let query = db
        .from("campus_updates")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(safeOffset, safeOffset + safeLimit - 1);

      if (!includeInactive) {
        query = query.eq("is_active", true);
      }
      if (validCategory) {
        query = query.eq("category", validCategory);
      }

      const { data, error, count } = await query;
      if (error) {
        if (isMissingTableError(error)) {
          warnOnce();
          let filtered = [...memoryUpdates];
          if (!includeInactive) filtered = filtered.filter((i) => i.is_active);
          if (validCategory) {
            filtered = filtered.filter((i) => i.category === validCategory);
          }
          const paged = filtered.slice(safeOffset, safeOffset + safeLimit);
          return {
            source: "memory",
            total: filtered.length,
            data: paged,
          };
        }
        throw error;
      }

      const rows = data || [];
      return {
        source: "database",
        total: count ?? rows.length,
        data: rows,
      };
    };

    const result = includeInactive
      ? await fetchUpdates()
      : await appCache.getOrSet(
          `campus_updates:active:${validCategory || "all"}:${safeLimit}:${safeOffset}`,
          fetchUpdates,
          CAMPUS_UPDATES_CACHE_TTL_MS,
        );

    res.set(
      "Cache-Control",
      includeInactive ? "private, no-store" : "public, max-age=30, stale-while-revalidate=60",
    );

    return res.json({
      success: true,
      source: result.source,
      count: result.data.length,
      total: result.total,
      data: result.data,
      pagination: {
        total: result.total,
        limit: safeLimit,
        offset: safeOffset,
        hasMore: safeOffset + result.data.length < result.total,
      },
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CampusUpdatesListError",
      status: 500,
      req,
      message: "Failed to load live updates. Please try again.",
    });
  }
});

// POST /api/campus-updates - Create a new live update (Admin only)
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      category,
      title,
      details,
      display_date,
      displayDate,
      link_url,
      linkUrl,
      is_active,
      isActive,
    } = req.body || {};

    if (!VALID_CATEGORIES.has(category)) {
      logPrivateError("CampusUpdatesValidation", { reason: "Invalid category", category }, req);
      return res.status(400).json({
        success: false,
        error: "Category must be either 'exam_schedule' or 'upcoming_event'.",
      });
    }

    if (!title?.trim()) {
      return res.status(400).json({
        success: false,
        error: "Update title is required.",
      });
    }

    const payload = {
      category,
      title: title.trim(),
      details: details?.trim() || null,
      display_date: (display_date ?? displayDate)?.trim() || null,
      link_url: normalizeLink(link_url ?? linkUrl),
      is_active:
        typeof is_active === "boolean"
          ? is_active
          : typeof isActive === "boolean"
            ? isActive
            : true,
    };

    const db = getDbClient(req);
    const { data, error } = await db
      .from("campus_updates")
      .insert([payload])
      .select()
      .single();

    if (error) {
      if (isMissingTableError(error)) {
        warnOnce();
        const now = new Date().toISOString();
        const created = {
          id: randomUUID(),
          ...payload,
          created_at: now,
          updated_at: now,
        };
        memoryUpdates = [created, ...memoryUpdates];
        invalidateCampusUpdatesCache();
        return res.status(201).json({
          success: true,
          source: "memory",
          message: "Live update added (in-memory; run SQL migration to persist).",
          data: created,
        });
      }
      throw error;
    }

    invalidateCampusUpdatesCache();
    return res.status(201).json({
      success: true,
      source: "database",
      message: "Live update added successfully.",
      data,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CampusUpdatesCreateError",
      status: 500,
      req,
      message: "Failed to add live update. Please try again.",
    });
  }
});

// PUT /api/campus-updates/:id - Update an existing live update (Admin only)
router.put("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      category,
      title,
      details,
      display_date,
      displayDate,
      link_url,
      linkUrl,
      is_active,
      isActive,
    } = req.body || {};

    const patch = { updated_at: new Date().toISOString() };
    if (category !== undefined) {
      if (!VALID_CATEGORIES.has(category)) {
        return res.status(400).json({
          success: false,
          error: "Category must be either 'exam_schedule' or 'upcoming_event'.",
        });
      }
      patch.category = category;
    }
    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({
          success: false,
          error: "Update title cannot be empty.",
        });
      }
      patch.title = title.trim();
    }
    if (details !== undefined) patch.details = details?.trim() || null;
    if (display_date !== undefined || displayDate !== undefined) {
      patch.display_date = (display_date ?? displayDate)?.trim() || null;
    }
    if (link_url !== undefined || linkUrl !== undefined) {
      patch.link_url = normalizeLink(link_url ?? linkUrl);
    }
    if (typeof is_active === "boolean") patch.is_active = is_active;
    else if (typeof isActive === "boolean") patch.is_active = isActive;

    const db = getDbClient(req);
    const { data, error } = await db
      .from("campus_updates")
      .update(patch)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      if (isMissingTableError(error)) {
        warnOnce();
        const idx = memoryUpdates.findIndex((item) => String(item.id) === String(id));
        if (idx === -1) {
          return res.status(404).json({ success: false, error: "Update not found." });
        }
        memoryUpdates[idx] = { ...memoryUpdates[idx], ...patch };
        invalidateCampusUpdatesCache();
        return res.json({
          success: true,
          source: "memory",
          message: "Live update updated.",
          data: memoryUpdates[idx],
        });
      }
      throw error;
    }

    invalidateCampusUpdatesCache();
    return res.json({
      success: true,
      source: "database",
      message: "Live update updated successfully.",
      data,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CampusUpdatesUpdateError",
      status: 500,
      req,
      message: "Failed to update live update. Please try again.",
    });
  }
});

// DELETE /api/campus-updates/:id - Delete a live update (Admin only)
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const db = getDbClient(req);
    const { error } = await db.from("campus_updates").delete().eq("id", id);

    if (error) {
      if (isMissingTableError(error)) {
        warnOnce();
        memoryUpdates = memoryUpdates.filter((item) => String(item.id) !== String(id));
        invalidateCampusUpdatesCache();
        return res.json({
          success: true,
          source: "memory",
          message: "Live update deleted.",
          id,
        });
      }
      throw error;
    }

    invalidateCampusUpdatesCache();
    return res.json({
      success: true,
      source: "database",
      message: "Live update deleted successfully.",
      id,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CampusUpdatesDeleteError",
      status: 500,
      req,
      message: "Failed to delete live update. Please try again.",
    });
  }
});

export default router;
