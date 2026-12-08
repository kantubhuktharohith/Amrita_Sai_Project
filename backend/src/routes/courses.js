import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import { getCoursesFromDB, addCourseToDB, deleteCourseFromDB } from "../services/dbStore.js";
import { generateCourseModulesFromVideo } from "../services/courseModuleGenerator.js";
import { getOrSetCache, deleteCacheByPrefix } from "../services/redisCache.js";

const router = Router();

// POST /api/courses/generate-modules - AI-generate course modules from a YouTube link/title
router.post("/generate-modules", requireAuth, async (req, res) => {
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
    console.error("Error generating course modules:", error);
    res.status(400).json({
      success: false,
      error: error.message || "Failed to generate course modules",
    });
  }
});

// GET /api/courses - List courses with optional department and search filters
router.get("/", async (req, res) => {
  try {
    const { department, search } = req.query;
    const cacheKey = `courses:list:${JSON.stringify({
      department: department || "",
      search: search || "",
    })}`;
    const { data: courses } = await getOrSetCache(cacheKey, 120, () =>
      getCoursesFromDB({ department, search }),
    );
    res.json({
      success: true,
      count: courses.length,
      data: courses,
    });
  } catch (error) {
    console.error("Error fetching courses:", error);
    res.status(500).json({ success: false, error: "Failed to fetch courses" });
  }
});

// POST /api/courses - Add new course (Admins / Authenticated)
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { title, dept, department, level, topics, description, youtube_url } = req.body;
    if (!title) {
      return res
        .status(400)
        .json({ success: false, error: "Course title is required" });
    }

    const created = await addCourseToDB({
      title,
      dept: dept || department,
      level,
      topics,
      description,
      youtube_url,
    });

    await deleteCacheByPrefix("courses:");

    res.status(201).json({
      success: true,
      message: "Course created successfully",
      data: created,
    });
  } catch (error) {
    console.error("Error adding course:", error);
    res.status(500).json({ success: false, error: "Failed to create course" });
  }
});

// DELETE /api/courses/:id - Delete course
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await deleteCourseFromDB(id);
    await deleteCacheByPrefix("courses:");
    res.json({
      success: true,
      message: "Course deleted successfully",
      id,
    });
  } catch (error) {
    console.error("Error deleting course:", error);
    res.status(500).json({ success: false, error: "Failed to delete course" });
  }
});

export default router;
