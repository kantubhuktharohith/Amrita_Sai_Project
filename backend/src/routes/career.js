import { Router } from "express";
import multer from "multer";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  getEffectiveAiAccess,
  requireAiAccess,
} from "../middleware/aiAccessMiddleware.js";
import {
  getMockInterviewUsage,
  limitMockInterviewStart,
  limitMockInterviewAiCall,
} from "../middleware/mockInterviewLimit.js";
import {
  getResumeAnalyzerUsage,
  checkResumeAnalyzerLimit,
  recordResumeAnalyzerSuccess,
} from "../middleware/resumeAnalyzerLimit.js";
import {
  createRateLimiter,
  getTokenOrIpKey,
} from "../middleware/securityMiddleware.js";
import {
  getRoadmapsFromDB,
  addRoadmapToDB,
  updateRoadmapInDB,
  deleteRoadmapFromDB,
} from "../services/dbStore.js";
import {
  analyzeRoadmapImage,
  generateRealtimeRoadmap,
  getAiStatus,
  VALID_CATEGORIES,
} from "../services/roadmapAnalyzer.js";
import {
  startMockInterview,
  evaluateMockAnswer,
  generateInterviewSummary,
  suggestTargetRolesFromResume,
  conductInterviewChatTurn,
} from "../services/mockInterviewService.js";
import {
  matchJobsFromResume,
  fetchLiveTechJobs,
} from "../services/jobMatcherService.js";
import { analyzeResumeWithGemini } from "../services/resumeAnalyzerService.js";
import { logPrivateError, sendGenericError } from "../utils/errorHandler.js";

const router = Router();
const roadmapsRouter = Router();
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

const CAREER_CATEGORIES = ["All Categories", ...VALID_CATEGORIES];

// GET /api/career/categories
router.get("/categories", (_req, res) => {
  res.json({ success: true, data: CAREER_CATEGORIES });
});

// Roadmaps sub-router (mounted at /api/career/roadmaps AND /api/roadmaps)

// GET / (list all roadmaps)
roadmapsRouter.get("/", async (req, res) => {
  try {
    const { department, category } = req.query;
    const roadmaps = await getRoadmapsFromDB({ department, category });
    res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    res.json({
      success: true,
      count: roadmaps.length,
      data: roadmaps,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CareerListRoadmapsError",
      status: 500,
      req,
      message: "Failed to fetch roadmaps. Please try again.",
    });
  }
});

// POST /generate - Generate a real-time skills roadmap using configured AI model API
roadmapsRouter.post(
  "/generate",
  requireAuth,
  requireAiAccess,
  async (req, res) => {
    try {
      const { topic, category, experienceLevel, focusArea } = req.body || {};
      const generated = await generateRealtimeRoadmap({
        topic,
        category,
        experienceLevel,
        focusArea,
      });

      res.json({
        success: true,
        data: generated,
      });
    } catch (error) {
      return sendGenericError(res, error, {
        context: "CareerGenerateRoadmapError",
        status: 400,
        req,
        message:
          error?.message && !String(error.message).includes("\n")
            ? error.message
            : "Failed to generate roadmap. Please check the topic and try again.",
      });
    }
  },
);

// POST /analyze-image - Analyze uploaded roadmap image with AI/OCR to generate roadmap structure
roadmapsRouter.post(
  "/analyze-image",
  requireAuth,
  requireAiAccess,
  imageUpload.single("file"),
  async (req, res) => {
    try {
      const {
        imageBase64,
        mimeType,
        imageUrl,
        fileName,
        hintTitle,
        hintCategory,
      } = req.body || {};
      const generated = await analyzeRoadmapImage({
        imageBase64,
        mimeType: req.file?.mimetype || mimeType,
        imageUrl,
        fileBuffer: req.file?.buffer,
        fileName: req.file?.originalname || fileName,
        hintTitle,
        hintCategory,
      });

      res.json({
        success: true,
        data: generated,
      });
    } catch (error) {
      return sendGenericError(res, error, {
        context: "CareerAnalyzeImageError",
        status: 400,
        req,
        message:
          error?.message && !String(error.message).includes("\n")
            ? error.message
            : "Failed to analyze the roadmap image. Please try another image.",
      });
    }
  },
);

// GET /:id - Get single roadmap by ID
roadmapsRouter.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const roadmaps = await getRoadmapsFromDB();
    const found = roadmaps.find((r) => String(r.id) === String(id));
    if (!found) {
      logPrivateError("CareerRoadmapNotFound", { id }, req);
      return res
        .status(404)
        .json({ success: false, error: "Roadmap not found." });
    }
    res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    res.json({ success: true, data: found });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CareerGetRoadmapError",
      status: 500,
      req,
      message: "Failed to load roadmap details.",
    });
  }
});

// POST / - Add new career roadmap
roadmapsRouter.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      title,
      category,
      summary,
      primarySkills,
      coreSkills,
      secondarySkills,
      toolsAndFrameworks,
      topRecruiters,
      recommendedCoursesInCollege,
      projectIdeas,
      roadmapSteps,
      analysisMode,
      file_url,
      file_name,
      file_type,
      file_size,
    } = req.body;
    if (!title) {
      logPrivateError(
        "CareerCreateRoadmapValidation",
        { reason: "Title required" },
        req,
      );
      return res
        .status(400)
        .json({ success: false, error: "Roadmap title is required." });
    }

    const created = await addRoadmapToDB({
      title,
      category,
      summary,
      primarySkills: primarySkills || coreSkills,
      secondarySkills,
      toolsAndFrameworks,
      topRecruiters,
      recommendedCoursesInCollege,
      projectIdeas,
      roadmapSteps,
      analysisMode,
      file_url,
      file_name,
      file_type,
      file_size,
    });

    res.status(201).json({
      success: true,
      message: "Roadmap created successfully",
      data: created,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CareerCreateRoadmapError",
      status: 500,
      req,
      message: "Failed to create roadmap. Please try again.",
    });
  }
});

// PUT /:id - Update career roadmap
roadmapsRouter.put("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await updateRoadmapInDB(id, req.body);
    res.json({
      success: true,
      message: "Roadmap updated successfully",
      data: updated,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CareerUpdateRoadmapError",
      status: 500,
      req,
      message: "Failed to update roadmap. Please try again.",
    });
  }
});

// DELETE /:id - Delete career roadmap
roadmapsRouter.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await deleteRoadmapFromDB(id);
    res.json({
      success: true,
      message: "Roadmap deleted successfully",
      id,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CareerDeleteRoadmapError",
      status: 500,
      req,
      message: "Failed to delete roadmap. Please try again.",
    });
  }
});

// GET /api/career/ai-status - Check which AI providers are configured on the server
router.get("/ai-status", (_req, res) => {
  res.json({
    success: true,
    data: getAiStatus(),
  });
});

// GET /api/career/ai-access - Check if AI features are enabled for the current user
router.get("/ai-access", requireAuth, async (req, res) => {
  try {
    const data = await getEffectiveAiAccess(req.user?.id);
    res.json({
      success: true,
      data,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CareerAiAccessError",
      status: 500,
      req,
      message: "Could not check AI access status right now.",
    });
  }
});

// GET /api/career/mock-interview/usage - Check remaining yearly mock interview quota
router.get("/mock-interview/usage", requireAuth, async (req, res) => {
  try {
    const data = await getMockInterviewUsage(req);
    res.json({
      success: true,
      data,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CareerMockInterviewUsageError",
      status: 500,
      req,
      message: "Could not load mock interview usage right now.",
    });
  }
});

// POST /api/career/mock-interview/suggest-roles - Suggest target roles based on resume
router.post(
  "/mock-interview/suggest-roles",
  requireAuth,
  requireAiAccess,
  limitMockInterviewAiCall,
  async (req, res) => {
    try {
      const data = await suggestTargetRolesFromResume(req.body || {});
      res.json({ success: true, data });
    } catch (error) {
      return sendGenericError(res, error, {
        context: "CareerSuggestRolesError",
        status: 400,
        req,
        message:
          error?.message && !String(error.message).includes("\n")
            ? error.message
            : "Could not suggest roles from your resume. Please try again.",
      });
    }
  },
);

// POST /api/career/mock-interview/start - Analyze resume & generate tailored interview questions
router.post(
  "/mock-interview/start",
  requireAuth,
  requireAiAccess,
  limitMockInterviewStart,
  async (req, res) => {
    try {
      const data = await startMockInterview(req.body || {});
      res.json({ success: true, data });
    } catch (error) {
      return sendGenericError(res, error, {
        context: "CareerMockInterviewStartError",
        status: 400,
        req,
        message:
          error?.message && !String(error.message).includes("\n")
            ? error.message
            : "Could not start the mock interview session. Please try again.",
      });
    }
  },
);

// POST /api/career/mock-interview/evaluate - Evaluate a candidate's answer
router.post(
  "/mock-interview/evaluate",
  requireAuth,
  requireAiAccess,
  limitMockInterviewAiCall,
  async (req, res) => {
    try {
      const data = await evaluateMockAnswer(req.body || {});
      res.json({ success: true, data });
    } catch (error) {
      return sendGenericError(res, error, {
        context: "CareerMockInterviewEvaluateError",
        status: 400,
        req,
        message:
          error?.message && !String(error.message).includes("\n")
            ? error.message
            : "Could not evaluate your answer. Please try again.",
      });
    }
  },
);

// POST /api/career/mock-interview/chat - Conversational AI interviewer turn
router.post(
  "/mock-interview/chat",
  requireAuth,
  requireAiAccess,
  limitMockInterviewAiCall,
  async (req, res) => {
    try {
      const data = await conductInterviewChatTurn(req.body || {});
      res.json({ success: true, data });
    } catch (error) {
      return sendGenericError(res, error, {
        context: "CareerMockInterviewChatError",
        status: 400,
        req,
        message:
          error?.message && !String(error.message).includes("\n")
            ? error.message
            : "Could not get a response from the AI interviewer. Please try again.",
      });
    }
  },
);

// POST /api/career/mock-interview/summary - Generate overall interview report
router.post(
  "/mock-interview/summary",
  requireAuth,
  requireAiAccess,
  limitMockInterviewAiCall,
  async (req, res) => {
    try {
      const data = await generateInterviewSummary(req.body || {});
      res.json({ success: true, data });
    } catch (error) {
      return sendGenericError(res, error, {
        context: "CareerMockInterviewSummaryError",
        status: 400,
        req,
        message:
          error?.message && !String(error.message).includes("\n")
            ? error.message
            : "Could not generate the interview summary. Please try again.",
      });
    }
  },
);

const jobMatchesLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  keyGenerator: getTokenOrIpKey,
  max: 20,
});

// POST /api/career/job-matches - Match resume to tech job roles & skills
router.post(
  "/job-matches",
  requireAuth,
  requireAiAccess,
  jobMatchesLimiter,
  async (req, res) => {
    try {
      const data = await matchJobsFromResume(req.body || {});
      res.json({ success: true, data });
    } catch (error) {
      return sendGenericError(res, error, {
        context: "CareerJobMatchesError",
        status: 400,
        req,
        message:
          error?.message && !String(error.message).includes("\n")
            ? error.message
            : "Could not match jobs to your resume. Please try again.",
      });
    }
  },
);

// GET /api/career/live-jobs - Fetch & rank live remote tech jobs from Remotive
router.get("/live-jobs", async (req, res) => {
  try {
    const { skills, role, limit } = req.query;
    const data = await fetchLiveTechJobs({ skills, role, limit });
    res.json({ success: true, data });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CareerLiveJobsError",
      status: 502,
      req,
      message:
        "Could not fetch live job openings right now. Please try again shortly.",
    });
  }
});

const resumeAnalyzeLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  keyGenerator: getTokenOrIpKey,
  max: 25,
});

// GET /api/career/resume/usage - Check remaining weekly resume analysis quota & last report
router.get("/resume/usage", requireAuth, async (req, res) => {
  try {
    const data = await getResumeAnalyzerUsage(req);
    res.json({
      success: true,
      data,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CareerResumeUsageError",
      status: 500,
      req,
      message: "Could not load resume analyzer usage right now.",
    });
  }
});

// POST /api/career/resume/analyze - Analyze resume using Gemini AI (weekly limit enforced)
router.post(
  "/resume/analyze",
  requireAuth,
  requireAiAccess,
  checkResumeAnalyzerLimit,
  resumeAnalyzeLimiter,
  async (req, res) => {
    try {
      const { resume, fileName } = req.body || {};
      const data = await analyzeResumeWithGemini({ resume });
      const usage = await recordResumeAnalyzerSuccess(req, {
        fileName,
        analysis: data,
      });
      res.json({ success: true, data, usage });
    } catch (error) {
      return sendGenericError(res, error, {
        context: "CareerResumeAnalyzeError",
        status: error?.message?.includes("not configured") ? 503 : 400,
        req,
        message:
          error?.message && !String(error.message).includes("\n")
            ? error.message
            : "Failed to analyze resume with Gemini AI. Please try again.",
      });
    }
  },
);

// Mount roadmaps sub-router under /api/career/roadmaps
router.use("/roadmaps", roadmapsRouter);

export { roadmapsRouter };
export default router;
