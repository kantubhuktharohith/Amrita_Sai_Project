import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  getStudentPerksFromDB,
  addStudentPerkToDB,
  deleteStudentPerkFromDB,
} from "../services/dbStore.js";
import {
  logPrivateError,
  sendGenericError,
} from "../utils/errorHandler.js";

const router = Router();

// GET /api/student-perks - List all student email perks & free AI tools
router.get("/", async (req, res) => {
  try {
    const items = await getStudentPerksFromDB();
    res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    res.json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "StudentPerksListError",
      status: 500,
      req,
      message: "Failed to load student perks. Please try again.",
    });
  }
});

// POST /api/student-perks - Add a new student email perk (Admin only)
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, provider, category, badge, benefit, howToClaim, how_to_claim, url } =
      req.body;
    if (!name?.trim() || !url?.trim()) {
      logPrivateError("StudentPerksCreateValidation", { hasName: Boolean(name?.trim()), hasUrl: Boolean(url?.trim()) }, req);
      return res
        .status(400)
        .json({ success: false, error: "Tool name and official URL are required." });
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

    res.status(201).json({
      success: true,
      message: "Student perk added successfully",
      data: created,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "StudentPerksCreateError",
      status: 500,
      req,
      message: "Failed to add student perk. Please try again.",
    });
  }
});

// DELETE /api/student-perks/:id - Delete a student perk (Admin only)
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await deleteStudentPerkFromDB(id);
    res.json({
      success: true,
      message: "Student perk deleted successfully",
      id,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "StudentPerksDeleteError",
      status: 500,
      req,
      message: "Failed to delete student perk. Please try again.",
    });
  }
});

export default router;
