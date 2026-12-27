/**
 * Authentication & role-based authorization middleware.
 *
 * This app supports three separate roles:
 * 1. `student`       — Signed in via Supabase Auth (JWT verified with Supabase).
 * 2. `admin`         — Signed in via /api/auth/admin-login (custom HMAC JWT).
 * 3. `library_admin` — Signed in via /api/auth/library-admin-login (custom HMAC JWT).
 *                      Can manage library books/requests ONLY, not main /admin routes.
 */

import crypto from 'node:crypto';
import { supabase } from '../services/supabase.js';
import { TTLCache } from '../utils/cache.js';
import {
    buildAdminUserObject,
    buildLibraryAdminUserObject,
    verifyAdminToken,
    verifyLibraryAdminToken,
} from '../utils/adminAuth.js';
import {
    isAllowedEmailOrAdmin,
    isUserAdmin,
} from '../utils/collegeEmail.js';
import { isStudentAllowedToLogin } from '../services/dbStore.js';
import {
    logPrivateError,
} from '../utils/errorHandler.js';

// Cache verified Supabase user lookups briefly (max 60s) to avoid hitting Supabase
// on every parallel API request from the dashboard.
const AUTH_CACHE_MAX_TTL_MS = 60 * 1000;
const authCache = new TTLCache({
    maxEntries: 6000,
    defaultTtlMs: AUTH_CACHE_MAX_TTL_MS,
});

function extractBearerToken(authHeader) {
    return authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.split(' ')[1]
        : null;
}

/**
 * Returns how many milliseconds a JWT can be safely cached (capped at 60s,
 * or 0 if the token is already expired).
 */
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

// Middleware: requireAuth (any authenticated user: student, admin, or library_admin)
/**
 * Middleware that requires a valid Supabase JWT or scoped admin token.
 * Attaches `req.user` on success, or returns 401/403 on failure.
 */
export const requireAuth = async (req, res, next) => {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
        req.resume();
        logPrivateError('AuthMissingToken', { reason: 'No bearer token' }, req);
        return res.status(401).json({ success: false, error: 'Please sign in to continue.' });
    }
    try {
        // Check custom admin tokens first (verified locally via HMAC, no DB call)
        const adminPayload = verifyAdminToken(token);
        if (adminPayload) {
            req.user = buildAdminUserObject(adminPayload);
            return next();
        }

        const libAdminPayload = verifyLibraryAdminToken(token);
        if (libAdminPayload) {
            req.user = buildLibraryAdminUserObject(libAdminPayload);
            return next();
        }

        const ttlMs = getTokenCacheTtlMs(token);
        if (ttlMs <= 0) {
            req.resume();
            logPrivateError('AuthExpiredToken', { reason: 'Token expired' }, req);
            return res.status(401).json({ success: false, error: 'Your session has expired. Please sign in again.' });
        }

        // Hash the token before using it as a cache key so raw JWTs aren't stored in memory keys
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex').slice(0, 24);
        const verifiedUser = await authCache.getOrSet(
            `auth:${tokenHash}`,
            async () => {
                const { data: { user }, error } = await supabase.auth.getUser(token);
                if (error || !user) {
                    return { status: 401, reason: error?.message || 'Invalid or expired token' };
                }
                if (!(await isAllowedEmailOrAdmin(user))) {
                    return { status: 403, reason: 'Email domain not allowed' };
                }
                const adminUser = await isUserAdmin(user.id, token, user.email);
                if (!adminUser && !(await isStudentAllowedToLogin(user.email))) {
                    return { status: 403, reason: 'Student account is no longer active' };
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
            logPrivateError('AuthVerificationFailed', { status: verifiedUser.status, reason: verifiedUser.reason }, req);
            const authErrorMessage =
                verifiedUser.reason === 'Email domain not allowed'
                    ? 'Please sign in using your official college email address.'
                    : verifiedUser.reason === 'Student account is no longer active'
                      ? 'Your student account is inactive. Please contact an administrator.'
                      : 'Your session is invalid or has expired. Please sign in again.';
            return res.status(verifiedUser.status).json({
                success: false,
                error: authErrorMessage,
            });
        }

        req.user = verifiedUser.user;
        next();
    }
    catch (err) {
        logPrivateError('AuthMiddlewareError', err, req);
        return res.status(401).json({ success: false, error: 'Authentication failed. Please sign in again.' });
    }
};

// Middleware: requireAdmin (main admins only; library_admin is denied)
/**
 * Middleware that checks if the authenticated user has an admin role.
 * Must be used after requireAuth.
 */
export const requireAdmin = async (req, res, next) => {
    if (!req.user) {
        logPrivateError('AdminMissingUser', { reason: 'req.user not set' }, req);
        return res.status(401).json({ success: false, error: 'Please sign in to continue.' });
    }
    try {
        if (req.user?.isDbAdmin && req.user?.role === 'admin') {
            return next();
        }

        const allowed = await isUserAdmin(
            req.user.id,
            req.headers.authorization,
            req.user.email
        );
        if (!allowed) {
            logPrivateError('AdminAccessDenied', { userId: req.user.id }, req);
            return res.status(403).json({ success: false, error: 'Administrator access is required for this action.' });
        }
        req.user.role = 'admin';
        next();
    }
    catch (err) {
        logPrivateError('AdminCheckError', err, req);
        return res.status(403).json({ success: false, error: 'Unable to verify administrator permissions.' });
    }
};

// Middleware: requireLibraryAdmin (library_admin OR main admin)
/**
 * Middleware that allows dedicated Library Admins (library_admin)
 * and main Admins (admin) to manage library catalog & book requests.
 * Library Admins CANNOT pass requireAdmin for main /admin routes.
 */
export const requireLibraryAdmin = async (req, res, next) => {
    if (!req.user) {
        logPrivateError('LibraryAdminMissingUser', { reason: 'req.user not set' }, req);
        return res.status(401).json({ success: false, error: 'Please sign in to continue.' });
    }
    try {
        if (req.user?.isLibraryAdmin && req.user?.role === 'library_admin') {
            return next();
        }
        if (req.user?.isDbAdmin && req.user?.role === 'admin') {
            return next();
        }

        const allowed = await isUserAdmin(
            req.user.id,
            req.headers.authorization,
            req.user.email
        );
        if (!allowed) {
            logPrivateError('LibraryAdminAccessDenied', { userId: req.user.id }, req);
            return res.status(403).json({ success: false, error: 'Library administrator access is required for this action.' });
        }
        req.user.role = 'admin';
        next();
    }
    catch (err) {
        logPrivateError('LibraryAdminCheckError', err, req);
        return res.status(403).json({ success: false, error: 'Unable to verify library administrator permissions.' });
    }
};
