import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { logPrivateError } from "../utils/errorHandler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, "../../data");
const USAGE_FILE = path.join(DATA_DIR, "mock_interview_usage.json");

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function getSessionsLimit() {
  const n = Number(process.env.MOCK_INTERVIEW_WEEKLY_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 3;
}

function getCallsLimit() {
  const n = Number(process.env.MOCK_INTERVIEW_WEEKLY_CALL_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 45;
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
              sessions: Number(entry.sessions) || 0,
              calls: Number(entry.calls) || 0,
              resetAt: entry.resetAt,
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
    entry = { sessions: 0, calls: 0, resetAt: now + WEEK_MS };
    usageByUser.set(key, entry);
  }
  return entry;
}

export function getMockInterviewUsage(req) {
  const key = getUserKey(req);
  const entry = getOrCreateEntry(key);
  const sessionsLimit = getSessionsLimit();
  const callsLimit = getCallsLimit();
  return {
    period: "week",
    sessionsUsed: entry.sessions,
    sessionsLimit,
    remainingSessions: Math.max(0, sessionsLimit - entry.sessions),
    callsUsed: entry.calls,
    callsLimit,
    remainingCalls: Math.max(0, callsLimit - entry.calls),
    resetsAt: new Date(entry.resetAt).toISOString(),
  };
}

export const limitMockInterviewStart = (req, res, next) => {
  const key = getUserKey(req);
  const entry = getOrCreateEntry(key);
  const sessionsLimit = getSessionsLimit();

  if (entry.sessions >= sessionsLimit) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((entry.resetAt - Date.now()) / 1000)
    );
    res.setHeader("Retry-After", String(retryAfterSec));
    logPrivateError("MockInterviewSessionLimit", { key, sessionsLimit }, req);
    return res.status(429).json({
      success: false,
      error: `Weekly mock interview limit reached (${sessionsLimit}/week). Please try again next week.`,
    });
  }

  entry.sessions += 1;
  entry.calls += 1;
  saveUsageMap();
  next();
};

export const limitMockInterviewAiCall = (req, res, next) => {
  const key = getUserKey(req);
  const entry = getOrCreateEntry(key);
  const callsLimit = getCallsLimit();

  if (entry.calls >= callsLimit) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((entry.resetAt - Date.now()) / 1000)
    );
    res.setHeader("Retry-After", String(retryAfterSec));
    logPrivateError("MockInterviewCallLimit", { key, callsLimit }, req);
    return res.status(429).json({
      success: false,
      error: `Weekly AI interview interaction limit reached (${callsLimit}/week). Please try again next week.`,
    });
  }

  entry.calls += 1;
  saveUsageMap();
  next();
};
