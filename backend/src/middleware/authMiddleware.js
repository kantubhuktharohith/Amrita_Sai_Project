import crypto from 'node:crypto';
import { supabase } from '../services/supabase.js';
import { TTLCache } from '../utils/cache.js';
import {
    getCollegeEmailErrorMessage,
    isAllowedEmailOrAdmin,
    isUserAdmin,
} from '../utils/collegeEmail.js';

const AUTH_CACHE_MAX_TTL_MS = 60 * 1000;
const authCache = new TTLCache({
    maxEntries: 6000,
    defaultTtlMs: AUTH_CACHE_MAX_TTL_MS,
});

function getTokenCacheTtlMs(token) {
    try {
        const parts = token.split('.');
        if (parts.length !== 3) return AUTH_CACHE_MAX_TTL_MS;
        const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
        if (typeof payload?.exp === 'number') {
            const remainingMs = payload.exp * 1000 - Date.now();
            if (remainingMs <= 0) return 0;
            return Math.min(AUTH_CACHE_MAX_TTL_MS, remainingMs);
        }
    } catch {
        // Fallback to default short TTL if token payload is not standard JWT
    }
    return AUTH_CACHE_MAX_TTL_MS;
}

/**
 * Middleware that requires a valid Supabase JWT.
 * Returns 401 if token is missing or invalid.
 */
export const requireAuth = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.split(' ')[1]
        : null;
    const token = bearerToken || null;
    if (!token) {
        req.resume();
        return res.status(401).json({ success: false, error: 'Authentication required' });
    }
    try {
        const ttlMs = getTokenCacheTtlMs(token);
        if (ttlMs <= 0) {
            req.resume();
            return res.status(401).json({ success: false, error: 'Invalid or expired token' });
        }

        const tokenHash = crypto.createHash('sha256').update(token).digest('hex').slice(0, 24);
        const verifiedUser = await authCache.getOrSet(
            `auth:${tokenHash}`,
            async () => {
                const { data: { user }, error } = await supabase.auth.getUser(token);
                if (error || !user) {
                    return { status: 401, error: 'Invalid or expired token' };
                }
                if (!(await isAllowedEmailOrAdmin(user))) {
                    return { status: 403, error: getCollegeEmailErrorMessage() };
                }
                return {
                    status: 200,
                    user: {
                        id: user.id,
                        email: user.email,
                    },
                };
            },
            ttlMs
        );

        if (verifiedUser.status !== 200) {
            authCache.delete(`auth:${tokenHash}`);
            req.resume();
            return res.status(verifiedUser.status).json({
                success: false,
                error: verifiedUser.error,
            });
        }

        req.user = verifiedUser.user;
        next();
    }
    catch (err) {
        return res.status(401).json({ success: false, error: 'Authentication failed' });
    }
};
/**
 * Middleware that checks if the authenticated user has an admin role.
 * Must be used after requireAuth.
 */
export const requireAdmin = async (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ success: false, error: 'Authentication required' });
    }
    try {
        const allowed = await isUserAdmin(
            req.user.id,
            req.headers.authorization,
            req.user.email
        );
        if (!allowed) {
            return res.status(403).json({ success: false, error: 'Admin access required' });
        }
        req.user.role = 'admin';
        next();
    }
    catch {
        return res.status(403).json({ success: false, error: 'Admin check failed' });
    }
};
