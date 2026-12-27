/**
 * Bounded in-memory TTL cache with single-flight request deduplication.
 * Prevents cache stampedes when thousands of concurrent users request the same data.
 */
export class TTLCache {
  constructor({ maxEntries = 500, defaultTtlMs = 60_000 } = {}) {
    this.maxEntries = maxEntries;
    this.defaultTtlMs = defaultTtlMs;
    this.store = new Map();
    this.inFlight = new Map();

    // Periodically prune expired entries to prevent unbounded memory retention
    // Cap interval below Node's 32-bit signed setInterval limit (~24.8 days)
    const pruneIntervalMs = Math.min(
      Math.max(30_000, defaultTtlMs),
      24 * 60 * 60 * 1000
    );
    const timer = setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of this.store.entries()) {
        if (now >= entry.expiresAt) {
          this.store.delete(key);
        }
      }
    }, pruneIntervalMs);
    if (typeof timer.unref === 'function') {
      timer.unref();
    }
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key, value, ttlMs = this.defaultTtlMs) {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      // Evict oldest entry
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
    return value;
  }

  delete(key) {
    this.store.delete(key);
  }

  invalidatePrefix(prefix) {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }

  clear() {
    this.store.clear();
  }

  /**
   * Returns cached value if fresh; otherwise deduplicates concurrent loader calls
   * under the same key (single-flight) and caches the resolved value.
   */
  async getOrSet(key, loader, ttlMs = this.defaultTtlMs) {
    const cached = this.get(key);
    if (cached !== undefined) {
      return cached;
    }

    if (this.inFlight.has(key)) {
      return this.inFlight.get(key);
    }

    const promise = Promise.resolve()
      .then(loader)
      .then((result) => {
        if (result !== undefined) {
          this.set(key, result, ttlMs);
        }
        return result;
      })
      .finally(() => {
        this.inFlight.delete(key);
      });

    this.inFlight.set(key, promise);
    return promise;
  }
}

export const appCache = new TTLCache({
  maxEntries: 1000,
  defaultTtlMs: 60_000,
});
