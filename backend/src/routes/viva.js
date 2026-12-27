import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  MAX_VIVA_BANK_SIZE,
  DEFAULT_SESSION_COUNT,
  getLabKey,
  getVivaLabSummaries,
  getVivaSettings,
  updateVivaSettings,
  filterVivaQuestions,
  pickNonRepeatingQuestions,
  getVivaQuestionsFromDB,
  addVivaQuestionToDB,
  bulkDumpVivaQuestionsToDB,
  deleteVivaQuestionFromDB,
} from "../services/vivaQuestionsStore.js";
import {
  logPrivateError,
  sendGenericError,
} from "../utils/errorHandler.js";

const router = Router();

// GET /api/viva - List viva questions (optionally filtered)
router.get("/", async (req, res) => {
  try {
    const { branch, subject, search } = req.query || {};
    const all = await getVivaQuestionsFromDB();
    const filtered = filterVivaQuestions(all, {
      branch,
      subject,
      search,
    });

    const settings = await getVivaSettings();
    res.json({
      success: true,
      count: filtered.length,
      totalInBank: all.length,
      maxCapacity: MAX_VIVA_BANK_SIZE,
      sessionSize: settings.questionsPerStudent,
      labs: getVivaLabSummaries(all),
      data: filtered,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "VivaQuestionsListError",
      status: 500,
      req,
      message: "Failed to load viva questions. Please try again.",
    });
  }
});

// GET /api/viva/settings - Read admin viva settings
router.get("/settings", async (req, res) => {
  try {
    const data = await getVivaSettings();
    res.json({
      success: true,
      data,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "VivaSettingsReadError",
      status: 500,
      req,
      message: "Failed to load viva settings. Please try again.",
    });
  }
});

// PUT /api/viva/settings - Update per-student question count (Admin only)
router.put("/settings", requireAuth, requireAdmin, async (req, res) => {
  try {
    const raw = req.body?.questionsPerStudent;
    const num = Math.floor(Number(raw));
    if (!Number.isFinite(num) || num < 1 || num > MAX_VIVA_BANK_SIZE) {
      return res.status(400).json({
        success: false,
        error: `Questions per student must be between 1 and ${MAX_VIVA_BANK_SIZE}.`,
      });
    }
    const updated = await updateVivaSettings({ questionsPerStudent: num });
    res.json({
      success: true,
      message: `Set ${updated.questionsPerStudent} question${updated.questionsPerStudent === 1 ? "" : "s"} per student.`,
      data: updated,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "VivaSettingsUpdateError",
      status: 500,
      req,
      message: "Failed to update viva settings. Please try again.",
    });
  }
});

// GET /api/viva/session - Pick admin-configured questions matching user filters (non-repeating + jumbled)
router.get("/session", async (req, res) => {
  try {
    const { branch, subject, search } = req.query || {};
    const all = await getVivaQuestionsFromDB();
    const filtered = filterVivaQuestions(all, {
      branch,
      subject,
      search,
    });
    const settings = await getVivaSettings();
    const requestedCount = settings.questionsPerStudent || DEFAULT_SESSION_COUNT;
    const picked = await pickNonRepeatingQuestions(filtered, requestedCount);

    res.json({
      success: true,
      count: picked.length,
      matchingPoolSize: filtered.length,
      totalInBank: all.length,
      requestedCount,
      rotationMode: "non-repeating",
      data: picked,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "VivaSessionError",
      status: 500,
      req,
      message: "Failed to start viva session. Please try again.",
    });
  }
});

// POST /api/viva - Add a single viva question (Admin only)
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { branch, subject, question, answer, tip } = req.body || {};

    if (!question?.trim() || !answer?.trim()) {
      logPrivateError(
        "VivaQuestionCreateValidation",
        {
          hasQuestion: Boolean(question?.trim()),
          hasAnswer: Boolean(answer?.trim()),
        },
        req,
      );
      return res.status(400).json({
        success: false,
        error: "Both question and answer are required.",
      });
    }

    const existing = await getVivaQuestionsFromDB();
    const labKey = getLabKey(branch, subject);
    const labCount = existing.filter(
      (q) => getLabKey(q.branch, q.subject) === labKey,
    ).length;
    if (labCount >= MAX_VIVA_BANK_SIZE) {
      return res.status(400).json({
        success: false,
        error: `This department & lab already has ${MAX_VIVA_BANK_SIZE} questions. Delete some or use Bulk Dump with replace enabled.`,
      });
    }

    const created = await addVivaQuestionToDB({
      branch,
      subject,
      question,
      answer,
      tip,
    });

    res.status(201).json({
      success: true,
      message: "Viva question added successfully",
      data: created,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "VivaQuestionCreateError",
      status: 500,
      req,
      message: "Failed to add viva question. Please try again.",
    });
  }
});

// POST /api/viva/bulk - Bulk dump up to 50 viva questions (Admin only)
router.post("/bulk", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { questions, replace = false } = req.body || {};

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({
        success: false,
        error: "Please provide a non-empty array of viva questions.",
      });
    }

    const validCount = questions.filter(
      (q) => q?.question?.trim() && q?.answer?.trim(),
    ).length;

    if (validCount === 0) {
      return res.status(400).json({
        success: false,
        error: "Each question must include both 'question' and 'answer' fields.",
      });
    }

    const result = await bulkDumpVivaQuestionsToDB(questions, {
      replace: Boolean(replace),
    });

    const skippedNote =
      result.skippedByCap > 0
        ? ` (${result.skippedByCap} skipped — ${MAX_VIVA_BANK_SIZE}/lab limit reached)`
        : "";

    res.status(201).json({
      success: true,
      message: `Saved ${result.inserted.length} viva question${result.inserted.length === 1 ? "" : "s"}${skippedNote}.`,
      insertedCount: result.inserted.length,
      skippedByCap: result.skippedByCap || 0,
      totalInBank: result.total,
      maxCapacity: MAX_VIVA_BANK_SIZE,
      labs: result.labs || [],
      data: result.inserted,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "VivaQuestionsBulkError",
      status: 500,
      req,
      message: "Failed to import viva questions. Please try again.",
    });
  }
});

// DELETE /api/viva/:id - Delete a single viva question (Admin only)
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (!id?.trim()) {
      return res.status(400).json({
        success: false,
        error: "Question ID is required.",
      });
    }
    await deleteVivaQuestionFromDB(id);
    res.json({
      success: true,
      message: "Viva question deleted successfully",
      id,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "VivaQuestionDeleteError",
      status: 500,
      req,
      message: "Failed to delete viva question. Please try again.",
    });
  }
});

export default router;
