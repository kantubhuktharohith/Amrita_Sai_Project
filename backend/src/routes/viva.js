import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  MAX_VIVA_BANK_SIZE,
  DEFAULT_SESSION_COUNT,
  filterVivaQuestions,
  pickRandomQuestions,
  getVivaQuestionsFromDB,
  addVivaQuestionToDB,
  bulkDumpVivaQuestionsToDB,
  deleteVivaQuestionFromDB,
  clearVivaQuestionsFromDB,
} from "../services/vivaQuestionsStore.js";
import {
  GENERIC_ERROR_MESSAGE,
  logPrivateError,
  sendGenericError,
} from "../utils/errorHandler.js";

const router = Router();

// GET /api/viva - List viva questions (optionally filtered)
router.get("/", async (req, res) => {
  try {
    const { branch, subject, difficulty, search } = req.query || {};
    const all = await getVivaQuestionsFromDB();
    const filtered = filterVivaQuestions(all, {
      branch,
      subject,
      difficulty,
      search,
    });

    res.json({
      success: true,
      count: filtered.length,
      totalInBank: all.length,
      maxCapacity: MAX_VIVA_BANK_SIZE,
      sessionSize: DEFAULT_SESSION_COUNT,
      data: filtered,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "VivaQuestionsListError",
      status: 500,
      req,
    });
  }
});

// GET /api/viva/session - Pick 5 random questions matching user filters for 1 session
router.get("/session", async (req, res) => {
  try {
    const { branch, subject, difficulty, search, count } = req.query || {};
    const all = await getVivaQuestionsFromDB();
    const filtered = filterVivaQuestions(all, {
      branch,
      subject,
      difficulty,
      search,
    });
    const requestedCount = Math.max(
      1,
      Math.min(Number(count) || DEFAULT_SESSION_COUNT, 10),
    );
    const picked = pickRandomQuestions(filtered, requestedCount);

    res.json({
      success: true,
      count: picked.length,
      matchingPoolSize: filtered.length,
      totalInBank: all.length,
      requestedCount,
      data: picked,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "VivaSessionError",
      status: 500,
      req,
    });
  }
});

// POST /api/viva - Add a single viva question (Admin only)
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { branch, subject, difficulty, question, answer, tip } =
      req.body || {};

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
    if (existing.length >= MAX_VIVA_BANK_SIZE) {
      return res.status(400).json({
        success: false,
        error: `Question bank already has ${MAX_VIVA_BANK_SIZE} questions. Delete some or use Bulk Dump with replace enabled.`,
      });
    }

    const created = await addVivaQuestionToDB({
      branch,
      subject,
      difficulty,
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

    res.status(201).json({
      success: true,
      message: `Saved ${result.inserted.length} viva question${result.inserted.length === 1 ? "" : "s"} (${result.total}/${MAX_VIVA_BANK_SIZE} in bank).`,
      insertedCount: result.inserted.length,
      totalInBank: result.total,
      maxCapacity: MAX_VIVA_BANK_SIZE,
      data: result.inserted,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "VivaQuestionsBulkError",
      status: 500,
      req,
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
        error: GENERIC_ERROR_MESSAGE,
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
    });
  }
});

// DELETE /api/viva - Clear all viva questions (Admin only)
router.delete("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    await clearVivaQuestionsFromDB();
    res.json({
      success: true,
      message: "All viva questions cleared successfully",
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "VivaQuestionsClearError",
      status: 500,
      req,
    });
  }
});

export default router;
