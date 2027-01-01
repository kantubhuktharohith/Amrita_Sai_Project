import { Router } from "express";
import multer from "multer";
import * as XLSX from "xlsx";
import { supabase, getSupabaseAdminClient } from "../services/supabase.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  getAiSettings,
  updateAiSettings,
  setUserAiEnabled,
  getUsersAiAccessMap,
} from "../middleware/aiAccessMiddleware.js";
import { isCollegeEmail } from "../utils/collegeEmail.js";
import {
  getStudentsFromDB,
  addStudentToDB,
  deleteStudentFromDB,
  bulkAddStudentsToDB,
} from "../services/dbStore.js";
import { getAllStudentActivities } from "../services/activityStore.js";
import { appCache } from "../utils/cache.js";
import { logPrivateError, sendGenericError } from "../utils/errorHandler.js";
import { computeStudentTracking } from "../services/adminTrackingService.js";
import {
  normalizeStudentRow,
  createOrUpdateStudentAccount,
} from "../services/adminStudentService.js";

const ALLOWED_SPREADSHEET_EXTS = new Set(["xlsx", "xls", "csv"]);
const VALID_STATUSES = new Set(["approved", "rejected", "pending"]);
const getClient = () => getSupabaseAdminClient() || supabase;
const norm = (v) =>
  String(v || "")
    .trim()
    .toLowerCase();

const groupByUser = (items) => {
  const map = new Map();
  for (const item of items) {
    if (!item.user_id) continue;
    if (!map.has(item.user_id)) map.set(item.user_id, []);
    map.get(item.user_id).push(item);
  }
  return map;
};

const uploadSpreadsheet = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = norm(file.originalname).split(".").pop() || "";
    cb(
      ALLOWED_SPREADSHEET_EXTS.has(ext)
        ? null
        : new Error("Invalid spreadsheet file type"),
      ALLOWED_SPREADSHEET_EXTS.has(ext),
    );
  },
});

const router = Router();

// Shared status update handler for notes & exam papers
const updateItemStatus =
  ({ table, cachePrefix, label, validationCtx, errorCtx }) =>
  async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      if (!VALID_STATUSES.has(status)) {
        logPrivateError(validationCtx, { id, status }, req);
        return res.status(400).json({
          success: false,
          error: `Invalid ${label} status. Must be approved, rejected, or pending.`,
        });
      }
      const { data, error } = await getClient()
        .from(table)
        .update({ status })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      appCache.invalidatePrefix(cachePrefix);
      appCache.invalidatePrefix("stats:");
      res.json({ success: true, data });
    } catch (error) {
      return sendGenericError(res, error, {
        context: errorCtx,
        status: 500,
        req,
        message: `Failed to update ${label} status. Please try again.`,
      });
    }
  };

// GET /api/admin/all-uploads (always paginated server-side, 50 rows default)
router.get("/all-uploads", requireAuth, requireAdmin, async (req, res) => {
  try {
    const client = getClient();
    const limit = Math.max(1, Math.min(Number(req.query.limit) || 50, 100));
    const offset = Math.max(0, Number(req.query.offset) || 0);

    const [notesRes, papersRes] = await Promise.all([
      client
        .from("academics_notes")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(offset, offset + limit - 1),
      client
        .from("resources_exam_papers")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(offset, offset + limit - 1),
    ]);
    if (notesRes.error) throw notesRes.error;
    if (papersRes.error) throw papersRes.error;

    const notes = notesRes.data || [];
    const examPapers = papersRes.data || [];
    const notesTotal = notesRes.count ?? notes.length;
    const papersTotal = papersRes.count ?? examPapers.length;

    res.json({
      success: true,
      data: { notes, examPapers },
      pagination: {
        limit,
        offset,
        notesTotal,
        examPapersTotal: papersTotal,
        hasMoreNotes: offset + notes.length < notesTotal,
        hasMoreExamPapers: offset + examPapers.length < papersTotal,
      },
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "AdminPendingError",
      status: 500,
      req,
      message: "Failed to load pending uploads. Please try again.",
    });
  }
});

router.put(
  "/notes/:id/status",
  requireAuth,
  requireAdmin,
  updateItemStatus({
    table: "academics_notes",
    cachePrefix: "notes:",
    label: "note",
    validationCtx: "AdminNoteStatusValidation",
    errorCtx: "AdminNoteStatusError",
  }),
);

router.put(
  "/exam-papers/:id/status",
  requireAuth,
  requireAdmin,
  updateItemStatus({
    table: "resources_exam_papers",
    cachePrefix: "exam-papers:",
    label: "exam paper",
    validationCtx: "AdminExamPaperStatusValidation",
    errorCtx: "AdminExamPaperStatusError",
  }),
);

// GET /api/admin/students (always paginated server-side, 50 rows default)
router.get("/students", requireAuth, requireAdmin, async (req, res) => {
  try {
    const all = await getStudentsFromDB();
    const limit = Math.max(1, Math.min(Number(req.query.limit) || 50, 100));
    const offset = Math.max(0, Number(req.query.offset) || 0);
    const paged = all.slice(offset, offset + limit);
    res.json({
      success: true,
      data: paged,
      pagination: {
        total: all.length,
        limit,
        offset,
        hasMore: offset + paged.length < all.length,
      },
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "AdminStudentsListError",
      status: 500,
      req,
      message: "Failed to load student records. Please try again.",
    });
  }
});

// POST /api/admin/students
router.post("/students", requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      rollNumber,
      fullName,
      email,
      phoneNumber,
      department,
      year,
      enrolledCourses,
    } = req.body;
    if (!rollNumber?.trim()) {
      logPrivateError(
        "AdminStudentCreateValidation",
        { reason: "Roll number required" },
        req,
      );
      return res
        .status(400)
        .json({ success: false, error: "Roll number is required." });
    }
    if (!fullName?.trim()) {
      logPrivateError(
        "AdminStudentCreateValidation",
        { reason: "Student name required" },
        req,
      );
      return res
        .status(400)
        .json({ success: false, error: "Student full name is required." });
    }

    const coursesList = Array.isArray(enrolledCourses)
      ? enrolledCourses
      : typeof enrolledCourses === "string"
        ? enrolledCourses
            .split(",")
            .map((c) => c.trim())
            .filter(Boolean)
        : [];

    const student = await addStudentToDB({
      roll_number: rollNumber,
      full_name: fullName,
      email,
      phone_number: phoneNumber,
      department,
      year,
      enrolled_courses: coursesList,
    });
    res.status(201).json({
      success: true,
      data: student,
      message: "Student added successfully!",
    });
  } catch (error) {
    const isDuplicate = Boolean(error.message?.includes("already exists"));
    return sendGenericError(res, error, {
      context: "AdminStudentCreateError",
      status: isDuplicate ? 409 : 500,
      req,
      message: isDuplicate
        ? "A student with this roll number or email already exists."
        : "Failed to add student record. Please try again.",
    });
  }
});

// POST /api/admin/students/import
router.post(
  "/students/import",
  requireAuth,
  requireAdmin,
  uploadSpreadsheet.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        logPrivateError(
          "AdminStudentImportValidation",
          { reason: "No file uploaded" },
          req,
        );
        return res.status(400).json({
          success: false,
          error: "Please select an Excel or CSV file to import.",
        });
      }

      const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        logPrivateError(
          "AdminStudentImportValidation",
          { reason: "No sheets in workbook" },
          req,
        );
        return res.status(400).json({
          success: false,
          error: "The uploaded spreadsheet contains no sheets.",
        });
      }

      const rawRows = XLSX.utils.sheet_to_json(
        workbook.Sheets[firstSheetName],
        { defval: "" },
      );
      if (!Array.isArray(rawRows) || rawRows.length === 0) {
        logPrivateError(
          "AdminStudentImportValidation",
          { reason: "Empty spreadsheet" },
          req,
        );
        return res.status(400).json({
          success: false,
          error: "The uploaded spreadsheet is empty.",
        });
      }

      const normalizedRows = rawRows.map(normalizeStudentRow);
      const hasAuthImportRows = normalizedRows.some(
        (r) =>
          String(r.password || "").trim() !== "" ||
          (String(r.email || "").trim() !== "" &&
            !String(r.roll_number || "").trim()),
      );

      let result;
      if (hasAuthImportRows) {
        const imported = [];
        const skippedReasons = [];
        const IMPORT_CONCURRENCY = 5;
        const tasks = normalizedRows.map((row, i) => ({ row, rowNum: i + 2 }));
        let cursor = 0;

        const worker = async () => {
          while (cursor < tasks.length) {
            const { row, rowNum } = tasks[cursor];
            cursor += 1;
            const cleanEmail = norm(row.email);
            const cleanPassword = String(row.password || "");

            if (!cleanEmail || !cleanPassword) {
              skippedReasons.push(
                `Row ${rowNum}: Missing Student Email ID or Password`,
              );
              continue;
            }
            if (!isCollegeEmail(cleanEmail)) {
              skippedReasons.push(
                `Row ${rowNum}: "${cleanEmail}" is not a valid college email`,
              );
              continue;
            }
            if (cleanPassword.length < 6) {
              skippedReasons.push(
                `Row ${rowNum}: Password must be at least 6 characters`,
              );
              continue;
            }

            try {
              const created = await createOrUpdateStudentAccount({
                email: cleanEmail,
                password: cleanPassword,
                fullName: row.full_name,
                department: row.department,
                year: row.year,
                authHeader: req.headers.authorization,
              });
              imported.push(created.user);
            } catch (rowErr) {
              logPrivateError(
                "AdminStudentImportRowError",
                { rowNum, email: cleanEmail, error: rowErr?.message },
                req,
              );
              skippedReasons.push(
                `Row ${rowNum} (${cleanEmail}): Could not import row`,
              );
            }
          }
        };

        await Promise.all(
          Array.from(
            { length: Math.min(IMPORT_CONCURRENCY, tasks.length) },
            () => worker(),
          ),
        );

        result = {
          imported,
          importedCount: imported.length,
          skippedCount: skippedReasons.length,
          skippedReasons,
        };
      } else {
        result = await bulkAddStudentsToDB(normalizedRows);
      }

      res.status(201).json({
        success: true,
        importedCount: result.importedCount,
        skippedCount: result.skippedCount,
        skippedReasons: result.skippedReasons.slice(0, 20),
        data: result.imported,
        message: `Imported ${result.importedCount} student${result.importedCount === 1 ? "" : "s"}${result.skippedCount > 0 ? ` (${result.skippedCount} skipped)` : ""}.`,
      });
    } catch (error) {
      return sendGenericError(res, error, {
        context: "AdminStudentImportError",
        status: 500,
        req,
        message:
          "Failed to import students. Please verify the spreadsheet format and try again.",
      });
    }
  },
);

// DELETE /api/admin/students/:id
router.delete("/students/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await deleteStudentFromDB(id);
    res.json({ success: true, message: "Student deleted successfully", id });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "AdminStudentDeleteError",
      status: 500,
      req,
      message: "Failed to delete student record. Please try again.",
    });
  }
});

// GET /api/admin/student-tracking (always paginated server-side, 50 rows default)
router.get("/student-tracking", requireAuth, requireAdmin, async (req, res) => {
  try {
    const client = getClient();
    const limit = Math.max(1, Math.min(Number(req.query.limit) || 50, 100));
    const offset = Math.max(0, Number(req.query.offset) || 0);
    const search = String(req.query.search || "")
      .replace(/[,()"'\\*%_]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 100);
    const department = String(req.query.department || "").trim();
    const year =
      req.query.year !== undefined &&
      req.query.year !== "" &&
      req.query.year !== "all"
        ? Number(req.query.year)
        : null;

    const buildProfilesQuery = (withCount = false) => {
      let q = client
        .from("profiles")
        .select("*", withCount ? { count: "exact" } : undefined)
        .order("updated_at", { ascending: false });

      if (department && department !== "all") {
        q = q.eq("department", department);
      }
      if (Number.isFinite(year)) {
        q = q.eq("year", year);
      }
      if (search) {
        q = q.or(
          `full_name.ilike.%${search}%,email.ilike.%${search}%,department.ilike.%${search}%`,
        );
      }
      return q;
    };

    const {
      data: profileRows,
      error: profilesErr,
      count,
    } = await buildProfilesQuery(true).range(offset, offset + limit - 1);
    if (profilesErr) throw profilesErr;
    const profiles = profileRows || [];
    const totalProfiles = count ?? profiles.length;

    const userIds = profiles.map((p) => p.user_id).filter(Boolean);

    const [notesRows, papersRows, activitiesByUser, aiAccessMap] =
      userIds.length > 0
        ? await Promise.all([
            client
              .from("academics_notes")
              .select(
                "id, user_id, title, subject, status, downloads, created_at",
              )
              .in("user_id", userIds)
              .then((r) => {
                if (r.error) throw r.error;
                return r.data || [];
              }),
            client
              .from("resources_exam_papers")
              .select(
                "id, user_id, title, subject, status, downloads, created_at",
              )
              .in("user_id", userIds)
              .then((r) => {
                if (r.error) throw r.error;
                return r.data || [];
              }),
            getAllStudentActivities({ userIds }),
            getUsersAiAccessMap(userIds),
          ])
        : [[], [], {}, new Map()];

    const notesByUser = groupByUser(notesRows);
    const papersByUser = groupByUser(papersRows);

    // Build course title lookup so enrolled_courses shows readable names instead of raw IDs
    const courseTitlesById = new Map();
    const hasEnrolledActivities = Object.values(activitiesByUser).some((act) =>
      Object.values(act?.courseProgress || {}).some((entry) => entry?.enrolled),
    );
    if (hasEnrolledActivities) {
      try {
        const { data: coursesData } = await client
          .from("free_courses")
          .select("id, title");
        for (const c of coursesData || []) {
          if (c?.id && c?.title) {
            courseTitlesById.set(String(c.id), c.title);
          }
        }
      } catch {
        // Non-fatal: fall back to course IDs if free_courses cannot be read
      }
    }

    const trackedProfiles = profiles.map((p) => {
      const userActivity = p.user_id
        ? activitiesByUser[p.user_id] || null
        : null;
      const enrolledCourses = Object.entries(userActivity?.courseProgress || {})
        .filter(([, entry]) => Boolean(entry?.enrolled))
        .map(
          ([courseId]) => courseTitlesById.get(String(courseId)) || courseId,
        );

      return {
        id: p.user_id || p.id,
        profile_id: p.id,
        user_id: p.user_id,
        student_id: p.email || null,
        source: "profile",
        roll_number: "",
        full_name: p.full_name || "Student Member",
        email: p.email || "",
        phone_number: "",
        department: p.department || "",
        year: p.year || null,
        avatar_url: p.avatar_url || null,
        bio: p.bio || "",
        skills: Array.isArray(p.skills) ? p.skills : [],
        github_url: p.github_url || "",
        linkedin_url: p.linkedin_url || "",
        twitter_url: p.twitter_url || "",
        website_url: p.website_url || "",
        auth_provider: p.auth_provider || "email",
        last_login_at: p.last_login_at || null,
        ai_enabled:
          p.user_id && aiAccessMap.has(p.user_id)
            ? aiAccessMap.get(p.user_id)
            : true,
        enrolled_courses: enrolledCourses,
        created_at: p.created_at,
        updated_at: p.updated_at,
        tracking: computeStudentTracking(
          p,
          { enrolled_courses: enrolledCourses },
          notesByUser.get(p.user_id) || [],
          papersByUser.get(p.user_id) || [],
          userActivity,
        ),
      };
    });

    const total = totalProfiles ?? trackedProfiles.length;
    res.json({
      success: true,
      data: trackedProfiles,
      pagination: {
        total,
        limit: limit ?? total,
        offset,
        hasMore: offset + trackedProfiles.length < total,
      },
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "AdminStudentTrackingError",
      status: 500,
      req,
      message: "Failed to load student tracking data. Please try again.",
    });
  }
});

// POST /api/admin/create-user
router.post("/create-user", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { email, password, fullName, department, year } = req.body || {};
    if (!email || !password) {
      logPrivateError(
        "AdminCreateUserValidation",
        { reason: "Email and password required" },
        req,
      );
      return res.status(400).json({
        success: false,
        error: "Student email ID and password are required.",
      });
    }
    const cleanEmail = norm(email);
    if (!isCollegeEmail(cleanEmail)) {
      logPrivateError(
        "AdminCreateUserValidation",
        { reason: "Disallowed email domain" },
        req,
      );
      return res.status(403).json({
        success: false,
        error: "Only official college email addresses are allowed.",
      });
    }
    if (String(password).length < 6) {
      logPrivateError(
        "AdminCreateUserValidation",
        { reason: "Password too short" },
        req,
      );
      return res.status(400).json({
        success: false,
        error: "Password must be at least 6 characters long.",
      });
    }

    const result = await createOrUpdateStudentAccount({
      email: cleanEmail,
      password,
      fullName,
      department,
      year,
      authHeader: req.headers.authorization,
    });
    res.status(result.updatedExisting ? 200 : 201).json({
      success: true,
      updatedExisting: result.updatedExisting,
      user: result.user,
      requiresEmailConfirmation: result.requiresEmailConfirmation,
      message: result.updatedExisting
        ? "Existing student account updated, confirmed, and synced in Supabase!"
        : result.requiresEmailConfirmation
          ? "Account created in Supabase! The student must verify their email before signing in (add SUPABASE_SERVICE_ROLE_KEY in backend/.env to auto-confirm)."
          : "Student account created in Supabase successfully!",
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "AdminCreateUserError",
      status: 500,
      req,
      message: "Failed to create or update student account. Please try again.",
    });
  }
});

// GET /api/admin/ai-settings - Read global & year-wise AI on/off settings
router.get("/ai-settings", requireAuth, requireAdmin, async (req, res) => {
  try {
    const settings = await getAiSettings();
    res.json({ success: true, data: settings });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "AdminGetAiSettingsError",
      status: 500,
      req,
      message: "Failed to load AI access settings.",
    });
  }
});

// PATCH /api/admin/ai-settings - Toggle global or year-wise AI on/off
router.patch("/ai-settings", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { globalAiEnabled, yearAiEnabled, year, enabled } = req.body || {};
    const hasGlobal = typeof globalAiEnabled === "boolean";
    const hasYearMap = Boolean(
      yearAiEnabled && typeof yearAiEnabled === "object",
    );
    const hasSingleYear =
      year !== undefined && year !== null && typeof enabled === "boolean";

    if (!hasGlobal && !hasYearMap && !hasSingleYear) {
      return res.status(400).json({
        success: false,
        error:
          "Provide globalAiEnabled (boolean), yearAiEnabled (object), or { year, enabled }.",
      });
    }

    const updated = await updateAiSettings({
      globalAiEnabled,
      yearAiEnabled,
      year,
      enabled,
    });

    let message = "AI access settings updated.";
    if (hasSingleYear) {
      message = enabled
        ? `AI features turned ON for Year ${year} students.`
        : `AI features turned OFF for Year ${year} students.`;
    } else if (hasGlobal) {
      message = globalAiEnabled
        ? "AI features enabled globally for eligible users."
        : "AI features disabled globally for all users.";
    }

    res.json({
      success: true,
      data: updated,
      message,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "AdminUpdateAiSettingsError",
      status: 500,
      req,
      message:
        "Failed to update AI access settings. Please run the schema migration if needed.",
    });
  }
});

// PATCH /api/admin/students/:userId/ai-access - Toggle AI on/off for a specific user
router.patch(
  "/students/:userId/ai-access",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const { userId } = req.params;
      const { aiEnabled } = req.body || {};
      if (!userId) {
        return res
          .status(400)
          .json({ success: false, error: "Valid userId is required." });
      }
      if (typeof aiEnabled !== "boolean") {
        return res.status(400).json({
          success: false,
          error: "aiEnabled must be a boolean.",
        });
      }
      const updated = await setUserAiEnabled(userId, aiEnabled);
      res.json({
        success: true,
        data: { userId, aiEnabled: updated },
        message: updated
          ? "AI access turned ON for this student."
          : "AI access turned OFF for this student.",
      });
    } catch (error) {
      return sendGenericError(res, error, {
        context: "AdminUpdateStudentAiAccessError",
        status: 500,
        req,
        message:
          "Failed to update student AI access. Please run the schema migration if needed.",
      });
    }
  },
);

export default router;
