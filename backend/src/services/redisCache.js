import { createClient } from 'redis';

const KEY_PREFIX = process.env.REDIS_KEY_PREFIX || 'amrita_hub:';
const DEFAULT_TTL_SECONDS = 120;

let redisClient = null;
let redisConnected = false;
let initPromise = null;
let loggedUnavailableWarning = false;

function resolveRedisUrl() {
  if (process.env.REDIS_URL) {
    return { url: process.env.REDIS_URL, explicitlyConfigured: true };
  }
  if (process.env.REDIS_HOST) {
    const host = process.env.REDIS_HOST;
    const port = process.env.REDIS_PORT || '6379';
    const password = process.env.REDIS_PASSWORD
      ? `:${encodeURIComponent(process.env.REDIS_PASSWORD)}@`
      : '';
    return { url: `redis://${password}${host}:${port}`, explicitlyConfigured: true };
  }
  return { url: 'redis://127.0.0.1:6379', explicitlyConfigured: false };
}

function fullKey(key) {
  return `${KEY_PREFIX}${key}`;
}

/**
 * Initialize the Redis client once. Caching is backed exclusively by Redis
 * (no in-memory Map fallback); if Redis is unreachable, cache reads/writes
 * are bypassed so requests still reach the database.
 */
export async function initRedisCache() {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (process.env.REDIS_DISABLED === 'true') {
      console.log('[RedisCache] Disabled via REDIS_DISABLED=true; caching bypassed.');
      return null;
    }

    const { url, explicitlyConfigured } = resolveRedisUrl();

    const client = createClient({
      url,
      socket: {
        connectTimeout: 2000,
        reconnectStrategy: (retries) => {
          if (!explicitlyConfigured) return false;
          if (retries >= 5) return false;
          return Math.min(retries * 500, 3000);
        },
      },
    });

    client.on('ready', () => {
      redisConnected = true;
      loggedUnavailableWarning = false;
      console.log('[RedisCache] Connected to Redis.');
    });

    client.on('end', () => {
      redisConnected = false;
    });

    client.on('error', (err) => {
      redisConnected = false;
      if (!loggedUnavailableWarning) {
        loggedUnavailableWarning = true;
        console.warn(
          `[RedisCache] Redis unavailable (${err.message}); caching bypassed until Redis is reachable.`,
        );
      }
    });

    try {
      await client.connect();
      redisClient = client;
      redisConnected = true;
      return client;
    } catch (err) {
      redisConnected = false;
      if (!loggedUnavailableWarning) {
        loggedUnavailableWarning = true;
        console.warn(
          `[RedisCache] Could not connect to Redis (${err.message}); caching bypassed until Redis is reachable.`,
        );
      }
      try {
        await client.disconnect();
      } catch {
        // ignore cleanup errors
      }
      redisClient = null;
      return null;
    }
  })();

  return initPromise;
}

/**
 * Read a JSON-serialized value from Redis.
 */
export async function getCache(key) {
  await initRedisCache();
  if (!redisClient || !redisConnected) return null;

  const namespaced = fullKey(key);
  try {
    const raw = await redisClient.get(namespaced);
    if (raw === null || raw === undefined) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`[RedisCache] GET failed for ${key}:`, err.message);
    return null;
  }
}

/**
 * Write a JSON-serializable value to Redis with TTL in seconds.
 */
export async function setCache(key, value, ttlSeconds = DEFAULT_TTL_SECONDS) {
  await initRedisCache();
  if (!redisClient || !redisConnected) return;

  const namespaced = fullKey(key);
  const ttl = Math.max(1, Math.floor(Number(ttlSeconds) || DEFAULT_TTL_SECONDS));

  try {
    await redisClient.set(namespaced, JSON.stringify(value), { EX: ttl });
  } catch (err) {
    console.warn(`[RedisCache] SET failed for ${key}:`, err.message);
  }
}

/**
 * Delete a single cache key from Redis.
 */
export async function deleteCache(key) {
  await initRedisCache();
  if (!redisClient || !redisConnected) return;

  const namespaced = fullKey(key);
  try {
    await redisClient.del(namespaced);
  } catch (err) {
    console.warn(`[RedisCache] DEL failed for ${key}:`, err.message);
  }
}

/**
 * Delete all cached keys matching a prefix (e.g. "notes:" or "exam_papers:") from Redis.
 */
export async function deleteCacheByPrefix(prefix) {
  await initRedisCache();
  if (!redisClient || !redisConnected) return;

  const namespacedPrefix = fullKey(prefix);
  try {
    const keysToDelete = [];
    for await (const key of redisClient.scanIterator({
      MATCH: `${namespacedPrefix}*`,
      COUNT: 100,
    })) {
      keysToDelete.push(key);
    }
    if (keysToDelete.length > 0) {
      await redisClient.del(keysToDelete);
    }
  } catch (err) {
    console.warn(`[RedisCache] Prefix DEL failed for ${prefix}:`, err.message);
  }
}

/**
 * Cache-aside helper: returns cached value from Redis or computes, stores, and returns it.
 */
export async function getOrSetCache(key, ttlSeconds, fetcher) {
  const cached = await getCache(key);
  if (cached !== null) {
    return { data: cached, hit: true };
  }
  const fresh = await fetcher();
  if (fresh !== undefined && fresh !== null) {
    await setCache(key, fresh, ttlSeconds);
  }
  return { data: fresh, hit: false };
}

/**
 * Returns current Redis cache backend status for health checks.
 */
export function getCacheStatus() {
  const { explicitlyConfigured } = resolveRedisUrl();
  return {
    backend: 'redis',
    connected: redisConnected,
    urlConfigured: explicitlyConfigured,
  };
}

/**
 * Gracefully close the Redis connection on server shutdown.
 */
export async function closeRedisCache() {
  if (redisClient && redisConnected) {
    try {
      await redisClient.quit();
    } catch {
      // ignore shutdown errors
    }
  }
  redisConnected = false;
  redisClient = null;
  initPromise = null;
}
