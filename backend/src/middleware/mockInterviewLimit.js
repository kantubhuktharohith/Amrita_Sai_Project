import { logPrivateError } from "../utils/errorHandler.js";
import {
  createAiUsageStore,
  getUserKey,
  setRetryAfterHeader,
} from "./aiUsageStore.js";

const FEATURE_KEY = "mock_interview";
const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

function getSessionsLimit() {
  const n = Number(process.env.MOCK_INTERVIEW_YEARLY_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 3;
}

function getCallsLimit() {
  const n = Number(process.env.MOCK_INTERVIEW_YEARLY_CALL_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 45;
}

function formatUsageResponse(entry) {
  const sessionsLimit = getSessionsLimit();
  const callsLimit = getCallsLimit();
  return {
    period: "year",
    sessionsUsed: entry.sessions,
    sessionsLimit,
    remainingSessions: Math.max(0, sessionsLimit - entry.sessions),
    callsUsed: entry.calls,
    callsLimit,
    remainingCalls: Math.max(0, callsLimit - entry.calls),
    resetsAt: new Date(entry.resetAt).toISOString(),
  };
}

const { readEntry, writeEntry } = createAiUsageStore({
  featureKey: FEATURE_KEY,
  periodMs: YEAR_MS,
  maxEntries: 6000,
  logTag: "mockInterviewLimit",
  selectColumns: "sessions_used, calls_used, reset_at",
  createFreshEntry: () => ({ sessions: 0, calls: 0, resetAt: Date.now() + YEAR_MS }),
  fromRow: (data, resetAt) => ({
    sessions: Number(data.sessions_used) || 0,
    calls: Number(data.calls_used) || 0,
    resetAt,
  }),
  toRow: (key, entry) => ({
    user_id: key,
    feature: FEATURE_KEY,
    sessions_used: entry.sessions,
    calls_used: entry.calls,
    reset_at: new Date(entry.resetAt).toISOString(),
    updated_at: new Date().toISOString(),
  }),
});

export async function getMockInterviewUsage(req) {
  const key = getUserKey(req);
  const entry = await readEntry(key);
  return formatUsageResponse(entry);
}

export const limitMockInterviewStart = async (req, res, next) => {
  try {
    const key = getUserKey(req);
    const entry = await readEntry(key);
    const sessionsLimit = getSessionsLimit();

    if (entry.sessions >= sessionsLimit) {
      setRetryAfterHeader(res, entry.resetAt);
      logPrivateError("MockInterviewSessionLimit", { key, sessionsLimit }, req);
      return res.status(429).json({
        success: false,
        error: `Yearly mock interview limit reached (${sessionsLimit}/year). Please try again next year.`,
      });
    }

    await writeEntry(key, {
      ...entry,
      sessions: entry.sessions + 1,
      calls: entry.calls + 1,
    });
    next();
  } catch (err) {
    logPrivateError("MockInterviewStartLimitError", err, req);
    next();
  }
};

export const limitMockInterviewAiCall = async (req, res, next) => {
  try {
    const key = getUserKey(req);
    const entry = await readEntry(key);
    const callsLimit = getCallsLimit();

    if (entry.calls >= callsLimit) {
      setRetryAfterHeader(res, entry.resetAt);
      logPrivateError("MockInterviewCallLimit", { key, callsLimit }, req);
      return res.status(429).json({
        success: false,
        error: `Yearly AI interview interaction limit reached (${callsLimit}/year). Please try again next year.`,
      });
    }

    await writeEntry(key, {
      ...entry,
      calls: entry.calls + 1,
    });
    next();
  } catch (err) {
    logPrivateError("MockInterviewCallLimitError", err, req);
    next();
  }
};
