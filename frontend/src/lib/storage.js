import { api } from "@/lib/api";

/**
 * Creates a per-user localStorage JSON store that optionally syncs updates
 * to `api.profiles.syncActivity`.
 */
export function createSyncedStore({
  prefix,
  syncKey,
  getDefault,
  parse,
  getKey = (userId) => `${prefix}_${userId || "guest"}`,
  shouldSync = (userId) => Boolean(userId && userId !== "guest"),
}) {
  function read(userId) {
    try {
      const raw = localStorage.getItem(getKey(userId));
      if (!raw) return getDefault();
      const parsed = JSON.parse(raw);
      return parse ? parse(parsed) : parsed;
    } catch {
      return getDefault();
    }
  }

  function write(userId, value, { sync = true } = {}) {
    try {
      localStorage.setItem(getKey(userId), JSON.stringify(value));
    } catch {
      // Ignore storage errors
    }
    if (sync && shouldSync(userId)) {
      api.profiles.syncActivity(userId, { [syncKey]: value }).catch(() => {});
    }
    return value;
  }

  return { read, write };
}
