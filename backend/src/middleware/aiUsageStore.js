import { getSupabaseAdminClient } from "../services/supabase.js";
import { TTLCache } from "../utils/cache.js";

export function getUserKey(req) {
  return req.user?.id || req.ip || req.socket?.remoteAddress || "unknown";
}

export function isMissingTableError(error) {
  const msg = String(error?.message || "");
  return (
    error?.code === "PGRST205" ||
    error?.code === "42P01" ||
    /ai_feature_usage/i.test(msg)
  );
}

export function setRetryAfterHeader(res, resetAt) {
  const retryAfterSec = Math.max(
    1,
    Math.ceil((resetAt - Date.now()) / 1000)
  );
  res.setHeader("Retry-After", String(retryAfterSec));
}

export function createAiUsageStore({
  featureKey,
  periodMs,
  maxEntries,
  logTag,
  selectColumns,
  createFreshEntry,
  fromRow,
  toRow,
}) {
  // Bounded in-memory cache/fallback (no synchronous disk writes on the event loop).
  const usageCache = new TTLCache({
    maxEntries,
    defaultTtlMs: periodMs,
  });

  let warnedMissingTable = false;

  async function readEntry(key) {
    const now = Date.now();
    const adminClient = getSupabaseAdminClient();

    if (adminClient) {
      try {
        const { data, error } = await adminClient
          .from("ai_feature_usage")
          .select(selectColumns)
          .eq("user_id", key)
          .eq("feature", featureKey)
          .maybeSingle();

        if (error) {
          if (isMissingTableError(error)) {
            if (!warnedMissingTable) {
              warnedMissingTable = true;
              console.warn(
                `[${logTag}] Table public.ai_feature_usage not found. Run backend/supabase/full_schema.sql to persist quotas across restarts.`
              );
            }
          } else {
            console.warn(`[${logTag}] Supabase read error:`, error.message);
          }
        } else if (data) {
          const resetAt = new Date(data.reset_at).getTime();
          if (Number.isFinite(resetAt) && now < resetAt) {
            const entry = fromRow(data, resetAt);
            usageCache.set(key, entry, Math.max(1000, resetAt - now));
            return entry;
          }
          const fresh = createFreshEntry();
          usageCache.set(key, fresh, periodMs);
          return fresh;
        } else {
          const fresh = createFreshEntry();
          usageCache.set(key, fresh, periodMs);
          return fresh;
        }
      } catch (err) {
        console.warn(`[${logTag}] Supabase read exception:`, err.message);
      }
    }

    let cached = usageCache.get(key);
    if (!cached || now >= cached.resetAt) {
      cached = createFreshEntry();
      usageCache.set(key, cached, periodMs);
    }
    return cached;
  }

  async function writeEntry(key, entry) {
    const ttlMs = Math.max(1000, entry.resetAt - Date.now());
    usageCache.set(key, entry, ttlMs);

    const adminClient = getSupabaseAdminClient();
    if (!adminClient) return;

    try {
      const { error } = await adminClient
        .from("ai_feature_usage")
        .upsert(toRow(key, entry), { onConflict: "user_id,feature" });
      if (error && !isMissingTableError(error)) {
        console.warn(`[${logTag}] Supabase upsert error:`, error.message);
      }
    } catch (err) {
      console.warn(`[${logTag}] Supabase upsert exception:`, err.message);
    }
  }

  return { readEntry, writeEntry };
}
