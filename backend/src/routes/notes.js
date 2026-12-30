import { Router } from "express";
import { supabase } from "../services/supabase.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import { isUserAdmin } from "../utils/collegeEmail.js";
import { resolveAuthUserIdForInsert } from "../utils/adminAuth.js";
import { deleteStorageFileByUrl } from "../services/supabaseStorage.js";
import { appCache } from "../utils/cache.js";
import {
  logPrivateError,
  sendGenericError,
} from "../utils/errorHandler.js";
import {
  checkOwnerOrAdmin,
  getWriteClient,
  incrementResourceDownloads,
  normalizeFileType,
  resolveOptionalCaller,
  sanitizeSearchTerm,
} from "./resourceHelpers.js";

const router = Router();
const NOTES_CACHE_TTL_MS = 60 * 1000;
const DRIVE_SETTINGS_CACHE_KEY = "notes:drive-link";

const DEFAULT_YEAR_LINKS = {
  year1: { sem1: "", sem2: "" },
  year2: "",
  year3: "",
  year4: "",
};

const DEFAULT_BRANCH_LINKS = {
  year2: {},
  year3: {},
  year4: {},
};

const BRANCH_YEARS = ["year2", "year3", "year4"];

function normalizeBranchEntry(val) {
  if (typeof val === "string") {
    const clean = val.trim();
    return { sem1: clean, sem2: "" };
  }
  if (val && typeof val === "object") {
    const sem1 = typeof val.sem1 === "string" ? val.sem1.trim() : "";
    const sem2 = typeof val.sem2 === "string" ? val.sem2.trim() : "";
    return { sem1, sem2 };
  }
  return { sem1: "", sem2: "" };
}

function sanitizeBranchMap(raw) {
  const out = {};
  if (raw && typeof raw === "object") {
    for (const [branch, val] of Object.entries(raw)) {
      const cleanBranch = String(branch || "").trim();
      if (!cleanBranch) continue;
      const entry = normalizeBranchEntry(val);
      if (entry.sem1 || entry.sem2) {
        out[cleanBranch] = entry;
      }
    }
  }
  return out;
}

function normalizeDriveRow(row) {
  const rawYearLinks = row?.year_links || {};
  const rawBranchLinks = row?.branch_links || {};
  return {
    driveUrl: typeof row?.drive_url === "string" ? row.drive_url.trim() : "",
    yearLinks: {
      year1: normalizeBranchEntry(rawYearLinks.year1),
      year2: typeof rawYearLinks.year2 === "string" ? rawYearLinks.year2.trim() : "",
      year3: typeof rawYearLinks.year3 === "string" ? rawYearLinks.year3.trim() : "",
      year4: typeof rawYearLinks.year4 === "string" ? rawYearLinks.year4.trim() : "",
    },
    branchLinks: {
      year2: sanitizeBranchMap(rawBranchLinks.year2),
      year3: sanitizeBranchMap(rawBranchLinks.year3),
      year4: sanitizeBranchMap(rawBranchLinks.year4),
    },
  };
}

async function readDriveSettings() {
  return appCache.getOrSet(
    DRIVE_SETTINGS_CACHE_KEY,
    async () => {
      const { data, error } = await supabase
        .from("notes_drive_settings")
        .select("drive_url, year_links, branch_links")
        .eq("id", 1)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        return {
          driveUrl: "",
          yearLinks: { ...DEFAULT_YEAR_LINKS },
          branchLinks: { ...DEFAULT_BRANCH_LINKS },
        };
      }
      return normalizeDriveRow(data);
    },
    NOTES_CACHE_TTL_MS,
  );
}

async function writeDriveSettings(client, { driveUrl, yearLinks, branchLinks }) {
  const current = await readDriveSettings();
  const nextBranchLinks = {
    year2: branchLinks?.year2 !== undefined ? sanitizeBranchMap(branchLinks.year2) : current.branchLinks.year2,
    year3: branchLinks?.year3 !== undefined ? sanitizeBranchMap(branchLinks.year3) : current.branchLinks.year3,
    year4: branchLinks?.year4 !== undefined ? sanitizeBranchMap(branchLinks.year4) : current.branchLinks.year4,
  };
  const payload = {
    id: 1,
    drive_url: driveUrl !== undefined ? String(driveUrl || "").trim() : current.driveUrl,
    year_links: {
      year1: yearLinks?.year1 !== undefined ? normalizeBranchEntry(yearLinks.year1) : current.yearLinks.year1,
      year2: yearLinks?.year2 !== undefined ? String(yearLinks.year2 || "").trim() : current.yearLinks.year2,
      year3: yearLinks?.year3 !== undefined ? String(yearLinks.year3 || "").trim() : current.yearLinks.year3,
      year4: yearLinks?.year4 !== undefined ? String(yearLinks.year4 || "").trim() : current.yearLinks.year4,
    },
    branch_links: nextBranchLinks,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await client
    .from("notes_drive_settings")
    .upsert(payload, { onConflict: "id" })
    .select("drive_url, year_links, branch_links")
    .single();

  if (error) throw error;

  const normalized = normalizeDriveRow(data);
  appCache.set(DRIVE_SETTINGS_CACHE_KEY, normalized, NOTES_CACHE_TTL_MS);
  return normalized;
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

async function invalidateNotesCaches() {
  appCache.invalidatePrefix("notes:");
  appCache.invalidatePrefix("stats:");
}

// GET /api/notes - Get notes with optional filtering
router.get("/", async (req, res) => {
  try {
    const {
      department,
      semester,
      subject,
      search,
      userId,
      status,
      limit = 50,
      offset = 0,
      orderBy,
    } = req.query;

    const requestedStatus =
      typeof status === "string" && status.trim() ? status.trim() : null;
    let effectiveStatus = "approved";
    let cacheBypass = false;

    if (requestedStatus !== "approved") {
      const caller = await resolveOptionalCaller(req);
      const isOwnQuery =
        Boolean(caller && userId && typeof userId === "string" && userId === caller.id);
      const isAdmin = caller
        ? await isUserAdmin(caller.id, caller.authHeader, caller.email)
        : false;

      if (isOwnQuery || isAdmin) {
        effectiveStatus = requestedStatus;
        cacheBypass = true;
      } else if (requestedStatus) {
        logPrivateError(
          "NotesListForbiddenStatus",
          { requestedStatus, userId, callerId: caller?.id || null },
          req,
        );
        return res
          .status(403)
          .json({ success: false, error: "You do not have permission to view unapproved notes." });
      }
    }

    const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 100));
    const safeOffset = Math.max(0, Number(offset) || 0);

    const fetchNotes = async () => {
      let query = supabase.from("academics_notes").select("*", { count: "exact" });

      if (orderBy === "downloads") {
        query = query.order("downloads", { ascending: false });
      } else {
        query = query.order("created_at", { ascending: false });
      }

      if (department && typeof department === "string") {
        query = query.eq("department", department);
      }
      if (semester && !isNaN(Number(semester))) {
        query = query.eq("semester", Number(semester));
      }
      const sanitizedSubject = sanitizeSearchTerm(subject);
      if (sanitizedSubject) {
        query = query.ilike("subject", `%${sanitizedSubject}%`);
      }
      if (userId && typeof userId === "string") {
        query = query.eq("user_id", userId);
      }
      if (effectiveStatus) {
        query = query.eq("status", effectiveStatus);
      }
      const sanitizedSearch = sanitizeSearchTerm(search);
      if (sanitizedSearch) {
        query = query.or(
          `title.ilike.%${sanitizedSearch}%,subject.ilike.%${sanitizedSearch}%,description.ilike.%${sanitizedSearch}%`,
        );
      }

      const { data, error, count } = await query.range(
        safeOffset,
        safeOffset + safeLimit - 1,
      );

      if (error) throw error;

      return {
        count,
        data: data || [],
      };
    };

    const cacheKey = `notes:list:${JSON.stringify({
      department: department || "",
      semester: semester || "",
      subject: subject || "",
      search: search || "",
      userId: userId || "",
      status: effectiveStatus || "all",
      limit: safeLimit,
      offset: safeOffset,
      orderBy: orderBy || "",
    })}`;

    const result = cacheBypass
      ? await fetchNotes()
      : await appCache.getOrSet(cacheKey, fetchNotes, NOTES_CACHE_TTL_MS);

    if (!cacheBypass && !userId && effectiveStatus === "approved") {
      res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    }

    res.json({
      success: true,
      count: result.count,
      data: result.data,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "NotesListError",
      status: 500,
      req,
      message: "Failed to load notes. Please try again.",
    });
  }
});

// GET /api/notes/drive-link - Get shared Google Drive links (global + year-wise + branch-wise)
router.get("/drive-link", async (req, res) => {
  try {
    const settings = await readDriveSettings();
    res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    return res.json({
      success: true,
      driveUrl: settings.driveUrl,
      yearLinks: settings.yearLinks,
      branchLinks: settings.branchLinks,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "NotesDriveLinkGetError",
      status: 500,
      req,
      message: "Failed to load Drive links.",
    });
  }
});

// PUT /api/notes/drive-link - Save or clear Google Drive links (Admin only)
router.put("/drive-link", requireAuth, requireAdmin, async (req, res) => {
  try {
    const rawUrl = req.body?.driveUrl !== undefined ? String(req.body.driveUrl || "").trim() : undefined;
    if (rawUrl && !isValidHttpUrl(rawUrl)) {
      return res.status(400).json({
        success: false,
        error: "Please enter a valid http:// or https:// Drive link.",
      });
    }

    const rawYearLinks = req.body?.yearLinks;
    let sanitizedYearLinks;
    if (rawYearLinks && typeof rawYearLinks === "object") {
      sanitizedYearLinks = {};
      if (rawYearLinks.year1 !== undefined) {
        const entry = normalizeBranchEntry(rawYearLinks.year1);
        if (entry.sem1 && !isValidHttpUrl(entry.sem1)) {
          return res.status(400).json({
            success: false,
            error: "Please enter a valid http:// or https:// Drive link for Year 1 (Sem 1).",
          });
        }
        if (entry.sem2 && !isValidHttpUrl(entry.sem2)) {
          return res.status(400).json({
            success: false,
            error: "Please enter a valid http:// or https:// Drive link for Year 1 (Sem 2).",
          });
        }
        sanitizedYearLinks.year1 = entry;
      }
      for (const key of ["year2", "year3", "year4"]) {
        if (rawYearLinks[key] !== undefined) {
          const val = String(rawYearLinks[key] || "").trim();
          if (val && !isValidHttpUrl(val)) {
            return res.status(400).json({
              success: false,
              error: `Please enter a valid http:// or https:// Drive link for ${key.replace("year", "Year ")}.`,
            });
          }
          sanitizedYearLinks[key] = val;
        }
      }
    }

    const rawBranchLinks = req.body?.branchLinks;
    let sanitizedBranchLinks;
    if (rawBranchLinks && typeof rawBranchLinks === "object") {
      sanitizedBranchLinks = {};
      for (const yearKey of BRANCH_YEARS) {
        if (rawBranchLinks[yearKey] && typeof rawBranchLinks[yearKey] === "object") {
          const yearMap = {};
          const yearLabel = yearKey.replace("year", "Year ");
          for (const [branch, rawVal] of Object.entries(rawBranchLinks[yearKey])) {
            const entry = normalizeBranchEntry(rawVal);
            if (entry.sem1 && !isValidHttpUrl(entry.sem1)) {
              return res.status(400).json({
                success: false,
                error: `Please enter a valid http:// or https:// Drive link for ${yearLabel} — ${branch} (Sem 1).`,
              });
            }
            if (entry.sem2 && !isValidHttpUrl(entry.sem2)) {
              return res.status(400).json({
                success: false,
                error: `Please enter a valid http:// or https:// Drive link for ${yearLabel} — ${branch} (Sem 2).`,
              });
            }
            if (entry.sem1 || entry.sem2) {
              yearMap[branch] = entry;
            }
          }
          sanitizedBranchLinks[yearKey] = yearMap;
        }
      }
    }

    const client = getWriteClient(req);
    const saved = await writeDriveSettings(client, {
      driveUrl: rawUrl,
      yearLinks: sanitizedYearLinks,
      branchLinks: sanitizedBranchLinks,
    });
    return res.json({
      success: true,
      driveUrl: saved.driveUrl,
      yearLinks: saved.yearLinks,
      branchLinks: saved.branchLinks,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "NotesDriveLinkUpdateError",
      status: 500,
      req,
      message: "Failed to save Drive link.",
    });
  }
});

// GET /api/notes/:id - Get a single note by ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const note = await appCache.getOrSet(
      `notes:id:${id}`,
      async () => {
        const { data, error } = await supabase
          .from("academics_notes")
          .select("*")
          .eq("id", id)
          .single();
        if (error || !data) return null;
        return data;
      },
      NOTES_CACHE_TTL_MS,
    );

    if (!note) {
      logPrivateError("NotesGetNotFound", { id }, req);
      return res.status(404).json({ success: false, error: "Note not found." });
    }

    if (note.status !== "approved") {
      const caller = await resolveOptionalCaller(req);
      const isOwner = Boolean(caller && note.user_id === caller.id);
      const isAdmin = caller
        ? await isUserAdmin(caller.id, caller.authHeader, caller.email)
        : false;
      if (!isOwner && !isAdmin) {
        logPrivateError("NotesGetForbidden", { id, callerId: caller?.id || null }, req);
        return res.status(404).json({ success: false, error: "Note not found." });
      }
    } else {
      res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    }

    res.json({
      success: true,
      data: note,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "NotesGetError",
      status: 500,
      req,
      message: "Failed to load note details.",
    });
  }
});

// POST /api/notes - Create a new note (Admin only)
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      title,
      subject,
      department,
      semester,
      description,
      file_url,
      file_name,
      file_type,
    } = req.body;

    if (!title || !subject || !file_url) {
      logPrivateError("NotesCreateValidation", { hasTitle: Boolean(title), hasSubject: Boolean(subject), hasFileUrl: Boolean(file_url) }, req);
      return res.status(400).json({
        success: false,
        error: "Title, subject, and uploaded file are required.",
      });
    }

    const normalizedFileType = normalizeFileType(file_type);

    const client = getWriteClient(req);
    const authorUserId = await resolveAuthUserIdForInsert(client, req);
    const { data, error } = await client
      .from("academics_notes")
      .insert({
        user_id: authorUserId,
        title: title.trim(),
        subject: subject.trim(),
        department: department || null,
        semester:
          semester !== undefined && semester !== null && semester !== ""
            ? Number(semester)
            : null,
        description: description?.trim() || null,
        file_url,
        file_name:
          (typeof file_name === "string" && file_name.trim()) ||
          file_url.split("/").pop() ||
          "document.pdf",
        file_type: normalizedFileType,
        status: "approved", // auto-approve notes for peer sharing
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;

    await invalidateNotesCaches();
    res.json({ success: true, data });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "NotesCreateError",
      status: 500,
      req,
      message: "Failed to save note. Please try again.",
    });
  }
});

// PUT /api/notes/:id - Update note metadata
router.put("/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, subject, department, semester, description, status } =
      req.body;

    // Check ownership or admin
    const { data: note } = await supabase
      .from("academics_notes")
      .select("user_id")
      .eq("id", id)
      .maybeSingle();

    if (!note) {
      logPrivateError("NotesUpdateNotFound", { id }, req);
      return res.status(404).json({ success: false, error: "Note not found." });
    }

    const { allowed, isAdmin } = await checkOwnerOrAdmin(req, note.user_id);
    if (!allowed) {
      logPrivateError("NotesUpdateUnauthorized", { id, userId: req.user.id }, req);
      return res
        .status(403)
        .json({ success: false, error: "You do not have permission to update this note." });
    }

    const updates = {};
    if (title !== undefined) updates.title = title;
    if (subject !== undefined) updates.subject = subject;
    if (department !== undefined) updates.department = department;
    if (semester !== undefined) updates.semester = Number(semester);
    if (description !== undefined) updates.description = description;
    if (status !== undefined && isAdmin) updates.status = status;

    const client = getWriteClient(req);
    const { data, error } = await client
      .from("academics_notes")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    await invalidateNotesCaches();
    res.json({ success: true, data });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "NotesUpdateError",
      status: 500,
      req,
      message: "Failed to update note. Please try again.",
    });
  }
});

// DELETE /api/notes/:id - Delete a note
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const client = getWriteClient(req);
    const { data: note } = await client
      .from("academics_notes")
      .select("user_id, file_url")
      .eq("id", id)
      .maybeSingle();

    if (!note) {
      logPrivateError("NotesDeleteNotFound", { id }, req);
      return res.status(404).json({ success: false, error: "Note not found." });
    }

    const { allowed, isAdmin, isDbAdmin } = await checkOwnerOrAdmin(req, note.user_id);
    if (!allowed) {
      logPrivateError("NotesDeleteUnauthorized", { id, userId: req.user.id }, req);
      return res
        .status(403)
        .json({ success: false, error: "You do not have permission to delete this note." });
    }

    const { error } = await client.from("academics_notes").delete().eq("id", id);
    if (error) throw error;

    try {
      await deleteStorageFileByUrl(note.file_url, {
        authToken: isDbAdmin ? null : req.headers.authorization,
        useAdminClient: isAdmin || isDbAdmin,
      });
    } catch (storageErr) {
      logPrivateError("NotesStorageDeleteWarning", storageErr, req);
    }

    await invalidateNotesCaches();
    res.json({ success: true, message: "Note deleted successfully" });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "NotesDeleteError",
      status: 500,
      req,
      message: "Failed to delete note. Please try again.",
    });
  }
});

// POST /api/notes/:id/download - Atomically increment download count
router.post("/:id/download", async (req, res) => {
  try {
    const { id } = req.params;
    const newCount = await incrementResourceDownloads({
      table: "academics_notes",
      id,
      notFoundContext: "NotesDownloadNotFound",
      req,
    });
    if (newCount === null) {
      return res.status(404).json({ success: false, error: "Note not found." });
    }

    // Update only this note's cached entry instead of invalidating all list caches
    appCache.delete(`notes:id:${id}`);
    appCache.invalidatePrefix("stats:");
    res.json({ success: true, downloads: newCount });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "NotesDownloadError",
      status: 500,
      req,
      message: "Failed to record note download.",
    });
  }
});

export default router;
