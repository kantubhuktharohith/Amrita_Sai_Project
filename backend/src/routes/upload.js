import { Router } from "express";
import multer from "multer";
import {
  uploadToSupabaseStorage,
  deleteFromSupabaseStorage,
  createSignedUploadUrl,
} from "../services/supabaseStorage.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { isUserAdmin } from "../utils/collegeEmail.js";
import {
  GENERIC_ERROR_MESSAGE,
  logPrivateError,
  sendGenericError,
} from "../utils/errorHandler.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max file size
  },
});

// POST /api/upload/signed-url - Issue a direct-to-Supabase signed upload URL (avoids buffering files in Node RAM)
router.post("/signed-url", requireAuth, async (req, res) => {
  try {
    const bucket = req.body?.bucket || "notes";
    const originalName = req.body?.fileName || "document.pdf";
    const ext = String(originalName).split(".").pop()?.toLowerCase() || "pdf";
    const objectKey = `${req.user.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;

    const authToken = req.headers.authorization;
    const result = await createSignedUploadUrl({
      bucket,
      key: objectKey,
      authToken,
    });

    res.json({
      success: true,
      signedUrl: result.signedUrl,
      token: result.token,
      path: result.path,
      bucket: result.bucket,
      url: result.publicUrl,
      fileName: originalName,
      fileType:
        ext === "pdf"
          ? "pdf"
          : ["png", "jpg", "jpeg", "webp"].includes(ext)
            ? "image"
            : "doc",
    });
  } catch (error) {
    return sendGenericError(res, error, { context: "UploadSignedUrlError", status: 500, req });
  }
});

// POST /api/upload - Upload file to Supabase storage
router.post("/", requireAuth, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      logPrivateError("UploadMissingFile", { reason: "No file provided" }, req);
      return res
        .status(400)
        .json({ success: false, error: GENERIC_ERROR_MESSAGE });
    }

    const bucket = req.body.bucket || "notes";
    const originalName = req.file.originalname || "document.pdf";
    const ext = originalName.split(".").pop()?.toLowerCase() || "pdf";
    const fileName = `${req.user.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;

    const authToken = req.headers.authorization;
    const uploaded = await uploadToSupabaseStorage({
      bucket,
      key: fileName,
      body: req.file.buffer,
      contentType: req.file.mimetype || "application/octet-stream",
      authToken,
    });

    res.json({
      success: true,
      url: uploaded.url,
      path: uploaded.path,
      bucket: uploaded.bucket,
      fileName: originalName,
      fileSize: req.file.size,
      fileType:
        ext === "pdf"
          ? "pdf"
          : ["png", "jpg", "jpeg", "webp"].includes(ext)
            ? "image"
            : "doc",
    });
  } catch (error) {
    return sendGenericError(res, error, { context: "UploadFileError", status: 500, req });
  }
});

// DELETE /api/upload - Delete file from Supabase storage (owner or admin only)
router.delete("/", requireAuth, async (req, res) => {
  try {
    const { bucket = "notes", path } = req.body;
    if (!path || typeof path !== "string") {
      logPrivateError("UploadDeleteMissingPath", { reason: "File path required" }, req);
      return res
        .status(400)
        .json({ success: false, error: GENERIC_ERROR_MESSAGE });
    }

    const normalizedPath = path.trim().replace(/^\/+/, "");
    if (
      !normalizedPath ||
      normalizedPath.includes("..") ||
      normalizedPath.includes("\\") ||
      normalizedPath.includes("\0")
    ) {
      logPrivateError("UploadDeleteInvalidPath", { path, userId: req.user?.id }, req);
      return res
        .status(400)
        .json({ success: false, error: GENERIC_ERROR_MESSAGE });
    }

    const authToken = req.headers.authorization;
    const isOwner = normalizedPath.startsWith(`${req.user.id}/`);
    if (!isOwner) {
      const isAdmin = await isUserAdmin(req.user.id, authToken, req.user.email);
      if (!isAdmin) {
        logPrivateError(
          "UploadDeleteForbidden",
          { path: normalizedPath, userId: req.user?.id },
          req,
        );
        return res
          .status(403)
          .json({ success: false, error: GENERIC_ERROR_MESSAGE });
      }
    }

    await deleteFromSupabaseStorage({ bucket, key: normalizedPath, authToken });

    res.json({ success: true, message: "File deleted from storage" });
  } catch (error) {
    return sendGenericError(res, error, { context: "UploadDeleteError", status: 500, req });
  }
});

export default router;
