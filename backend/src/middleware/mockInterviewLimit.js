import { getSupabaseAdminClient } from "../services/supabase.js";
import { TTLCache } from "../utils/cache.js";
import { logPrivateError } from "../utils/errorHandler.js";

const FEATURE_KEY = "mock_interview";
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// Bounded in-memory cache/fallback (no synchronous disk writes on the event loop).
const usageCache = new TTLCache({
  maxEntries: 6000,
  defaultTtlMs: WEEK_MS,
});

let warnedMissingTable = false;

function getSessionsLimit() {
  const n = Number(process.env.MOCK_INTERVIEW_WEEKLY_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 3;
}

function getCallsLimit() {
  const n = Number(process.env.MOCK_INTERVIEW_WEEKLY_CALL_LIMIT);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 45;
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
  return { sessions: 0, calls: 0, resetAt: Date.now() + WEEK_MS };
}

function formatUsageResponse(entry) {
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

async function readEntry(key) {
  const now = Date.now();
  const adminClient = getSupabaseAdminClient();

  if (adminClient) {
    try {
      const { data, error } = await adminClient
        .from("ai_feature_usage")
        .select("sessions_used, calls_used, reset_at")
        .eq("user_id", key)
        .eq("feature", FEATURE_KEY)
        .maybeSingle();

      if (error) {
        if (isMissingTableError(error)) {
          if (!warnedMissingTable) {
            warnedMissingTable = true;
            console.warn(
              "[mockInterviewLimit] Table public.ai_feature_usage not found. Run backend/supabase/supabase_production_runtime.sql to persist quotas across restarts."
            );
          }
        } else {
          console.warn("[mockInterviewLimit] Supabase read error:", error.message);
        }
      } else if (data) {
        const resetAt = new Date(data.reset_at).getTime();
        if (Number.isFinite(resetAt) && now < resetAt) {
          const entry = {
            sessions: Number(data.sessions_used) || 0,
            calls: Number(data.calls_used) || 0,
            resetAt,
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
      console.warn("[mockInterviewLimit] Supabase read exception:", err.message);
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
        sessions_used: entry.sessions,
        calls_used: entry.calls,
        reset_at: new Date(entry.resetAt).toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,feature" }
    );
    if (error && !isMissingTableError(error)) {
      console.warn("[mockInterviewLimit] Supabase upsert error:", error.message);
    }
  } catch (err) {
    console.warn("[mockInterviewLimit] Supabase upsert exception:", err.message);
  }
}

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
