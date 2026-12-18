import { supabase } from '../services/supabase.js';
import {
    getCollegeEmailErrorMessage,
    isAllowedEmailOrAdmin,
    isUserAdmin,
} from '../utils/collegeEmail.js';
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
        const { data: { user }, error } = await supabase.auth.getUser(token);
        if (error || !user) {
            req.resume();
            return res.status(401).json({ success: false, error: 'Invalid or expired token' });
        }
        if (!(await isAllowedEmailOrAdmin(user))) {
            req.resume();
            return res.status(403).json({
                success: false,
                error: getCollegeEmailErrorMessage(),
            });
        }
        req.user = {
            id: user.id,
            email: user.email,
        };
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
