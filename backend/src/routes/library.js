import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  getLibraryItemsFromDB,
  addLibraryItemToDB,
  deleteLibraryItemFromDB,
} from "../services/dbStore.js";

const router = Router();

// GET /api/library - List all library items, portals, and books
router.get("/", async (req, res) => {
  try {
    const { category, resourceType, department, search } = req.query;
    const items = await getLibraryItemsFromDB({
      category,
      resourceType,
      department,
      search,
    });
    res.json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (error) {
    console.error("Error fetching library items:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch library items" });
  }
});

// POST /api/library - Add new book or digital repository
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      title,
      author,
      category,
      department,
      resourceType,
      resource_type,
      url,
      coverUrl,
      cover_url,
      badge,
      description,
    } = req.body;
    if (!title || !url) {
      return res
        .status(400)
        .json({ success: false, error: "Title and URL are required" });
    }

    const created = await addLibraryItemToDB({
      title,
      author,
      category,
      department,
      resourceType: resourceType || resource_type || "book",
      url,
      coverUrl: coverUrl || cover_url,
      badge,
      description,
    });

    res.status(201).json({
      success: true,
      message: "Library resource added successfully",
      data: created,
    });
  } catch (error) {
    console.error("Error adding library item:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to add library item" });
  }
});

// DELETE /api/library/:id - Delete library item
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await deleteLibraryItemFromDB(id);
    res.json({
      success: true,
      message: "Library item deleted successfully",
      id,
    });
  } catch (error) {
    console.error("Error deleting library item:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to delete library item" });
  }
});

export default router;
