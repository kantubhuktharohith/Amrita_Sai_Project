import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  getVisualRepresentationsFromDB,
  addVisualRepresentationToDB,
  deleteVisualRepresentationFromDB,
} from "../services/visualRepresentStore.js";
import {
  logPrivateError,
  sendGenericError,
} from "../utils/errorHandler.js";

const router = Router();

// GET /api/visual-represent - List all visual representations
router.get("/", async (req, res) => {
  try {
    const items = await getVisualRepresentationsFromDB();
    res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    res.json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "VisualRepresentListError",
      status: 500,
      req,
      message: "Failed to load visual representations. Please try again.",
    });
  }
});

// POST /api/visual-represent - Add a visual representation (Admin only)
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { title, url } = req.body || {};

    if (!title?.trim() || !url?.trim()) {
      logPrivateError("VisualRepresentCreateValidation", { hasTitle: Boolean(title?.trim()), hasUrl: Boolean(url?.trim()) }, req);
      return res.status(400).json({
        success: false,
        error: "Title and resource URL are required.",
      });
    }

    const created = await addVisualRepresentationToDB({
      title,
      url,
    });

    res.status(201).json({
      success: true,
      message: "Visual representation added successfully",
      data: created,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "VisualRepresentCreateError",
      status: 500,
      req,
      message: "Failed to add visual representation. Please try again.",
    });
  }
});

// DELETE /api/visual-represent/:id - Delete a visual representation (Admin only)
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await deleteVisualRepresentationFromDB(id);
    res.json({
      success: true,
      message: "Visual representation deleted successfully",
      id,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "VisualRepresentDeleteError",
      status: 500,
      req,
      message: "Failed to delete visual representation. Please try again.",
    });
  }
});

export default router;
