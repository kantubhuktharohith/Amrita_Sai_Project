import { Router } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  supabase,
  getSupabaseAdminClient,
  getSupabaseClient,
} from "../services/supabase.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import { isUserAdmin } from "../utils/collegeEmail.js";
import { resolveAuthUserIdForInsert } from "../utils/adminAuth.js";
import { deleteStorageFileByUrl } from "../services/supabaseStorage.js";
import { appCache } from "../utils/cache.js";
import {
  logPrivateError,
  sendGenericError,
} from "../utils/errorHandler.js";

const router = Router();
const NOTES_CACHE_TTL_MS = 60 * 1000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DRIVE_SETTINGS_DIR = path.resolve(__dirname, "../../data");
const DRIVE_SETTINGS_FILE = path.join(DRIVE_SETTINGS_DIR, "notes_drive_settings.json");

const DEFAULT_YEAR_LINKS = {
  year1: "",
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

let driveSettingsCache = null;

function sanitizeBranchMap(raw) {
  const out = {};
  if (raw && typeof raw === "object") {
    for (const [branch, val] of Object.entries(raw)) {
      const cleanBranch = String(branch || "").trim();
      const cleanVal = typeof val === "string" ? val.trim() : "";
      if (cleanBranch && cleanVal) {
        out[cleanBranch] = cleanVal;
      }
    }
  }
  return out;
}

function readDriveSettings() {
  if (driveSettingsCache !== null) return driveSettingsCache;
  try {
    if (fs.existsSync(DRIVE_SETTINGS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DRIVE_SETTINGS_FILE, "utf8"));
      const rawYearLinks = parsed?.yearLinks || {};
      const rawBranchLinks = parsed?.branchLinks || {};
      driveSettingsCache = {
        driveUrl: typeof parsed?.driveUrl === "string" ? parsed.driveUrl.trim() : "",
        yearLinks: {
          year1: typeof rawYearLinks.year1 === "string" ? rawYearLinks.year1.trim() : "",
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
      return driveSettingsCache;
    }
  } catch {
    // ignore corrupt settings file
  }
  driveSettingsCache = {
    driveUrl: "",
    yearLinks: { ...DEFAULT_YEAR_LINKS },
    branchLinks: { ...DEFAULT_BRANCH_LINKS },
  };
  return driveSettingsCache;
}

function writeDriveSettings({ driveUrl, yearLinks, branchLinks }) {
  const current = readDriveSettings();
  const nextBranchLinks = {
    year2: branchLinks?.year2 !== undefined ? sanitizeBranchMap(branchLinks.year2) : current.branchLinks.year2,
    year3: branchLinks?.year3 !== undefined ? sanitizeBranchMap(branchLinks.year3) : current.branchLinks.year3,
    year4: branchLinks?.year4 !== undefined ? sanitizeBranchMap(branchLinks.year4) : current.branchLinks.year4,
  };
  const next = {
    driveUrl: driveUrl !== undefined ? String(driveUrl || "").trim() : current.driveUrl,
    yearLinks: {
      year1: yearLinks?.year1 !== undefined ? String(yearLinks.year1 || "").trim() : current.yearLinks.year1,
      year2: yearLinks?.year2 !== undefined ? String(yearLinks.year2 || "").trim() : current.yearLinks.year2,
      year3: yearLinks?.year3 !== undefined ? String(yearLinks.year3 || "").trim() : current.yearLinks.year3,
      year4: yearLinks?.year4 !== undefined ? String(yearLinks.year4 || "").trim() : current.yearLinks.year4,
    },
    branchLinks: nextBranchLinks,
    updatedAt: new Date().toISOString(),
  };
  driveSettingsCache = {
    driveUrl: next.driveUrl,
    yearLinks: next.yearLinks,
    branchLinks: next.branchLinks,
  };
  fs.mkdirSync(DRIVE_SETTINGS_DIR, { recursive: true });
  fs.writeFileSync(DRIVE_SETTINGS_FILE, JSON.stringify(next, null, 2), "utf8");
  return driveSettingsCache;
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

async function resolveOptionalCaller(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return null;
    return { id: user.id, email: user.email, authHeader };
  } catch {
    return null;
  }
}

function getWriteClient(req) {
  if (req.user?.isDbAdmin && req.user?.role === "admin") {
    const adminClient = getSupabaseAdminClient();
    if (!adminClient) {
      throw new Error("SUPABASE_SERVICE_ROLE_KEY is required for DB admin write operations.");
    }
    return adminClient;
  }
  return getSupabaseClient(req.headers.authorization);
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
      } else if (requestedStatus && requestedStatus !== "approved") {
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
      if (subject && typeof subject === "string") {
        const sanitizedSubject = subject
          .replace(/[,()"'\\*%_]/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 100);
        if (sanitizedSubject) {
          query = query.ilike("subject", `%${sanitizedSubject}%`);
        }
      }
      if (userId && typeof userId === "string") {
        query = query.eq("user_id", userId);
      }
      if (effectiveStatus) {
        query = query.eq("status", effectiveStatus);
      }
      if (search && typeof search === "string") {
        const sanitizedSearch = search
          .replace(/[,()"'\\*%_]/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 100);
        if (sanitizedSearch) {
          query = query.or(
            `title.ilike.%${sanitizedSearch}%,subject.ilike.%${sanitizedSearch}%,description.ilike.%${sanitizedSearch}%`,
          );
        }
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
router.get("/drive-link", (_req, res) => {
  const settings = readDriveSettings();
  res.json({
    success: true,
    driveUrl: settings.driveUrl,
    yearLinks: settings.yearLinks,
    branchLinks: settings.branchLinks,
  });
});

// PUT /api/notes/drive-link - Save or clear Google Drive links (Admin only)
router.put("/drive-link", requireAuth, requireAdmin, (req, res) => {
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
      for (const key of ["year1", "year2", "year3", "year4"]) {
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
          for (const [branch, rawVal] of Object.entries(rawBranchLinks[yearKey])) {
            const val = String(rawVal || "").trim();
            if (val && !isValidHttpUrl(val)) {
              return res.status(400).json({
                success: false,
                error: `Please enter a valid http:// or https:// Drive link for ${yearKey.replace("year", "Year ")} — ${branch}.`,
              });
            }
            if (val) {
              yearMap[branch] = val;
            }
          }
          sanitizedBranchLinks[yearKey] = yearMap;
        }
      }
    }

    const saved = writeDriveSettings({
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

    const rawType = String(file_type || "pdf").toLowerCase();
    const normalizedFileType = ["pdf", "image", "doc"].includes(rawType)
      ? rawType
      : ["png", "jpg", "jpeg", "gif", "webp"].includes(rawType)
        ? "image"
        : "doc";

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

    let isAdmin = Boolean(req.user?.isDbAdmin && req.user?.role === "admin");
    if (note.user_id !== req.user.id && !isAdmin) {
      isAdmin = await isUserAdmin(
        req.user.id,
        req.headers.authorization,
        req.user.email,
      );

      if (!isAdmin) {
        logPrivateError("NotesUpdateUnauthorized", { id, userId: req.user.id }, req);
        return res
          .status(403)
          .json({ success: false, error: "You do not have permission to update this note." });
      }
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

    const isDbAdmin = Boolean(req.user?.isDbAdmin && req.user?.role === "admin");
    let isAdmin = isDbAdmin;
    if (note.user_id !== req.user.id && !isDbAdmin) {
      isAdmin = await isUserAdmin(
        req.user.id,
        req.headers.authorization,
        req.user.email,
      );

      if (!isAdmin) {
        logPrivateError("NotesDeleteUnauthorized", { id, userId: req.user.id }, req);
        return res
          .status(403)
          .json({ success: false, error: "You do not have permission to delete this note." });
      }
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
    const client = getSupabaseAdminClient() || supabase;

    // Prefer atomic SQL RPC (no lost updates or RLS failures)
    const { data: rpcCount, error: rpcErr } = await client.rpc(
      "increment_resource_downloads",
      { p_table: "academics_notes", p_id: id },
    );

    let newCount = null;
    if (!rpcErr && typeof rpcCount === "number") {
      newCount = rpcCount;
    } else if (!rpcErr && rpcCount === null) {
      logPrivateError("NotesDownloadNotFound", { id }, req);
      return res.status(404).json({ success: false, error: "Note not found." });
    } else {
      // Fallback if RPC migration hasn't been applied yet
      const { data: note, error: fetchErr } = await client
        .from("academics_notes")
        .select("downloads, status")
        .eq("id", id)
        .single();

      if (fetchErr || !note || note.status !== "approved") {
        logPrivateError("NotesDownloadNotFound", { id, fetchErr }, req);
        return res.status(404).json({ success: false, error: "Note not found." });
      }

      newCount = (note.downloads || 0) + 1;
      const { error: updateErr } = await client
        .from("academics_notes")
        .update({ downloads: newCount })
        .eq("id", id);

      if (updateErr) throw updateErr;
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
