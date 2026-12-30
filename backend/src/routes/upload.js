import crypto from "node:crypto";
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
  logPrivateError,
  sendGenericError,
} from "../utils/errorHandler.js";

const router = Router();

const BUCKET_ALLOWED_EXTENSIONS = {
  notes: new Set(["pdf", "doc", "docx", "ppt", "pptx", "xls", "xlsx", "txt", "png", "jpg", "jpeg", "webp"]),
  "exam-papers": new Set(["pdf", "doc", "docx", "png", "jpg", "jpeg", "webp"]),
  avatars: new Set(["png", "jpg", "jpeg", "webp"]),
};

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/octet-stream",
]);

function getSafeExtension(originalName, bucket) {
  const allowedExts = BUCKET_ALLOWED_EXTENSIONS[bucket];
  if (!allowedExts) return null;
  const parts = String(originalName || "").trim().split(".");
  if (parts.length < 2) return null;
  const ext = parts.pop().toLowerCase().replace(/[^a-z0-9]/g, "");
  return allowedExts.has(ext) ? ext : null;
}

function hasValidMagicBytes(buffer, ext) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return false;
  if (ext === "pdf") {
    return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  }
  if (ext === "png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (ext === "jpg" || ext === "jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (ext === "webp") {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  if (["docx", "pptx", "xlsx"].includes(ext)) {
    return buffer[0] === 0x50 && buffer[1] === 0x4b;
  }
  if (["doc", "ppt", "xls"].includes(ext)) {
    return (
      buffer[0] === 0xd0 &&
      buffer[1] === 0xcf &&
      buffer[2] === 0x11 &&
      buffer[3] === 0xe0
    );
  }
  return true;
}

const EXT_TO_CONTENT_TYPE = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  txt: "text/plain",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

function resolveUploadContentType(mimeType, ext) {
  if (mimeType && mimeType !== "application/octet-stream") return mimeType;
  return EXT_TO_CONTENT_TYPE[ext] || "application/octet-stream";
}

function buildSafeObjectKey(userId, ext) {
  return `${userId}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
}

// Allow up to 50MB for admin uploads (matches Supabase bucket file_size_limit).
// Note: Clients uploading large files (>10MB) should prefer POST /api/upload/signed-url
// to avoid buffering the file in Worker/Node RAM.
const MAX_UPLOAD_SIZE_BYTES = 50 * 1024 * 1024; // 50MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_SIZE_BYTES,
  },
});

// POST /api/upload/signed-url - Issue a direct-to-Supabase signed upload URL (avoids buffering files in Node RAM)
router.post("/signed-url", requireAuth, async (req, res) => {
  try {
    const bucket = req.body?.bucket || "notes";
    const originalName = req.body?.fileName || "document.pdf";
    const ext = getSafeExtension(originalName, bucket);
    if (!ext) {
      logPrivateError(
        "UploadSignedUrlInvalidFileType",
        { bucket, fileName: originalName },
        req,
      );
      return res
        .status(400)
        .json({ success: false, error: `This file type is not supported for ${bucket} uploads.` });
    }
    const objectKey = buildSafeObjectKey(req.user.id, ext);

    const isDbAdmin = Boolean(req.user?.isDbAdmin && req.user?.role === "admin");
    const authToken = isDbAdmin ? null : req.headers.authorization;
    if (bucket !== "avatars" && !isDbAdmin) {
      const isAdmin = await isUserAdmin(req.user.id, authToken, req.user.email);
      if (!isAdmin) {
        logPrivateError(
          "UploadSignedUrlForbidden",
          { bucket, userId: req.user?.id },
          req,
        );
        return res
          .status(403)
          .json({ success: false, error: "Only administrators can upload files to this section." });
      }
    }
    const result = await createSignedUploadUrl({
      bucket,
      key: objectKey,
      authToken,
      useAdminClient: isDbAdmin,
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
    return sendGenericError(res, error, {
      context: "UploadSignedUrlError",
      status: 500,
      req,
      message: "Could not prepare the file upload. Please try again.",
    });
  }
});

// POST /api/upload - Upload file to Supabase storage
router.post("/", requireAuth, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      logPrivateError("UploadMissingFile", { reason: "No file provided" }, req);
      return res
        .status(400)
        .json({ success: false, error: "Please select a file to upload." });
    }

    const bucket = req.body.bucket || "notes";
    const originalName = req.file.originalname || "document.pdf";
    const ext = getSafeExtension(originalName, bucket);
    const mimeType = String(req.file.mimetype || "").toLowerCase();
    if (!ext || (mimeType && !ALLOWED_MIME_TYPES.has(mimeType))) {
      logPrivateError(
        "UploadInvalidFileType",
        { bucket, fileName: originalName, mimeType },
        req,
      );
      return res
        .status(400)
        .json({ success: false, error: `This file format is not supported for ${bucket} uploads.` });
    }
    if (!hasValidMagicBytes(req.file.buffer, ext)) {
      logPrivateError(
        "UploadInvalidFileSignature",
        { bucket, fileName: originalName, ext, mimeType },
        req,
      );
      return res
        .status(400)
        .json({ success: false, error: "The selected file appears to be corrupted or does not match its extension." });
    }
    const fileName = buildSafeObjectKey(req.user.id, ext);

    const isDbAdmin = Boolean(req.user?.isDbAdmin && req.user?.role === "admin");
    const authToken = isDbAdmin ? null : req.headers.authorization;
    if (bucket !== "avatars" && !isDbAdmin) {
      const isAdmin = await isUserAdmin(req.user.id, authToken, req.user.email);
      if (!isAdmin) {
        logPrivateError(
          "UploadFileForbidden",
          { bucket, userId: req.user?.id },
          req,
        );
        return res
          .status(403)
          .json({ success: false, error: "Only administrators can upload files to this section." });
      }
    }
    const uploaded = await uploadToSupabaseStorage({
      bucket,
      key: fileName,
      body: req.file.buffer,
      contentType: resolveUploadContentType(mimeType, ext),
      authToken,
      useAdminClient: isDbAdmin,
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
    return sendGenericError(res, error, {
      context: "UploadFileError",
      status: 500,
      req,
      message: "Failed to upload the file. Please check your connection and try again.",
    });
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
        .json({ success: false, error: "File path is required to delete a file." });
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
        .json({ success: false, error: "Invalid file path." });
    }

    const isDbAdmin = Boolean(req.user?.isDbAdmin && req.user?.role === "admin");
    const authToken = isDbAdmin ? null : req.headers.authorization;
    const isOwner = normalizedPath.startsWith(`${req.user.id}/`);
    if (!isOwner && !isDbAdmin) {
      const isAdmin = await isUserAdmin(req.user.id, authToken, req.user.email);
      if (!isAdmin) {
        logPrivateError(
          "UploadDeleteForbidden",
          { path: normalizedPath, userId: req.user?.id },
          req,
        );
        return res
          .status(403)
          .json({ success: false, error: "You do not have permission to delete this file." });
      }
    }

    await deleteFromSupabaseStorage({
      bucket,
      key: normalizedPath,
      authToken,
      useAdminClient: isDbAdmin,
    });

    res.json({ success: true, message: "File deleted from storage" });
  } catch (error) {
    return sendGenericError(res, error, {
      context: "UploadDeleteError",
      status: 500,
      req,
      message: "Failed to delete the file from storage. Please try again.",
    });
  }
});

export default router;
