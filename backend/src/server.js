/**
 * CampusOrbit (Amrita Sai Study Hub) — Express API Server
 *
 * Request pipeline order matters here:
 * 1. Security headers & CORS
 * 2. Compression & body parsing (must run before auth rate limiters read req.body.email)
 * 3. Rate limiters (global /api limit + stricter /api/auth limits)
 * 4. Optional HTTP caching headers for public read-only endpoints
 * 5. Feature routers mounted under /api/*
 * 6. 404 fallback & centralized safe error handler
 */

import express from "express";
import cors from "cors";
import compression from "compression";
import dotenv from "dotenv";
import {
  securityHeaders,
  createRateLimiter,
  getTokenOrIpKey,
} from "./middleware/securityMiddleware.js";
import { logPrivateError, sendGenericError } from "./utils/errorHandler.js";
import healthRouter from "./routes/health.js";
import statsRouter from "./routes/stats.js";
import authRouter from "./routes/auth.js";
import uploadRouter from "./routes/upload.js";
import notesRouter from "./routes/notes.js";
import examPapersRouter from "./routes/examPapers.js";
import questionBanksRouter from "./routes/questionBanks.js";
import adminRouter from "./routes/admin.js";
import careerRouter from "./routes/career.js";
import profilesRouter from "./routes/profiles.js";
import newsRouter from "./routes/news.js";
import coursesRouter from "./routes/courses.js";
import libraryRouter from "./routes/library.js";
import studentPerksRouter from "./routes/studentPerks.js";
import visualRepresentRouter from "./routes/visualRepresent.js";
import vivaRouter from "./routes/viva.js";
import campusUpdatesRouter from "./routes/campusUpdates.js";

const isCloudflareWorker =
  typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

if (!isCloudflareWorker) {
  dotenv.config();
}

// App Configuration & CORS
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === "production";

function getAllowedOrigins() {
  const clientUrl = (process.env.CLIENT_URL || "http://localhost:8080")
    .trim()
    .replace(/\/$/, "");
  const prod = process.env.NODE_ENV === "production";
  return prod
    ? [clientUrl].filter(Boolean)
    : [
        clientUrl,
        "http://localhost:8080",
        "http://127.0.0.1:8080",
        "http://localhost:8081",
        "http://127.0.0.1:8081",
        "http://localhost:5173",
      ];
}

app.use(securityHeaders);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.trim().replace(/\/$/, "");
      if (getAllowedOrigins().includes(normalized)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Refresh-Token"],
    credentials: true,
  }),
);

// Parse request bodies before auth rate limiters inspect req.body.email
// Keep global JSON limit tight (1mb) to protect server memory under concurrency.
// Skip Express compression() on Cloudflare Workers — Cloudflare's edge handles
// gzip/brotli automatically and running Node compression() corrupts >1KB JSON bodies.
if (!isCloudflareWorker) {
  app.use(compression());
}
app.use("/api/career/roadmaps/analyze-image", express.json({ limit: "10mb" }));
app.use("/api/career/resume/analyze", express.json({ limit: "4mb" }));
app.use("/api/career/mock-interview", express.json({ limit: "4mb" }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Rate Limiting (15-minute sliding windows)
const getClientIp = (req) => req.ip || req.socket?.remoteAddress || "unknown";
const getAuthEmailOrIpKey = (prefix) => (req) => {
  const ip = getClientIp(req);
  const email =
    typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
  return email ? `${prefix}:${ip}:${email}` : `${prefix}:ip:${ip}`;
};

// Authenticated users get a higher quota (600) than anonymous IPs (300)
const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  keyGenerator: getTokenOrIpKey,
  max: (_req, key) => (key.startsWith("token:") ? 600 : 300),
});
const signupLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  keyGenerator: getAuthEmailOrIpKey("signup"),
  max: 5,
});
const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  keyGenerator: getAuthEmailOrIpKey("login"),
  max: 10,
});
const sessionLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  keyGenerator: getTokenOrIpKey,
  max: (_req, key) => (key.startsWith("token:") ? 300 : 120),
});
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  keyGenerator: getAuthEmailOrIpKey("auth"),
  max: 30,
});

app.use("/api", apiLimiter);
app.use("/api/auth/signup", signupLimiter);
app.use("/api/auth/login", loginLimiter);
app.use("/api/auth/session", sessionLimiter);
app.use("/api/auth", (req, res, next) => {
  if (req.path === "/session" || req.path === "/login" || req.path === "/signup") {
    return next();
  }
  return authLimiter(req, res, next);
});

// Public Cache Headers & Private No-Store Headers
const PUBLIC_CACHE_PREFIXES = ["/api/career/categories", "/api/news"];
const PRIVATE_NO_STORE_PREFIXES = [
  "/api/auth",
  "/api/profiles",
  "/api/admin",
  "/api/library/requests",
  "/api/library/admin",
  "/api/career/mock-interview",
  "/api/career/resume",
];
app.use((req, res, next) => {
  if (PRIVATE_NO_STORE_PREFIXES.some((prefix) => req.path.startsWith(prefix))) {
    res.set("Cache-Control", "private, no-store");
  } else if (
    req.method === "GET" &&
    PUBLIC_CACHE_PREFIXES.some((prefix) => req.path.startsWith(prefix))
  ) {
    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
  }
  next();
});

if (!isProduction) {
  app.use((req, _res, next) => {
    console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.originalUrl}`);
    next();
  });
}

// API Route Registration
app.use("/api/health", healthRouter);
app.use("/api/stats", statsRouter);
app.use("/api/auth", authRouter);
app.use("/api/upload", uploadRouter);
app.use("/api/notes", notesRouter);
app.use("/api/exam-papers", examPapersRouter);
app.use("/api/question-banks", questionBanksRouter);
app.use("/api/admin", adminRouter);
app.use("/api/career", careerRouter);
// Legacy alias: /api/roadmaps is kept for older clients and points to careerRouter
app.use("/api/roadmaps", careerRouter);
app.use("/api/courses", coursesRouter);
app.use("/api/library", libraryRouter);
app.use("/api/student-perks", studentPerksRouter);
app.use("/api/visual-represent", visualRepresentRouter);
app.use("/api/viva", vivaRouter);
app.use("/api/campus-updates", campusUpdatesRouter);
app.use("/api/profiles", profilesRouter);
app.use("/api/news", newsRouter);

// API root directory (quick overview when visiting http://localhost:5000/)
app.get("/", (_req, res) => {
  res.json({
    message: "Amrita Sai Study Hub API",
    endpoints: {
      health: "/api/health",
      stats: "/api/stats",
      auth: "/api/auth",
      upload: "/api/upload",
      notes: "/api/notes",
      examPapers: "/api/exam-papers",
      questionBanks: "/api/question-banks",
      admin: "/api/admin",
      career: "/api/career",
      roadmaps: "/api/career/roadmaps",
      courses: "/api/courses",
      library: "/api/library",
      studentPerks: "/api/student-perks",
      visualRepresent: "/api/visual-represent",
      viva: "/api/viva",
      campusUpdates: "/api/campus-updates",
      profiles: "/api/profiles",
      news: "/api/news",
    },
    docs: "https://github.com/amrita-study-hub",
  });
});

// 404 Handler & Centralized Error Handler
app.use((req, res) => {
  logPrivateError("RouteNotFound", { method: req.method, path: req.originalUrl }, req);
  res.status(404).json({
    success: false,
    error: `The requested endpoint (${req.method} ${req.originalUrl}) was not found.`,
  });
});

app.use((err, req, res, _next) => {
  if (err?.code === "LIMIT_FILE_SIZE") {
    return sendGenericError(res, err, {
      context: "UploadFileTooLarge",
      status: 413,
      req,
      message: "The uploaded file is too large (max 50 MB). Please choose a smaller file.",
    });
  }
  if (err?.type === "entity.parse.failed") {
    return sendGenericError(res, err, {
      context: "InvalidJsonBody",
      status: 400,
      req,
      message: "Invalid request data format. Please try again.",
    });
  }
  if (err?.message && /CORS/i.test(err.message)) {
    return sendGenericError(res, err, {
      context: "CorsRejected",
      status: 403,
      req,
      message: "Request blocked by security policy (origin not allowed).",
    });
  }
  sendGenericError(res, err, {
    context: "UnhandledServerError",
    status: err.status || 500,
    req,
    message: "An unexpected server error occurred. Please try again.",
  });
});

// Server Startup & Graceful Shutdown (skipped when running inside Cloudflare Workers)
if (!isCloudflareWorker) {
  const server = app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
    if (isProduction && !process.env.ALLOWED_ADMIN_EMAILS?.trim()) {
      console.warn(
        "[security] ALLOWED_ADMIN_EMAILS is not set in production; using default fallback.",
      );
    }
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

export default app;
