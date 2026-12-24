import { Router } from "express";
import multer from "multer";
import * as XLSX from "xlsx";
import {
  supabase,
  getSupabaseClient,
  getSupabaseAdminClient,
  createEphemeralSupabaseClient,
} from "../services/supabase.js";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import { isCollegeEmail } from "../utils/collegeEmail.js";
import {
  getStudentsFromDB,
  addStudentToDB,
  deleteStudentFromDB,
  bulkAddStudentsToDB,
} from "../services/dbStore.js";
import { getAllStudentActivities } from "../services/activityStore.js";
import {
  GENERIC_ERROR_MESSAGE,
  logPrivateError,
  sendGenericError,
} from "../utils/errorHandler.js";

const ALLOWED_SPREADSHEET_EXTENSIONS = new Set(["xlsx", "xls", "csv"]);

const uploadSpreadsheet = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = String(file.originalname || "").split(".").pop()?.toLowerCase() || "";
    if (!ALLOWED_SPREADSHEET_EXTENSIONS.has(ext)) {
      return cb(new Error("Invalid spreadsheet file type"));
    }
    cb(null, true);
  },
});

function normalizeStudentRow(rawRow) {
  const normalized = {};
  for (const [rawKey, value] of Object.entries(rawRow)) {
    const key = String(rawKey)
      .trim()
      .toLowerCase()
      .replace(/[\s_-]+/g, " ");
    if (
      key === "roll number" ||
      key === "roll no" ||
      key === "rollno" ||
      key === "reg no" ||
      key === "registration number" ||
      key === "htno" ||
      key === "hall ticket"
    ) {
      normalized.roll_number = value;
    } else if (
      key === "full name" ||
      key === "name" ||
      key === "student name"
    ) {
      normalized.full_name = value;
    } else if (
      key === "email" ||
      key === "email address" ||
      key === "email id" ||
      key === "e mail" ||
      key === "mail" ||
      key === "student email" ||
      key === "student email id" ||
      key === "student id" ||
      key === "user id" ||
      key === "id"
    ) {
      normalized.email = value;
    } else if (
      key === "password" ||
      key === "pass" ||
      key === "passcode"
    ) {
      normalized.password = value;
    } else if (
      key === "phone number" ||
      key === "phone" ||
      key === "mobile" ||
      key === "mobile number" ||
      key === "contact"
    ) {
      normalized.phone_number = value;
    } else if (key === "department" || key === "dept" || key === "branch") {
      normalized.department = value;
    } else if (
      key === "year" ||
      key === "study year" ||
      key === "academic year"
    ) {
      normalized.year = value;
    } else if (
      key === "enrolled courses" ||
      key === "courses" ||
      key === "subjects"
    ) {
      normalized.enrolled_courses = value;
    }
  }
  return normalized;
}

const router = Router();

// GET /api/admin/all-uploads - Get all notes and exam papers
router.get("/all-uploads", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { data: notes, error: notesErr } = await supabase
      .from("academics_notes")
      .select("*")
      .order("created_at", { ascending: false });

    if (notesErr) throw notesErr;

    const { data: papers, error: papersErr } = await supabase
      .from("resources_exam_papers")
      .select("*")
      .order("created_at", { ascending: false });

    if (papersErr) throw papersErr;

    res.json({
      success: true,
      data: {
        notes: notes || [],
        examPapers: papers || [],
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

// PUT /api/admin/notes/:id/status - Update note status (approve/reject)
router.put("/notes/:id/status", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'approved' | 'rejected' | 'pending'
    if (!["approved", "rejected", "pending"].includes(status)) {
      logPrivateError("AdminNoteStatusValidation", { id, status }, req);
      return res
        .status(400)
        .json({ success: false, error: "Invalid note status. Must be approved, rejected, or pending." });
    }

    const { data, error } = await supabase
      .from("academics_notes")
      .update({ status })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "AdminNoteStatusError",
      status: 500,
      req,
      message: "Failed to update note status. Please try again.",
    });
  }
});

// PUT /api/admin/exam-papers/:id/status - Update exam paper status
router.put(
  "/exam-papers/:id/status",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      if (!["approved", "rejected", "pending"].includes(status)) {
        logPrivateError("AdminExamPaperStatusValidation", { id, status }, req);
        return res
          .status(400)
          .json({ success: false, error: "Invalid exam paper status. Must be approved, rejected, or pending." });
      }

      const { data, error } = await supabase
        .from("resources_exam_papers")
        .update({ status })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;

      res.json({ success: true, data });
    } catch (error) {
      return sendGenericError(res, error, {
        context: "AdminExamPaperStatusError",
        status: 500,
        req,
        message: "Failed to update exam paper status. Please try again.",
      });
    }
  },
);

// GET /api/admin/students - List all student records
router.get("/students", requireAuth, requireAdmin, async (req, res) => {
  try {
    const students = await getStudentsFromDB();
    res.json({ success: true, data: students });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "AdminStudentsListError",
      status: 500,
      req,
      message: "Failed to load student records. Please try again.",
    });
  }
});

// POST /api/admin/students - Manually add a student record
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

    if (!rollNumber || !rollNumber.trim()) {
      logPrivateError("AdminStudentCreateValidation", { reason: "Roll number required" }, req);
      return res
        .status(400)
        .json({ success: false, error: "Roll number is required." });
    }
    if (!fullName || !fullName.trim()) {
      logPrivateError("AdminStudentCreateValidation", { reason: "Student name required" }, req);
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
    const status = isDuplicate ? 409 : 500;
    return sendGenericError(res, error, {
      context: "AdminStudentCreateError",
      status,
      req,
      message: isDuplicate
        ? "A student with this roll number or email already exists."
        : "Failed to add student record. Please try again.",
    });
  }
});

// POST /api/admin/students/import - Bulk import students from Excel (.xlsx/.xls/.csv)
router.post(
  "/students/import",
  requireAuth,
  requireAdmin,
  uploadSpreadsheet.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        logPrivateError("AdminStudentImportValidation", { reason: "No file uploaded" }, req);
        return res.status(400).json({
          success: false,
          error: "Please select an Excel or CSV file to import.",
        });
      }

      const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        logPrivateError("AdminStudentImportValidation", { reason: "No sheets in workbook" }, req);
        return res.status(400).json({
          success: false,
          error: "The uploaded spreadsheet contains no sheets.",
        });
      }

      const sheet = workbook.Sheets[firstSheetName];
      const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

      if (!Array.isArray(rawRows) || rawRows.length === 0) {
        logPrivateError("AdminStudentImportValidation", { reason: "Empty spreadsheet" }, req);
        return res
          .status(400)
          .json({ success: false, error: "The uploaded spreadsheet is empty." });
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

        for (let i = 0; i < normalizedRows.length; i += 1) {
          const row = normalizedRows[i];
          const rowNum = i + 2;
          const cleanEmail = String(row.email || "").trim().toLowerCase();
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
            logPrivateError("AdminStudentImportRowError", { rowNum, email: cleanEmail, error: rowErr?.message }, req);
            skippedReasons.push(
              `Row ${rowNum} (${cleanEmail}): Could not import row`,
            );
          }
        }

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
        message: `Imported ${result.importedCount} student${result.importedCount === 1 ? "" : "s"}${
          result.skippedCount > 0 ? ` (${result.skippedCount} skipped)` : ""
        }.`,
      });
    } catch (error) {
      return sendGenericError(res, error, {
        context: "AdminStudentImportError",
        status: 500,
        req,
        message: "Failed to import students. Please verify the spreadsheet format and try again.",
      });
    }
  },
);

// DELETE /api/admin/students/:id - Delete a student record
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

const PROFILE_INPUT_CHECKS = [
  {
    key: "full_name",
    label: "Full Name",
    check: (p) => Boolean(p?.full_name?.trim()),
  },
  {
    key: "department",
    label: "Department",
    check: (p) => Boolean(p?.department?.trim()),
  },
  { key: "year", label: "Year of Study", check: (p) => Boolean(p?.year) },
  {
    key: "avatar_url",
    label: "Profile Photo",
    check: (p) => Boolean(p?.avatar_url?.trim()),
  },
  { key: "bio", label: "Bio", check: (p) => Boolean(p?.bio?.trim()) },
  {
    key: "skills",
    label: "Skills",
    check: (p) => Array.isArray(p?.skills) && p.skills.length > 0,
  },
  {
    key: "github_url",
    label: "GitHub",
    check: (p) => Boolean(p?.github_url?.trim()),
  },
  {
    key: "linkedin_url",
    label: "LinkedIn",
    check: (p) => Boolean(p?.linkedin_url?.trim()),
  },
  {
    key: "twitter_url",
    label: "Twitter / X",
    check: (p) => Boolean(p?.twitter_url?.trim()),
  },
  {
    key: "website_url",
    label: "Portfolio / Website",
    check: (p) => Boolean(p?.website_url?.trim()),
  },
];

function computeStudentTracking(
  profile,
  studentRecord,
  userNotes,
  userPapers,
  userActivity = null,
) {
  const fieldBreakdown = PROFILE_INPUT_CHECKS.map((item) => ({
    key: item.key,
    label: item.label,
    completed: profile ? item.check(profile) : false,
  }));
  const completedFieldsCount = fieldBreakdown.filter((f) => f.completed).length;
  const profileCompletion = Math.round(
    (completedFieldsCount / PROFILE_INPUT_CHECKS.length) * 100,
  );

  const approvedNotes = userNotes.filter((n) => n.status === "approved").length;
  const pendingNotes = userNotes.filter((n) => n.status === "pending").length;
  const notesDownloads = userNotes.reduce(
    (sum, n) => sum + (Number(n.downloads) || 0),
    0,
  );

  const approvedPapers = userPapers.filter(
    (p) => p.status === "approved",
  ).length;
  const pendingPapers = userPapers.filter((p) => p.status === "pending").length;
  const papersDownloads = userPapers.reduce(
    (sum, p) => sum + (Number(p.downloads) || 0),
    0,
  );

  const totalUploads = userNotes.length + userPapers.length;
  const approvedUploads = approvedNotes + approvedPapers;
  const totalDownloads = notesDownloads + papersDownloads;

  // Per-user learning activity (courses, study time, note downloads, mock interviews)
  const courseProgress = userActivity?.courseProgress || {};
  const progressEntries = Object.values(courseProgress);
  const enrolledFromActivity = progressEntries.filter(
    (e) => e?.enrolled,
  ).length;
  const completedCoursesCount = progressEntries.filter(
    (e) => e?.completed,
  ).length;
  const totalStudySeconds = progressEntries.reduce(
    (sum, e) => sum + (Number(e?.studySeconds) || 0),
    0,
  );

  const noteDownloadsObj = userActivity?.noteDownloads || {
    totalDownloads: 0,
    noteIds: [],
  };
  const notesDownloadedCount = Number(noteDownloadsObj.totalDownloads) || 0;
  const uniqueNotesDownloadedCount = Array.isArray(noteDownloadsObj.noteIds)
    ? noteDownloadsObj.noteIds.length
    : 0;

  const interviewHistory = Array.isArray(userActivity?.interviewHistory)
    ? userActivity.interviewHistory
    : [];
  const interviewSessionsCount = interviewHistory.length;
  const avgInterviewScore =
    interviewSessionsCount > 0
      ? Math.round(
          interviewHistory.reduce(
            (acc, item) => acc + (Number(item?.overallScore) || 0),
            0,
          ) / interviewSessionsCount,
        )
      : 0;
  const latestReadiness =
    interviewHistory[0]?.readinessLevel || "Ready to start";

  const skillsCount = Array.isArray(profile?.skills)
    ? profile.skills.length
    : 0;
  const socialLinksCount = [
    "github_url",
    "linkedin_url",
    "twitter_url",
    "website_url",
  ].filter((k) => Boolean(profile?.[k]?.trim())).length;
  const enrolledCoursesCount = Math.max(
    enrolledFromActivity,
    Array.isArray(studentRecord?.enrolled_courses)
      ? studentRecord.enrolled_courses.length
      : 0,
  );

  // Weighted performance score (0 - 100)
  const profileScore = (profileCompletion / 100) * 30;
  const learningScore = Math.min(
    30,
    enrolledCoursesCount * 5 +
      completedCoursesCount * 10 +
      Math.min(10, Math.round(totalStudySeconds / 1800) * 2) +
      Math.min(10, interviewSessionsCount * 5) +
      Math.min(5, notesDownloadedCount),
  );
  const contributionScore = Math.min(
    25,
    approvedUploads * 8 +
      pendingUploadsCount(userNotes, userPapers) * 3,
  );
  const readinessScore = Math.min(15, skillsCount * 2 + socialLinksCount * 2);
  const performanceScore = Math.min(
    100,
    Math.round(
      profileScore + learningScore + contributionScore + readinessScore,
    ),
  );

  let performanceTier = "Needs Attention";
  if (performanceScore >= 80) performanceTier = "Excellent";
  else if (performanceScore >= 55) performanceTier = "Good";
  else if (performanceScore >= 30) performanceTier = "Average";

  const recentActivity = [
    ...userNotes.map((n) => ({
      id: n.id,
      type: "Note",
      title: n.title,
      subject: n.subject,
      status: n.status || "approved",
      downloads: Number(n.downloads) || 0,
      created_at: n.created_at,
    })),
    ...userPapers.map((p) => ({
      id: p.id,
      type: "Exam Paper",
      title: p.title,
      subject: p.subject,
      status: p.status || "approved",
      downloads: Number(p.downloads) || 0,
      created_at: p.created_at,
    })),
  ]
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
    .slice(0, 8);

  return {
    profileCompletion,
    completedFieldsCount,
    totalFieldsCount: PROFILE_INPUT_CHECKS.length,
    fieldBreakdown,
    notesCount: userNotes.length,
    approvedNotes,
    pendingNotes,
    papersCount: userPapers.length,
    approvedPapers,
    pendingPapers,
    totalUploads,
    approvedUploads,
    totalDownloads,
    skillsCount,
    socialLinksCount,
    enrolledCoursesCount,
    completedCoursesCount,
    totalStudySeconds,
    notesDownloadedCount,
    uniqueNotesDownloadedCount,
    interviewSessionsCount,
    avgInterviewScore,
    latestReadiness,
    performanceScore,
    performanceTier,
    recentActivity,
  };
}

function pendingUploadsCount(notes, papers) {
  return (
    notes.filter((n) => n.status === "pending").length +
    papers.filter((p) => p.status === "pending").length
  );
}

async function getAuthEmailsByUserId() {
  const adminClient = getSupabaseAdminClient();
  const emailMap = new Map();
  if (!adminClient) return emailMap;

  try {
    let page = 1;
    const perPage = 1000;
    while (true) {
      const { data, error } = await adminClient.auth.admin.listUsers({
        page,
        perPage,
      });
      if (error) break;
      const users = data?.users || [];
      for (const u of users) {
        if (u?.id && u?.email) {
          emailMap.set(u.id, u.email.trim().toLowerCase());
        }
      }
      if (users.length < perPage) break;
      page += 1;
    }
  } catch (err) {
    console.warn("[admin] Failed to list auth user emails:", err.message);
  }
  return emailMap;
}

// GET /api/admin/student-tracking - Profile-based student search + complete tracking & performance
router.get(
  "/student-tracking",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const readClient = getSupabaseAdminClient() || supabase;
      const [
        profilesRes,
        notesRes,
        papersRes,
        directoryStudents,
        activitiesByUser,
        authEmailsByUserId,
      ] = await Promise.all([
        readClient
          .from("profiles")
          .select("*")
          .order("updated_at", { ascending: false }),
        readClient
          .from("academics_notes")
          .select("id, user_id, title, subject, status, downloads, created_at"),
        readClient
          .from("resources_exam_papers")
          .select("id, user_id, title, subject, status, downloads, created_at"),
        getStudentsFromDB(),
        getAllStudentActivities(),
        getAuthEmailsByUserId(),
      ]);

      if (profilesRes.error) throw profilesRes.error;
      if (notesRes.error) throw notesRes.error;
      if (papersRes.error) throw papersRes.error;

      const profiles = profilesRes.data || [];
      const notes = notesRes.data || [];
      const papers = papersRes.data || [];

      const notesByUser = new Map();
      for (const n of notes) {
        if (!n.user_id) continue;
        if (!notesByUser.has(n.user_id)) notesByUser.set(n.user_id, []);
        notesByUser.get(n.user_id).push(n);
      }

      const papersByUser = new Map();
      for (const p of papers) {
        if (!p.user_id) continue;
        if (!papersByUser.has(p.user_id)) papersByUser.set(p.user_id, []);
        papersByUser.get(p.user_id).push(p);
      }

      const matchedDirectoryIds = new Set();
      const matchedEmails = new Set();
      const directoryByName = new Map();
      const directoryByEmail = new Map();
      for (const s of directoryStudents) {
        const nameKey = String(s.full_name || "")
          .trim()
          .toLowerCase();
        if (nameKey && !directoryByName.has(nameKey)) {
          directoryByName.set(nameKey, s);
        }
        const emailKey = String(s.email_id || s.email || "")
          .trim()
          .toLowerCase();
        if (emailKey && !directoryByEmail.has(emailKey)) {
          directoryByEmail.set(emailKey, s);
        }
      }

      const activeProfiles = profiles;

      const trackedProfiles = activeProfiles.map((p) => {
        const authEmail = p.user_id
          ? authEmailsByUserId.get(p.user_id) || ""
          : "";
        const effectiveEmail = (authEmail || p.email || "").trim().toLowerCase();
        if (effectiveEmail) matchedEmails.add(effectiveEmail);
        const nameKey = String(p.full_name || "")
          .trim()
          .toLowerCase();
        const matchedDir =
          (effectiveEmail ? directoryByEmail.get(effectiveEmail) : null) ||
          (nameKey ? directoryByName.get(nameKey) : null);
        if (matchedDir) matchedDirectoryIds.add(matchedDir.id || matchedDir.email_id);

        const userNotes = notesByUser.get(p.user_id) || [];
        const userPapers = papersByUser.get(p.user_id) || [];
        const userActivity = p.user_id
          ? activitiesByUser[p.user_id] || null
          : null;

        return {
          id: p.user_id || p.id,
          profile_id: p.id,
          user_id: p.user_id,
          student_id: matchedDir?.id || null,
          source: matchedDir ? "profile+directory" : "profile",
          roll_number: matchedDir?.roll_number || "",
          full_name: p.full_name || matchedDir?.full_name || "Student Member",
          email: authEmail || p.email || matchedDir?.email || "",
          phone_number: matchedDir?.phone_number || "",
          department: p.department || matchedDir?.department || "",
          year: p.year || matchedDir?.year || null,
          avatar_url: p.avatar_url || null,
          bio: p.bio || "",
          skills: Array.isArray(p.skills) ? p.skills : [],
          github_url: p.github_url || "",
          linkedin_url: p.linkedin_url || "",
          twitter_url: p.twitter_url || "",
          website_url: p.website_url || "",
          enrolled_courses: Array.isArray(matchedDir?.enrolled_courses)
            ? matchedDir.enrolled_courses
            : [],
          created_at: p.created_at,
          updated_at: p.updated_at,
          tracking: computeStudentTracking(
            p,
            matchedDir,
            userNotes,
            userPapers,
            userActivity,
          ),
        };
      });

      const directoryOnly = directoryStudents
        .filter((s) => {
          const sid = s.id || s.email_id;
          const semail = String(s.email_id || s.email || "").trim().toLowerCase();
          if (sid && matchedDirectoryIds.has(sid)) return false;
          if (semail && matchedEmails.has(semail)) return false;
          return true;
        })
        .map((s) => {
          const emailVal = s.email_id || s.email || "";
          const studentId = s.id || emailVal;
          return {
            id: `dir_${studentId}`,
            profile_id: null,
            user_id: null,
            student_id: studentId,
            source: "directory",
            roll_number: s.roll_number || "",
            full_name:
              s.full_name || (emailVal ? emailVal.split("@")[0] : "Student"),
            email: emailVal,
            phone_number: s.phone_number || "",
            department: s.department || "",
            year: s.year || null,
            avatar_url: null,
            bio: "",
            skills: [],
            github_url: "",
            linkedin_url: "",
            twitter_url: "",
            website_url: "",
            enrolled_courses: Array.isArray(s.enrolled_courses)
              ? s.enrolled_courses
              : [],
            created_at: s.created_at || null,
            updated_at: s.updated_at || null,
            tracking: computeStudentTracking(null, s, [], [], null),
          };
        });

      res.json({
        success: true,
        data: [...trackedProfiles, ...directoryOnly],
      });
    } catch (error) {
      return sendGenericError(res, error, {
        context: "AdminStudentTrackingError",
        status: 500,
        req,
        message: "Failed to load student tracking data. Please try again.",
      });
    }
  },
);

async function findAuthUserByEmail(adminClient, email) {
  const target = email.trim().toLowerCase();
  let page = 1;
  const perPage = 1000;

  while (true) {
    const { data, error } = await adminClient.auth.admin.listUsers({
      page,
      perPage,
    });
    if (error) throw error;
    const users = data?.users || [];
    const match = users.find(
      (u) => (u.email || "").trim().toLowerCase() === target,
    );
    if (match) return match;
    if (users.length < perPage) return null;
    page += 1;
  }
}

async function createOrUpdateStudentAccount({
  email,
  password,
  fullName,
  department,
  year,
  authHeader,
}) {
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanFullName = fullName?.trim() || cleanEmail.split("@")[0];
  const cleanDept = department?.trim() || null;
  const cleanYear = year ? Number(year) : null;
  const userMetadata = {
    full_name: cleanFullName,
    department: cleanDept || "",
    year: cleanYear ? String(cleanYear) : "",
  };

  const adminClient = getSupabaseAdminClient();
  let user = null;
  let session = null;
  let requiresEmailConfirmation = false;
  let updatedExisting = false;

  if (adminClient) {
    const { data, error } = await adminClient.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      user_metadata: userMetadata,
    });

    if (error) {
      const isAlreadyRegistered =
        error.code === "email_exists" ||
        /already\s*(been\s*)?registered|already\s*exists/i.test(
          error.message || "",
        );

      if (!isAlreadyRegistered) {
        throw new Error(error.message);
      }

      const existingUser = await findAuthUserByEmail(adminClient, cleanEmail);
      if (!existingUser) {
        throw new Error(error.message);
      }

      const { data: updatedData, error: updateError } =
        await adminClient.auth.admin.updateUserById(existingUser.id, {
          password,
          email_confirm: true,
          user_metadata: userMetadata,
        });

      if (updateError) {
        throw new Error(updateError.message);
      }

      user = updatedData.user;
      updatedExisting = true;
    } else {
      user = data.user;
    }
  } else {
    const ephemeralClient = createEphemeralSupabaseClient();
    const { data, error } = await ephemeralClient.auth.signUp({
      email: cleanEmail,
      password,
      options: { data: userMetadata },
    });
    if (error) {
      throw new Error(error.message);
    }
    if (
      !data.user ||
      (Array.isArray(data.user.identities) &&
        data.user.identities.length === 0)
    ) {
      throw new Error(
        "An account with this email already exists in Supabase Auth.",
      );
    }
    user = data.user;
    session = data.session;
    requiresEmailConfirmation = !session;
  }

  if (!user?.id) {
    throw new Error("Supabase did not return a created user.");
  }

  const profileClient = adminClient
    ? adminClient
    : session?.access_token
      ? getSupabaseClient(session.access_token)
      : authHeader
        ? getSupabaseClient(authHeader)
        : supabase;

  const baseProfilePayload = {
    user_id: user.id,
    full_name: cleanFullName,
    department: cleanDept,
    year: cleanYear,
    updated_at: new Date().toISOString(),
  };

  let { error: profileError } = await profileClient.from("profiles").upsert(
    { ...baseProfilePayload, email: cleanEmail },
    { onConflict: "user_id" },
  );

  if (
    profileError &&
    /profiles\.email|column .*email.* does not exist/i.test(
      profileError.message || "",
    )
  ) {
    ({ error: profileError } = await profileClient.from("profiles").upsert(
      baseProfilePayload,
      { onConflict: "user_id" },
    ));
  }

  if (profileError) {
    throw new Error(
      `User created in Auth, but failed to save profile in Supabase: ${profileError.message}`,
    );
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      user_metadata: user.user_metadata,
    },
    requiresEmailConfirmation,
    updatedExisting,
  };
}

// POST /api/admin/create-user - Create (or update existing) student account with a college email (Admin only)
router.post("/create-user", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { email, password, fullName, department, year } = req.body || {};

    if (!email || !password) {
      logPrivateError("AdminCreateUserValidation", { reason: "Email and password required" }, req);
      return res.status(400).json({
        success: false,
        error: "Student email ID and password are required.",
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    if (!isCollegeEmail(cleanEmail)) {
      logPrivateError("AdminCreateUserValidation", { reason: "Disallowed email domain" }, req);
      return res.status(403).json({
        success: false,
        error: "Only official college email addresses are allowed.",
      });
    }

    if (String(password).length < 6) {
      logPrivateError("AdminCreateUserValidation", { reason: "Password too short" }, req);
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

export default router;
