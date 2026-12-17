import { Router } from "express";
import multer from "multer";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  getMockInterviewUsage,
  limitMockInterviewStart,
  limitMockInterviewAiCall,
} from "../middleware/mockInterviewLimit.js";
import { getRoadmapsFromDB, addRoadmapToDB, updateRoadmapInDB, deleteRoadmapFromDB } from "../services/dbStore.js";
import { analyzeRoadmapImage, generateRealtimeRoadmap, getAiStatus, VALID_CATEGORIES } from "../services/roadmapAnalyzer.js";
import { startMockInterview, evaluateMockAnswer, generateInterviewSummary, suggestTargetRolesFromResume,conductInterviewChatTurn } from "../services/mockInterviewService.js";
import { matchJobsFromResume, fetchLiveTechJobs } from "../services/jobMatcherService.js";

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

// =========================================================================
// ROADMAPS SUB-ROUTER (mounted at /api/career/roadmaps AND /api/roadmaps)
// =========================================================================

// GET / (list all roadmaps)
roadmapsRouter.get("/", async (req, res) => {
  try {
    const { department, category } = req.query;
    const roadmaps = await getRoadmapsFromDB({ department, category });
    res.json({
      success: true,
      count: roadmaps.length,
      data: roadmaps,
    });
  } catch (error) {
    console.error("Error fetching career roadmaps:", error);
    res.status(500).json({ success: false, error: "Failed to fetch roadmaps" });
  }
});

// POST /generate - Generate a real-time skills roadmap using configured AI model API
roadmapsRouter.post("/generate", requireAuth, async (req, res) => {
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
    console.error("Error generating AI roadmap:", error);
    res.status(400).json({
      success: false,
      error: error.message || "Failed to generate roadmap",
    });
  }
});

// POST /analyze-image - Analyze uploaded roadmap image with AI/OCR to generate roadmap structure
roadmapsRouter.post(
  "/analyze-image",
  requireAuth,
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
      console.error("Error analyzing roadmap image:", error);
      res.status(400).json({
        success: false,
        error: error.message || "Failed to analyze roadmap image",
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
      return res
        .status(404)
        .json({ success: false, error: "Roadmap not found" });
    }
    res.json({ success: true, data: found });
  } catch (error) {
    console.error("Error fetching roadmap by ID:", error);
    res.status(500).json({ success: false, error: "Failed to fetch roadmap" });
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
      return res
        .status(400)
        .json({ success: false, error: "Roadmap title is required" });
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
    console.error("Error adding career roadmap:", error);
    res.status(500).json({ success: false, error: "Failed to create roadmap" });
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
    console.error("Error updating career roadmap:", error);
    res.status(500).json({ success: false, error: "Failed to update roadmap" });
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
    console.error("Error deleting career roadmap:", error);
    res.status(500).json({ success: false, error: "Failed to delete roadmap" });
  }
});

// GET /api/career/ai-status - Check which AI providers are configured on the server
router.get("/ai-status", (_req, res) => {
  res.json({
    success: true,
    data: getAiStatus(),
  });
});

// GET /api/career/mock-interview/usage - Check remaining daily mock interview quota
router.get("/mock-interview/usage", requireAuth, (req, res) => {
  res.json({
    success: true,
    data: getMockInterviewUsage(req),
  });
});

// POST /api/career/mock-interview/suggest-roles - Suggest target roles based on resume
router.post("/mock-interview/suggest-roles", requireAuth, limitMockInterviewAiCall, async (req, res) => {
  try {
    const data = await suggestTargetRolesFromResume(req.body || {});
    res.json({ success: true, data });
  } catch (error) {
    console.error("Error suggesting target roles from resume:", error);
    res.status(400).json({
      success: false,
      error: error.message || "Failed to detect target roles from resume",
    });
  }
});

// POST /api/career/mock-interview/start - Analyze resume & generate tailored interview questions
router.post("/mock-interview/start", requireAuth, limitMockInterviewStart, async (req, res) => {
  try {
    const data = await startMockInterview(req.body || {});
    res.json({ success: true, data });
  } catch (error) {
    console.error("Error starting mock interview:", error);
    res.status(400).json({
      success: false,
      error: error.message || "Failed to start mock interview",
    });
  }
});

// POST /api/career/mock-interview/evaluate - Evaluate a candidate's answer
router.post("/mock-interview/evaluate", requireAuth, limitMockInterviewAiCall, async (req, res) => {
  try {
    const data = await evaluateMockAnswer(req.body || {});
    res.json({ success: true, data });
  } catch (error) {
    console.error("Error evaluating mock interview answer:", error);
    res.status(400).json({
      success: false,
      error: error.message || "Failed to evaluate answer",
    });
  }
});

// POST /api/career/mock-interview/chat - Conversational AI interviewer turn
router.post("/mock-interview/chat", requireAuth, limitMockInterviewAiCall, async (req, res) => {
  try {
    const data = await conductInterviewChatTurn(req.body || {});
    res.json({ success: true, data });
  } catch (error) {
    console.error("Error in mock interview chat turn:", error);
    res.status(400).json({
      success: false,
      error: error.message || "Failed to process interview chat turn",
    });
  }
});

// POST /api/career/mock-interview/summary - Generate overall interview report
router.post("/mock-interview/summary", requireAuth, limitMockInterviewAiCall, async (req, res) => {
  try {
    const data = await generateInterviewSummary(req.body || {});
    res.json({ success: true, data });
  } catch (error) {
    console.error("Error generating mock interview summary:", error);
    res.status(400).json({
      success: false,
      error: error.message || "Failed to generate interview summary",
    });
  }
});

// POST /api/career/job-matches - Match resume to tech job roles & skills
router.post("/job-matches", async (req, res) => {
  try {
    const data = await matchJobsFromResume(req.body || {});
    res.json({ success: true, data });
  } catch (error) {
    console.error("Error matching jobs from resume:", error);
    res.status(400).json({
      success: false,
      error: error.message || "Failed to match jobs from resume",
    });
  }
});

// GET /api/career/live-jobs - Fetch & rank live remote tech jobs from Remotive
router.get("/live-jobs", async (req, res) => {
  try {
    const { skills, role, limit } = req.query;
    const data = await fetchLiveTechJobs({ skills, role, limit });
    res.json({ success: true, data });
  } catch (error) {
    console.error("Error fetching live tech jobs:", error);
    res.status(502).json({
      success: false,
      error: "Live job feed is temporarily unavailable. You can still apply via the job portals above.",
    });
  }
});

// Mount roadmaps sub-router under /api/career/roadmaps
router.use("/roadmaps", roadmapsRouter);

export { roadmapsRouter };
export default router;
