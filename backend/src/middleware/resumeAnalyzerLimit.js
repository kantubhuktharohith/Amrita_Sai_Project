import { getSupabaseAdminClient } from "../services/supabase.js";
import { TTLCache } from "../utils/cache.js";
import { logPrivateError } from "../utils/errorHandler.js";

const FEATURE_KEY = "resume_analyzer";
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// Bounded in-memory cache/fallback (no synchronous disk writes on the event loop).
const usageCache = new TTLCache({
  maxEntries: 2000,
  defaultTtlMs: WEEK_MS,
});

let warnedMissingTable = false;

function getWeeklyLimit() {
  const n = Number(process.env.RESUME_ANALYZER_WEEKLY_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 1;
}

function getUserKey(req) {
  return req.user?.id || req.ip || req.socket?.remoteAddress || "unknown";
}

function isMissingTableError(error) {
  const msg = String(error?.message || "");
  return (
    error?.code === "PGRST205" ||
    error?.code === "42P01" ||
    /ai_feature_usage/i.test(msg)
  );
}

function createFreshEntry() {
  return {
    used: 0,
    resetAt: Date.now() + WEEK_MS,
    lastFileName: "",
    lastAnalyzedAt: null,
    lastAnalysis: null,
  };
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

async function readEntry(key) {
  const now = Date.now();
  const adminClient = getSupabaseAdminClient();

  if (adminClient) {
    try {
      const { data, error } = await adminClient
        .from("ai_feature_usage")
        .select("calls_used, reset_at, last_file_name, last_analyzed_at, last_analysis")
        .eq("user_id", key)
        .eq("feature", FEATURE_KEY)
        .maybeSingle();

      if (error) {
        if (isMissingTableError(error)) {
          if (!warnedMissingTable) {
            warnedMissingTable = true;
            console.warn(
              "[resumeAnalyzerLimit] Table public.ai_feature_usage not found. Run backend/supabase/supabase_production_runtime.sql to persist quotas across restarts."
            );
          }
        } else {
          console.warn("[resumeAnalyzerLimit] Supabase read error:", error.message);
        }
      } else if (data) {
        const resetAt = new Date(data.reset_at).getTime();
        if (Number.isFinite(resetAt) && now < resetAt) {
          const entry = {
            used: Number(data.calls_used) || 0,
            resetAt,
            lastFileName: data.last_file_name || "",
            lastAnalyzedAt: data.last_analyzed_at || null,
            lastAnalysis: data.last_analysis || null,
          };
          usageCache.set(key, entry, Math.max(1000, resetAt - now));
          return entry;
        }
        const fresh = createFreshEntry();
        usageCache.set(key, fresh, WEEK_MS);
        return fresh;
      } else {
        const fresh = createFreshEntry();
        usageCache.set(key, fresh, WEEK_MS);
        return fresh;
      }
    } catch (err) {
      console.warn("[resumeAnalyzerLimit] Supabase read exception:", err.message);
    }
  }

  let cached = usageCache.get(key);
  if (!cached || now >= cached.resetAt) {
    cached = createFreshEntry();
    usageCache.set(key, cached, WEEK_MS);
  }
  return cached;
}

async function writeEntry(key, entry) {
  const ttlMs = Math.max(1000, entry.resetAt - Date.now());
  usageCache.set(key, entry, ttlMs);

  const adminClient = getSupabaseAdminClient();
  if (!adminClient) return;

  try {
    const { error } = await adminClient.from("ai_feature_usage").upsert(
      {
        user_id: key,
        feature: FEATURE_KEY,
        sessions_used: 0,
        calls_used: entry.used,
        reset_at: new Date(entry.resetAt).toISOString(),
        last_file_name: entry.lastFileName || null,
        last_analyzed_at: entry.lastAnalyzedAt || null,
        last_analysis: entry.lastAnalysis || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,feature" }
    );
    if (error && !isMissingTableError(error)) {
      console.warn("[resumeAnalyzerLimit] Supabase upsert error:", error.message);
    }
  } catch (err) {
    console.warn("[resumeAnalyzerLimit] Supabase upsert exception:", err.message);
  }
}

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
