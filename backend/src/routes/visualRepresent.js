import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  getVisualRepresentationsFromDB,
  addVisualRepresentationToDB,
  deleteVisualRepresentationFromDB,
} from "../services/visualRepresentStore.js";

const router = Router();

// GET /api/visual-represent - List all visual representations
router.get("/", async (_req, res) => {
  try {
    const items = await getVisualRepresentationsFromDB();
    res.json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (error) {
    console.error("Error fetching visual representations:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch visual representations",
    });
  }
});

// POST /api/visual-represent - Add a visual representation (Admin only)
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { title, url } = req.body || {};

    if (!title?.trim() || !url?.trim()) {
      return res.status(400).json({
        success: false,
        error: "Title and Resource URL are required",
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
    console.error("Error adding visual representation:", error);
    res.status(500).json({
      success: false,
      error: "Failed to add visual representation",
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
    console.error("Error deleting visual representation:", error);
    res.status(500).json({
      success: false,
      error: "Failed to delete visual representation",
    });
  }
});

export default router;
