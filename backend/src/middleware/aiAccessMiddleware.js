import { getSupabaseAdminClient } from "../services/supabase.js";
import { TTLCache } from "../utils/cache.js";

const SETTINGS_CACHE_KEY = "__ai_settings__";
const CACHE_TTL_MS = 30 * 1000;
const VALID_YEARS = ["1", "2", "3", "4"];

const DEFAULT_YEAR_AI_ENABLED = {
  1: true,
  2: true,
  3: true,
  4: true,
};

const settingsCache = new TTLCache({
  maxEntries: 4,
  defaultTtlMs: CACHE_TTL_MS,
});
const userCache = new TTLCache({
  maxEntries: 6000,
  defaultTtlMs: CACHE_TTL_MS,
});
const userYearCache = new TTLCache({
  maxEntries: 6000,
  defaultTtlMs: 60 * 1000,
});

let warnedMissingGlobalTable = false;
let warnedMissingUserTable = false;

function isMissingTableError(error, tableName) {
  const msg = String(error?.message || "");
  return (
    error?.code === "PGRST205" ||
    error?.code === "42P01" ||
    msg.toLowerCase().includes(tableName.toLowerCase())
  );
}

function normalizeYearMap(raw) {
  const out = { ...DEFAULT_YEAR_AI_ENABLED };
  if (raw && typeof raw === "object") {
    for (const y of VALID_YEARS) {
      if (typeof raw[y] === "boolean") {
        out[y] = raw[y];
      }
    }
  }
  return out;
}

export async function getAiSettings() {
  const cached = settingsCache.get(SETTINGS_CACHE_KEY);
  if (cached) return cached;

  const fallback = {
    globalAiEnabled: true,
    yearAiEnabled: { ...DEFAULT_YEAR_AI_ENABLED },
  };

  const adminClient = getSupabaseAdminClient();
  if (!adminClient) return fallback;

  try {
    const { data, error } = await adminClient
      .from("ai_settings")
      .select("global_ai_enabled, year_ai_enabled")
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error, "ai_settings")) {
        if (!warnedMissingGlobalTable) {
          warnedMissingGlobalTable = true;
          console.warn(
            "[aiAccess] Table public.ai_settings not found. Run backend/supabase/full_schema.sql to persist global & year-wise AI settings.",
          );
        }
      } else {
        console.warn("[aiAccess] Failed to read ai_settings:", error.message);
      }
      return fallback;
    }

    const result = {
      globalAiEnabled: data ? data.global_ai_enabled !== false : true,
      yearAiEnabled: normalizeYearMap(data?.year_ai_enabled),
    };
    settingsCache.set(SETTINGS_CACHE_KEY, result, CACHE_TTL_MS);
    return result;
  } catch (err) {
    console.warn("[aiAccess] Exception reading ai_settings:", err.message);
    return fallback;
  }
}

export async function getGlobalAiEnabled() {
  const settings = await getAiSettings();
  return settings.globalAiEnabled;
}

export async function updateAiSettings({
  globalAiEnabled,
  yearAiEnabled,
  year,
  enabled,
} = {}) {
  const adminClient = getSupabaseAdminClient();
  if (!adminClient) {
    throw new Error(
      "Supabase service role key is required to update AI settings.",
    );
  }

  const current = await getAiSettings();
  const nextGlobal =
    typeof globalAiEnabled === "boolean"
      ? globalAiEnabled
      : current.globalAiEnabled;
  const nextYearMap = { ...current.yearAiEnabled };

  if (yearAiEnabled && typeof yearAiEnabled === "object") {
    for (const y of VALID_YEARS) {
      if (typeof yearAiEnabled[y] === "boolean") {
        nextYearMap[y] = yearAiEnabled[y];
      }
    }
  }

  if (year !== undefined && year !== null && typeof enabled === "boolean") {
    const yearKey = String(year);
    if (!VALID_YEARS.includes(yearKey)) {
      throw new Error("Invalid year. Must be 1, 2, 3, or 4.");
    }
    nextYearMap[yearKey] = enabled;
  }

  const { error } = await adminClient.from("ai_settings").upsert(
    {
      id: 1,
      global_ai_enabled: nextGlobal,
      year_ai_enabled: nextYearMap,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );

  if (error) throw error;

  const updated = {
    globalAiEnabled: nextGlobal,
    yearAiEnabled: nextYearMap,
  };
  settingsCache.set(SETTINGS_CACHE_KEY, updated, CACHE_TTL_MS);
  return updated;
}

export async function setGlobalAiEnabled(enabled) {
  const updated = await updateAiSettings({ globalAiEnabled: Boolean(enabled) });
  return updated.globalAiEnabled;
}

export async function getUserProfileYear(userId) {
  if (!userId) return null;

  const cached = userYearCache.get(userId);
  if (cached !== undefined) return cached;

  const adminClient = getSupabaseAdminClient();
  if (!adminClient) return null;

  try {
    const { data, error } = await adminClient
      .from("profiles")
      .select("year")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) return null;

    const yearVal = data?.year ? Number(data.year) : null;
    const normalized = VALID_YEARS.includes(String(yearVal)) ? yearVal : null;
    userYearCache.set(userId, normalized, 60 * 1000);
    return normalized;
  } catch {
    return null;
  }
}

export async function getUserAiEnabled(userId) {
  if (!userId) return true;

  const cached = userCache.get(userId);
  if (typeof cached === "boolean") return cached;

  const adminClient = getSupabaseAdminClient();
  if (!adminClient) return true;

  try {
    const { data, error } = await adminClient
      .from("user_ai_access")
      .select("ai_enabled")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error, "user_ai_access")) {
        if (!warnedMissingUserTable) {
          warnedMissingUserTable = true;
          console.warn(
            "[aiAccess] Table public.user_ai_access not found. Run backend/supabase/full_schema.sql to persist per-user AI access overrides.",
          );
        }
      } else {
        console.warn(
          "[aiAccess] Failed to read user_ai_access:",
          error.message,
        );
      }
      return true;
    }

    const enabled = data ? data.ai_enabled !== false : true;
    userCache.set(userId, enabled, CACHE_TTL_MS);
    return enabled;
  } catch (err) {
    console.warn("[aiAccess] Exception reading user_ai_access:", err.message);
    return true;
  }
}

export async function setUserAiEnabled(userId, enabled) {
  if (!userId) {
    throw new Error("Valid userId is required.");
  }
  const value = Boolean(enabled);
  const adminClient = getSupabaseAdminClient();
  if (!adminClient) {
    throw new Error(
      "Supabase service role key is required to update user AI access.",
    );
  }

  const { error } = await adminClient.from("user_ai_access").upsert(
    {
      user_id: userId,
      ai_enabled: value,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );

  if (error) throw error;
  userCache.set(userId, value, CACHE_TTL_MS);
  return value;
}

export async function getUsersAiAccessMap(userIds = []) {
  const map = new Map();
  const ids = [...new Set(userIds.filter(Boolean))];
  if (ids.length === 0) return map;

  const adminClient = getSupabaseAdminClient();
  if (!adminClient) return map;

  try {
    const { data, error } = await adminClient
      .from("user_ai_access")
      .select("user_id, ai_enabled")
      .in("user_id", ids);

    if (error) {
      if (!isMissingTableError(error, "user_ai_access")) {
        console.warn(
          "[aiAccess] Failed to batch-read user_ai_access:",
          error.message,
        );
      }
      return map;
    }

    for (const row of data || []) {
      const enabled = row.ai_enabled !== false;
      map.set(row.user_id, enabled);
      userCache.set(row.user_id, enabled, CACHE_TTL_MS);
    }
  } catch (err) {
    console.warn(
      "[aiAccess] Exception batch-reading user_ai_access:",
      err.message,
    );
  }

  return map;
}

export async function getEffectiveAiAccess(userId) {
  const [settings, userEnabled, userYear] = await Promise.all([
    getAiSettings(),
    userId ? getUserAiEnabled(userId) : Promise.resolve(true),
    userId ? getUserProfileYear(userId) : Promise.resolve(null),
  ]);

  const yearKey = userYear ? String(userYear) : null;
  const yearEnabled = yearKey
    ? settings.yearAiEnabled[yearKey] !== false
    : true;

  if (!settings.globalAiEnabled) {
    return {
      enabled: false,
      reason: "global_disabled",
      globalEnabled: false,
      yearEnabled,
      userEnabled,
      userYear,
    };
  }

  if (!userEnabled) {
    return {
      enabled: false,
      reason: "user_disabled",
      globalEnabled: true,
      yearEnabled,
      userEnabled: false,
      userYear,
    };
  }

  if (!yearEnabled) {
    return {
      enabled: false,
      reason: "year_disabled",
      globalEnabled: true,
      yearEnabled: false,
      userEnabled: true,
      userYear,
    };
  }

  return {
    enabled: true,
    reason: "ok",
    globalEnabled: true,
    yearEnabled: true,
    userEnabled: true,
    userYear,
  };
}

export const requireAiAccess = async (req, res, next) => {
  try {
    const access = await getEffectiveAiAccess(req.user?.id);
    if (!access.enabled) {
      let message =
        "AI features are currently disabled for your account by an administrator.";
      if (access.reason === "global_disabled") {
        message =
          "AI features are temporarily disabled for all users by an administrator.";
      } else if (access.reason === "year_disabled") {
        message = `AI features are currently disabled for Year ${access.userYear} students by an administrator.`;
      }
      return res.status(403).json({
        success: false,
        code: "AI_DISABLED",
        reason: access.reason,
        userYear: access.userYear,
        error: message,
      });
    }
    next();
  } catch (err) {
    console.warn("[aiAccess] Middleware error:", err?.message || err);
    next();
  }
};
