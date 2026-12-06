import { supabase } from '../services/supabase.js';
/**
 * Middleware that requires a valid Supabase JWT.
 * Returns 401 if token is missing or invalid.
 */
export const requireAuth = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.split(' ')[1]
        : null;
    const token = bearerToken || req.cookies?.amrita_access_token || null;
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
        const { data, error } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', req.user.id)
            .eq('role', 'admin')
            .maybeSingle();
        if (error || !data) {
            return res.status(403).json({ success: false, error: 'Admin access required' });
        }
        req.user.role = 'admin';
        next();
    }
    catch {
        return res.status(403).json({ success: false, error: 'Admin check failed' });
    }
};
