import { Router } from "express";
import { supabase, getSupabaseClient } from "../services/supabase.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import { appCache } from "../utils/cache.js";

const router = Router();
const NOTES_CACHE_TTL_MS = 60 * 1000;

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

    const cacheKey = `notes:list:${JSON.stringify({
      department: department || "",
      semester: semester || "",
      subject: subject || "",
      search: search || "",
      userId: userId || "",
      status: status || "",
      limit: Number(limit),
      offset: Number(offset),
      orderBy: orderBy || "",
    })}`;

    const result = await appCache.getOrSet(
      cacheKey,
      async () => {
        let query = supabase.from("notes").select("*", { count: "exact" });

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
          query = query.ilike("subject", `%${subject}%`);
        }
        if (userId && typeof userId === "string") {
          query = query.eq("user_id", userId);
        }
        if (status && typeof status === "string") {
          query = query.eq("status", status);
        }
        if (search && typeof search === "string") {
          query = query.or(
            `title.ilike.%${search}%,subject.ilike.%${search}%,description.ilike.%${search}%`,
          );
        }

        const { data, error, count } = await query.range(
          Number(offset),
          Number(offset) + Number(limit) - 1,
        );

        if (error) throw error;

        return {
          count,
          data: data || [],
        };
      },
      NOTES_CACHE_TTL_MS,
    );

    if (!userId && status !== "pending") {
      res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    }

    res.json({
      success: true,
      count: result.count,
      data: result.data,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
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
          .from("notes")
          .select("*")
          .eq("id", id)
          .single();
        if (error || !data) return null;
        return data;
      },
      NOTES_CACHE_TTL_MS,
    );

    if (!note) {
      return res.status(404).json({ success: false, error: "Note not found" });
    }

    res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    res.json({
      success: true,
      data: note,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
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
      return res.status(400).json({
        success: false,
        error: "Title, subject, and file URL are required",
      });
    }

    const rawType = String(file_type || "pdf").toLowerCase();
    const normalizedFileType = ["pdf", "image", "doc"].includes(rawType)
      ? rawType
      : ["png", "jpg", "jpeg", "gif", "webp"].includes(rawType)
        ? "image"
        : "doc";

    const client = getSupabaseClient(req.headers.authorization);
    const { data, error } = await client
      .from("notes")
      .insert({
        user_id: req.user.id,
        title: title.trim(),
        subject: subject.trim(),
        department: department || null,
        semester: semester ? Number(semester) : null,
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
    console.error("POST /api/notes error:", error);
    res.status(500).json({ success: false, error: error.message });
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
      .from("notes")
      .select("user_id")
      .eq("id", id)
      .maybeSingle();

    if (!note) {
      return res.status(404).json({ success: false, error: "Note not found" });
    }

    let isAdmin = false;
    if (note.user_id !== req.user.id) {
      // Check if admin
      const { data: role } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", req.user.id)
        .eq("role", "admin")
        .maybeSingle();

      if (!role) {
        return res
          .status(403)
          .json({ success: false, error: "Unauthorized to update this note" });
      }
      isAdmin = true;
    }

    const updates = {};
    if (title !== undefined) updates.title = title;
    if (subject !== undefined) updates.subject = subject;
    if (department !== undefined) updates.department = department;
    if (semester !== undefined) updates.semester = Number(semester);
    if (description !== undefined) updates.description = description;
    if (status !== undefined && isAdmin) updates.status = status;

    const client = getSupabaseClient(req.headers.authorization);
    const { data, error } = await client
      .from("notes")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    await invalidateNotesCaches();
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/notes/:id - Delete a note
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const { data: note } = await supabase
      .from("notes")
      .select("user_id, file_url")
      .eq("id", id)
      .maybeSingle();

    if (!note) {
      return res.status(404).json({ success: false, error: "Note not found" });
    }

    if (note.user_id !== req.user.id) {
      // Check admin
      const { data: role } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", req.user.id)
        .eq("role", "admin")
        .maybeSingle();

      if (!role) {
        return res
          .status(403)
          .json({ success: false, error: "Unauthorized to delete this note" });
      }
    }

    const client = getSupabaseClient(req.headers.authorization);
    const { error } = await client.from("notes").delete().eq("id", id);
    if (error) throw error;

    await invalidateNotesCaches();
    res.json({ success: true, message: "Note deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/notes/:id/download - Increment download count
router.post("/:id/download", async (req, res) => {
  try {
    const { id } = req.params;
    const { data: note, error: fetchErr } = await supabase
      .from("notes")
      .select("downloads")
      .eq("id", id)
      .single();

    if (fetchErr || !note) {
      return res.status(404).json({ success: false, error: "Note not found" });
    }

    const newCount = (note.downloads || 0) + 1;
    const { error: updateErr } = await supabase
      .from("notes")
      .update({ downloads: newCount })
      .eq("id", id);

    if (updateErr) throw updateErr;

    await invalidateNotesCaches();
    res.json({ success: true, downloads: newCount });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
