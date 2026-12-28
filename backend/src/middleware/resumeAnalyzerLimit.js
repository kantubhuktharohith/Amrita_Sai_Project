import { logPrivateError } from "../utils/errorHandler.js";
import {
  createAiUsageStore,
  getUserKey,
  setRetryAfterHeader,
} from "./aiUsageStore.js";

const FEATURE_KEY = "resume_analyzer";
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function getWeeklyLimit() {
  const n = Number(process.env.RESUME_ANALYZER_WEEKLY_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 1;
}

function formatUsageResponse(entry) {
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

const { readEntry, writeEntry } = createAiUsageStore({
  featureKey: FEATURE_KEY,
  periodMs: WEEK_MS,
  maxEntries: 2000,
  logTag: "resumeAnalyzerLimit",
  selectColumns: "calls_used, reset_at, last_file_name, last_analyzed_at, last_analysis",
  createFreshEntry: () => ({
    used: 0,
    resetAt: Date.now() + WEEK_MS,
    lastFileName: "",
    lastAnalyzedAt: null,
    lastAnalysis: null,
  }),
  fromRow: (data, resetAt) => ({
    used: Number(data.calls_used) || 0,
    resetAt,
    lastFileName: data.last_file_name || "",
    lastAnalyzedAt: data.last_analyzed_at || null,
    lastAnalysis: data.last_analysis || null,
  }),
  toRow: (key, entry) => ({
    user_id: key,
    feature: FEATURE_KEY,
    sessions_used: 0,
    calls_used: entry.used,
    reset_at: new Date(entry.resetAt).toISOString(),
    last_file_name: entry.lastFileName || null,
    last_analyzed_at: entry.lastAnalyzedAt || null,
    last_analysis: entry.lastAnalysis || null,
    updated_at: new Date().toISOString(),
  }),
});

export async function getResumeAnalyzerUsage(req) {
  const key = getUserKey(req);
  const entry = await readEntry(key);
  return formatUsageResponse(entry);
}

export const checkResumeAnalyzerLimit = async (req, res, next) => {
  try {
    const key = getUserKey(req);
    const entry = await readEntry(key);
    const limit = getWeeklyLimit();

    if (entry.used >= limit) {
      setRetryAfterHeader(res, entry.resetAt);
      logPrivateError("ResumeAnalyzerWeeklyLimit", { key, limit }, req);
      return res.status(429).json({
        success: false,
        error: `Weekly resume analysis limit reached (${limit}/week). You can upload again after ${new Date(
          entry.resetAt
        ).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.`,
        usage: formatUsageResponse(entry),
      });
    }

    next();
  } catch (err) {
    logPrivateError("ResumeAnalyzerLimitError", err, req);
    next();
  }
};

export async function recordResumeAnalyzerSuccess(
  req,
  { fileName = "", analysis = null } = {}
) {
  const key = getUserKey(req);
  const entry = await readEntry(key);
  const next = {
    ...entry,
    used: entry.used + 1,
    lastFileName: String(fileName || "").slice(0, 160),
    lastAnalyzedAt: new Date().toISOString(),
    lastAnalysis: analysis || null,
  };
  await writeEntry(key, next);
  return formatUsageResponse(next);
}
