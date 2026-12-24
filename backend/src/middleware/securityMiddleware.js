import crypto from 'node:crypto';
import {
  GENERIC_ERROR_MESSAGE,
  GENERIC_RATE_LIMIT_MESSAGE,
  logPrivateError,
} from '../utils/errorHandler.js';

const ALLOWED_METHODS = new Set([
  'GET',
  'HEAD',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'OPTIONS',
]);

/**
 * Rejects legacy/unsafe HTTP methods (e.g. TRACE, TRACK, CONNECT)
 * and sets standard OWASP HTTP security headers on every response.
 */
export const securityHeaders = (req, res, next) => {
  if (!ALLOWED_METHODS.has(req.method)) {
    logPrivateError('MethodNotAllowed', { method: req.method }, req);
    return res.status(405).json({
      success: false,
      error: `HTTP method ${req.method} is not allowed for this endpoint.`,
    });
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

  const isHttps =
    req.secure || req.headers['x-forwarded-proto'] === 'https';
  if (isHttps || process.env.NODE_ENV === 'production') {
    res.setHeader(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains'
    );
  }

  next();
};

/**
 * Builds a rate-limit key that isolates authenticated students sharing a campus NAT IP.
 */
export const getTokenOrIpKey = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) {
      const hash = crypto.createHash('sha256').update(token).digest('hex').slice(0, 16);
      return `token:${hash}`;
    }
  }
  return `ip:${req.ip || req.socket?.remoteAddress || 'unknown'}`;
};

/**
 * Lightweight bounded in-memory rate limiter.
 */
export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 100,
  maxKeys = 25000,
  keyGenerator,
  skip,
} = {}) => {
  const hits = new Map();

  // Periodically prune expired entries to prevent unbounded memory growth
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now >= entry.resetAt) {
        hits.delete(key);
      }
    }
  }, windowMs);
  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  return (req, res, next) => {
    if (typeof skip === 'function' && skip(req)) {
      return next();
    }
    const key =
      typeof keyGenerator === 'function'
        ? keyGenerator(req)
        : req.ip || req.socket?.remoteAddress || 'unknown';
    const limit = typeof max === 'function' ? max(req, key) : max;
    const now = Date.now();
    let entry = hits.get(key);

    if (!entry || now >= entry.resetAt) {
      if (!entry && hits.size >= maxKeys) {
        const oldestKey = hits.keys().next().value;
        if (oldestKey !== undefined) {
          hits.delete(oldestKey);
        }
      }
      entry = { count: 1, resetAt: now + windowMs };
      hits.set(key, entry);
      return next();
    }

    entry.count += 1;
    res.setHeader('X-RateLimit-Limit', String(limit));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, limit - entry.count)));

    if (entry.count > limit) {
      const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(Math.max(1, retryAfterSec)));
      logPrivateError(
        'RateLimitExceeded',
        { key, count: entry.count, limit, retryAfterSec },
        req
      );
      return res.status(429).json({
        success: false,
        error: GENERIC_RATE_LIMIT_MESSAGE,
      });
    }

    next();
  };
};
