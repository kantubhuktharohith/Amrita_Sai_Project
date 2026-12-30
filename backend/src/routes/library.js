import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  getLibraryItemsFromDB,
  addLibraryItemToDB,
  deleteLibraryItemFromDB,
} from "../services/dbStore.js";
import { logPrivateError, sendGenericError } from "../utils/errorHandler.js";
import collegeBooksRouter from "./library/collegeBooks.js";
import bookRequestsRouter from "./library/bookRequests.js";

const router = Router();

router.use(collegeBooksRouter);
router.use(bookRequestsRouter);

router.get("/books", async (req, res) => {
  try {
    const query = String(req.query.q || "computer science").trim() || "computer science";
    const googleApiKey = process.env.GOOGLE_BOOKS_API_KEY;

    let result = { source: "none", books: [] };
    if (googleApiKey) {
      const gbRes = await fetch(
        `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=18&printType=books&key=${encodeURIComponent(googleApiKey)}`,
      );
      if (gbRes.ok) {
        const gbData = await gbRes.json();
        if (Array.isArray(gbData?.items) && gbData.items.length > 0) {
          const books = gbData.items.map((item) => {
            const info = item.volumeInfo || {};
            const rawThumb =
              info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || "";
            return {
              key: `gb-${item.id}`,
              title: info.title || "Untitled",
              author: info.authors ? info.authors.slice(0, 3).join(", ") : "Various Authors",
              firstYear: info.publishedDate ? info.publishedDate.slice(0, 4) : "N/A",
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

    res.json({
      success: true,
      source: result.source,
      count: result.books.length,
      data: result.books,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "GoogleBooksSearchError",
      status: 500,
      req,
      message: "Failed to fetch library books",
    });
  }
});

router.get("/", async (req, res) => {
  try {
    const { category, resourceType, department, search } = req.query;
    const items = await getLibraryItemsFromDB({
      category,
      resourceType,
      department,
      search,
    });
    res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    res.json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "LibraryListError",
      status: 500,
      req,
      message: "Failed to load library resources. Please try again.",
    });
  }
});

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
      logPrivateError(
        "LibraryCreateValidation",
        { hasTitle: Boolean(title), hasUrl: Boolean(url) },
        req,
      );
      return res.status(400).json({ success: false, error: "Title and URL are required." });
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
    return sendGenericError(res, error, {
      context: "LibraryCreateError",
      status: 500,
      req,
      message: "Failed to add library resource. Please try again.",
    });
  }
});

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
    return sendGenericError(res, error, {
      context: "LibraryDeleteError",
      status: 500,
      req,
      message: "Failed to delete library resource. Please try again.",
    });
  }
});

export default router;
