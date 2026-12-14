import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  getStudentPerksFromDB,
  addStudentPerkToDB,
  deleteStudentPerkFromDB,
} from "../services/dbStore.js";
import { getOrSetCache, deleteCacheByPrefix } from "../services/redisCache.js";

const router = Router();

// GET /api/student-perks - List all student email perks & free AI tools
router.get("/", async (_req, res) => {
  try {
    const { data: items } = await getOrSetCache("student_perks:list", 120, () =>
      getStudentPerksFromDB(),
    );
    res.json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (error) {
    console.error("Error fetching student perks:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch student perks" });
  }
});

// POST /api/student-perks - Add a new student email perk (Admin only)
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, provider, category, badge, benefit, howToClaim, how_to_claim, url } =
      req.body;
    if (!name?.trim() || !url?.trim()) {
      return res
        .status(400)
        .json({ success: false, error: "Tool name and URL are required" });
    }

    const created = await addStudentPerkToDB({
      name,
      provider,
      category,
      badge,
      benefit,
      how_to_claim: how_to_claim || howToClaim,
      url,
    });

    await deleteCacheByPrefix("student_perks:");

    res.status(201).json({
      success: true,
      message: "Student perk added successfully",
      data: created,
    });
  } catch (error) {
    console.error("Error adding student perk:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to add student perk" });
  }
});

// DELETE /api/student-perks/:id - Delete a student perk (Admin only)
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await deleteStudentPerkFromDB(id);
    await deleteCacheByPrefix("student_perks:");
    res.json({
      success: true,
      message: "Student perk deleted successfully",
      id,
    });
  } catch (error) {
    console.error("Error deleting student perk:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to delete student perk" });
  }
});

export default router;
