import { Router } from "express";
import multer from "multer";
import {
  uploadToSupabaseStorage,
  deleteFromSupabaseStorage,
  createSignedUploadUrl,
} from "../services/supabaseStorage.js";
import { requireAuth } from "../middleware/authMiddleware.js";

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
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/upload - Upload file to Supabase storage
router.post("/", requireAuth, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, error: "No file provided" });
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
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/upload - Delete file from Supabase storage
router.delete("/", requireAuth, async (req, res) => {
  try {
    const { bucket = "notes", path } = req.body;
    if (!path) {
      return res
        .status(400)
        .json({ success: false, error: "File path required" });
    }

    const authToken = req.headers.authorization;
    await deleteFromSupabaseStorage({ bucket, key: path, authToken });

    res.json({ success: true, message: "File deleted from storage" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
