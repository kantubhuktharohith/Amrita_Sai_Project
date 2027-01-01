import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import { requireAiAccess } from "../middleware/aiAccessMiddleware.js";
import { getCoursesFromDB, addCourseToDB, deleteCourseFromDB } from "../services/dbStore.js";
import { generateCourseModulesFromVideo } from "../services/courseModuleGenerator.js";
import {
  logPrivateError,
  sendGenericError,
} from "../utils/errorHandler.js";

const router = Router();

// POST /api/courses/generate-modules - AI-generate course modules from a YouTube link/title
router.post("/generate-modules", requireAuth, requireAiAccess, async (req, res) => {
  try {
    const { youtube_url, title, description, level } = req.body || {};
    const generated = await generateCourseModulesFromVideo({
      youtubeUrl: youtube_url,
      title,
      description,
      level,
    });
    res.json({
      success: true,
      data: generated,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CoursesGenerateModulesError",
      status: 400,
      req,
      message: error?.message && !String(error.message).includes("\n")
        ? error.message
        : "Could not generate course modules. Please check the URL or title and try again.",
    });
  }
});

// GET /api/courses - List courses with optional department and search filters
router.get("/", async (req, res) => {
  try {
    const { department, search } = req.query;
    const courses = await getCoursesFromDB({ department, search });
    res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    res.json({
      success: true,
      count: courses.length,
      data: courses,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CoursesListError",
      status: 500,
      req,
      message: "Failed to load courses. Please try again.",
    });
  }
});

// POST /api/courses - Add new course (Admins / Authenticated)
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { title, dept, department, level, topics, description, youtube_url } = req.body;
    if (!title) {
      logPrivateError("CoursesCreateValidation", { reason: "Course title is required" }, req);
      return res
        .status(400)
        .json({ success: false, error: "Course title is required." });
    }

    const created = await addCourseToDB({
      title,
      dept: dept || department,
      level,
      topics,
      description,
      youtube_url,
    });

    res.status(201).json({
      success: true,
      message: "Course created successfully",
      data: created,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CoursesCreateError",
      status: 500,
      req,
      message: "Failed to create course. Please try again.",
    });
  }
});

// DELETE /api/courses/:id - Delete course
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await deleteCourseFromDB(id);
    res.json({
      success: true,
      message: "Course deleted successfully",
      id,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "CoursesDeleteError",
      status: 500,
      req,
      message: "Failed to delete course. Please try again.",
    });
  }
});

export default router;
