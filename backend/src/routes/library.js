import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  getLibraryItemsFromDB,
  addLibraryItemToDB,
  deleteLibraryItemFromDB,
} from "../services/dbStore.js";
import {
  GENERIC_ERROR_MESSAGE,
  logPrivateError,
  sendGenericError,
} from "../utils/errorHandler.js";

const router = Router();

// GET /api/library/portal-credentials - Authenticated institutional portal credentials
router.get("/portal-credentials", requireAuth, (_req, res) => {
  try {
    const raw = process.env.LIBRARY_PORTAL_CREDENTIALS_JSON;
    if (!raw) {
      return res.json({ success: true, data: {} });
    }
    const parsed = JSON.parse(raw);
    return res.json({
      success: true,
      data: parsed && typeof parsed === "object" ? parsed : {},
    });
  } catch (error) {
    console.error("Error parsing LIBRARY_PORTAL_CREDENTIALS_JSON:", error.message);
    return res.json({ success: true, data: {} });
  }
});

// GET /api/library/books - Search live books via Google Books API (with Open Library fallback)
router.get("/books", async (req, res) => {
  try {
    const query = String(req.query.q || "computer science").trim() || "computer science";
    const googleApiKey = process.env.GOOGLE_BOOKS_API_KEY;

    let result = null;
    if (googleApiKey) {
      const gbRes = await fetch(
        `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=18&printType=books&key=${encodeURIComponent(googleApiKey)}`,
      );
      if (gbRes.ok) {
        const gbData = await gbRes.json();
        if (gbData && Array.isArray(gbData.items) && gbData.items.length > 0) {
          const books = gbData.items.map((item) => {
            const info = item.volumeInfo || {};
            const rawThumb =
              info.imageLinks?.thumbnail ||
              info.imageLinks?.smallThumbnail ||
              "";
            return {
              key: `gb-${item.id}`,
              title: info.title || "Untitled",
              author: info.authors
                ? info.authors.slice(0, 3).join(", ")
                : "Various Authors",
              firstYear: info.publishedDate
                ? info.publishedDate.slice(0, 4)
                : "N/A",
              metaLabel: info.pageCount
                ? `${info.pageCount} pages`
                : info.publisher || "Google Books",
              coverUrl: rawThumb.replace(/^http:\/\//i, "https://"),
              subjects: info.categories ? info.categories.slice(0, 3) : [],
              readUrl:
                info.previewLink ||
                info.infoLink ||
                `https://books.google.com/books?id=${item.id}`,
            };
          });
          result = { source: "google_books", books };
        }
      }
    }

    if (!result) {
      const olRes = await fetch(
        `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=18&mode=everything`,
      );
      if (!olRes.ok) {
        throw new Error("Failed to fetch from Open Library");
      }
      const olData = await olRes.json();
      const books = Array.isArray(olData?.docs)
        ? olData.docs.map((doc) => ({
            key: doc.key,
            title: doc.title,
            author: doc.author_name
              ? doc.author_name.slice(0, 3).join(", ")
              : "Various Authors",
            firstYear: doc.first_publish_year || "N/A",
            metaLabel: `${doc.edition_count || 1} editions`,
            coverUrl: doc.cover_i
              ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
              : "",
            subjects: doc.subject ? doc.subject.slice(0, 3) : [],
            readUrl: `https://openlibrary.org${doc.key}`,
          }))
        : [];
      result = { source: "open_library", books };
    }

    res.json({
      success: true,
      source: result.source,
      count: result.books.length,
      data: result.books,
    });
  } catch (error) {
    console.error("Error searching library books:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to fetch library books" });
  }
});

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
    return sendGenericError(res, error, { context: "LibraryListError", status: 500, req });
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
      logPrivateError("LibraryCreateValidation", { hasTitle: Boolean(title), hasUrl: Boolean(url) }, req);
      return res
        .status(400)
        .json({ success: false, error: GENERIC_ERROR_MESSAGE });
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
    return sendGenericError(res, error, { context: "LibraryCreateError", status: 500, req });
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
    return sendGenericError(res, error, { context: "LibraryDeleteError", status: 500, req });
  }
});

export default router;
