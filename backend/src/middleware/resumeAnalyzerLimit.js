import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { logPrivateError } from "../utils/errorHandler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, "../../data");
const USAGE_FILE = path.join(DATA_DIR, "resume_analyzer_usage.json");

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function getWeeklyLimit() {
  const n = Number(process.env.RESUME_ANALYZER_WEEKLY_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 1;
}

function loadUsageMap() {
  const map = new Map();
  try {
    if (fs.existsSync(USAGE_FILE)) {
      const raw = JSON.parse(fs.readFileSync(USAGE_FILE, "utf8"));
      const now = Date.now();
      if (raw && typeof raw === "object") {
        for (const [key, entry] of Object.entries(raw)) {
          if (entry && typeof entry.resetAt === "number" && now < entry.resetAt) {
            map.set(key, {
              used: Number(entry.used) || 0,
              resetAt: entry.resetAt,
              lastFileName: entry.lastFileName || "",
              lastAnalyzedAt: entry.lastAnalyzedAt || null,
              lastAnalysis: entry.lastAnalysis || null,
            });
          }
        }
      }
    }
  } catch {
    // ignore corrupt usage file
  }
  return map;
}

const usageByUser = loadUsageMap();

function saveUsageMap() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const obj = Object.fromEntries(usageByUser.entries());
    fs.writeFileSync(USAGE_FILE, JSON.stringify(obj, null, 2), "utf8");
  } catch {
    // non-fatal
  }
}

const cleanupTimer = setInterval(() => {
  const now = Date.now();
  let changed = false;
  for (const [key, entry] of usageByUser.entries()) {
    if (now >= entry.resetAt) {
      usageByUser.delete(key);
      changed = true;
    }
  }
  if (changed) saveUsageMap();
}, 60 * 60 * 1000);
if (typeof cleanupTimer.unref === "function") {
  cleanupTimer.unref();
}

function getUserKey(req) {
  return req.user?.id || req.ip || req.socket?.remoteAddress || "unknown";
}

function getOrCreateEntry(key) {
  const now = Date.now();
  let entry = usageByUser.get(key);
  if (!entry || now >= entry.resetAt) {
    entry = {
      used: 0,
      resetAt: now + WEEK_MS,
      lastFileName: "",
      lastAnalyzedAt: null,
      lastAnalysis: null,
    };
    usageByUser.set(key, entry);
  }
  return entry;
}

export function getResumeAnalyzerUsage(req) {
  const key = getUserKey(req);
  const entry = getOrCreateEntry(key);
  const limit = getWeeklyLimit();
  return {
    period: "week",
    used: entry.used,
    limit,
    remaining: Math.max(0, limit - entry.used),
    resetsAt: new Date(entry.resetAt).toISOString(),
    lastFileName: entry.lastFileName || "",
    lastAnalyzedAt: entry.lastAnalyzedAt || null,
    lastAnalysis: entry.lastAnalysis || null,
  };
}

export const checkResumeAnalyzerLimit = (req, res, next) => {
  const key = getUserKey(req);
  const entry = getOrCreateEntry(key);
  const limit = getWeeklyLimit();

  if (entry.used >= limit) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((entry.resetAt - Date.now()) / 1000)
    );
    res.setHeader("Retry-After", String(retryAfterSec));
    logPrivateError("ResumeAnalyzerWeeklyLimit", { key, limit }, req);
    return res.status(429).json({
      success: false,
      error: `Weekly resume analysis limit reached (${limit}/week). You can upload again after ${new Date(
        entry.resetAt
      ).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.`,
      usage: getResumeAnalyzerUsage(req),
    });
  }

  next();
};

export function recordResumeAnalyzerSuccess(req, { fileName = "", analysis = null } = {}) {
  const key = getUserKey(req);
  const entry = getOrCreateEntry(key);
  entry.used += 1;
  entry.lastFileName = String(fileName || "").slice(0, 160);
  entry.lastAnalyzedAt = new Date().toISOString();
  entry.lastAnalysis = analysis || null;
  saveUsageMap();
  return getResumeAnalyzerUsage(req);
}
