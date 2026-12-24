import {
  GENERIC_RATE_LIMIT_MESSAGE,
  logPrivateError,
} from "../utils/errorHandler.js";

const DAY_MS = 24 * 60 * 60 * 1000;

function getSessionsLimit() {
  const n = Number(process.env.MOCK_INTERVIEW_DAILY_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 3;
}

function getCallsLimit() {
  const n = Number(process.env.MOCK_INTERVIEW_DAILY_CALL_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 25;
}

const usageByUser = new Map();

const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of usageByUser.entries()) {
    if (now >= entry.resetAt) {
      usageByUser.delete(key);
    }
  }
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
    entry = { sessions: 0, calls: 0, resetAt: now + DAY_MS };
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
      error: `Daily mock interview limit reached (${sessionsLimit}/day). Please try again tomorrow.`,
    });
  }

  entry.sessions += 1;
  entry.calls += 1;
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
      error: `Daily AI interview interaction limit reached (${callsLimit}/day). Please try again tomorrow.`,
    });
  }

  entry.calls += 1;
  next();
};
