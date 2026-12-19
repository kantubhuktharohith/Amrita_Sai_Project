import { Router } from 'express';
import { supabase, getSupabaseClient } from '../services/supabase.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  ALLOWED_COLLEGE_EMAIL_DOMAIN,
  getCollegeEmailErrorMessage,
  isAllowedEmailOrAdmin,
  isCollegeEmail,
  isUserAdmin,
} from '../utils/collegeEmail.js';
import { isStudentAllowedToLogin } from '../services/dbStore.js';

const router = Router();

// POST /api/auth/signup - Disabled (admin creates student accounts)
router.post('/signup', (_req, res) => {
  return res.status(403).json({
    success: false,
    error: 'Account creation is disabled. Please contact your admin to get an account.',
  });
});

// POST /api/auth/login - Login user with password
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    const allowed = await isAllowedEmailOrAdmin(data.user);
    if (!allowed) {
      return res.status(403).json({
        success: false,
        error: getCollegeEmailErrorMessage(),
      });
    }

    const adminUser = await isUserAdmin(
      data.user.id,
      data.session?.access_token,
      data.user.email,
    );
    if (!adminUser) {
      const activeStudent = await isStudentAllowedToLogin(data.user.email);
      if (!activeStudent) {
        return res.status(403).json({
          success: false,
          error: 'Your student account has been removed. Please contact your admin.',
        });
      }
    }

    res.json({
      success: true,
      user: data.user,
      session: data.session,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

async function ensureOAuthProfile(user, accessToken) {
  if (!user?.id) return;
  const metadata = user.user_metadata || {};
  const fullName = metadata.full_name || metadata.name || user.email?.split('@')[0] || 'Student';
  const avatarUrl = metadata.avatar_url || metadata.picture || null;
  const client = accessToken ? getSupabaseClient(accessToken) : supabase;

  try {
    const { data: existing } = await client
      .from('profiles')
      .select('user_id, full_name, avatar_url')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!existing) {
      await client.from('profiles').insert({
        user_id: user.id,
        full_name: fullName,
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString(),
      });
      return;
    }

    const patch = {};
    if (!existing.full_name && fullName) patch.full_name = fullName;
    if (!existing.avatar_url && avatarUrl) patch.avatar_url = avatarUrl;
    if (Object.keys(patch).length > 0) {
      patch.updated_at = new Date().toISOString();
      await client.from('profiles').update(patch).eq('user_id', user.id);
    }
  } catch (profileErr) {
    console.warn('Profile sync on OAuth callback:', profileErr.message);
  }
}

// GET /api/auth/google - Disabled
router.get('/google', (_req, res) => {
  return res.status(403).json({
    success: false,
    error: 'Google Sign-In is disabled. Please sign in with your college email and password.',
  });
});

// POST /api/auth/callback - Disabled
router.post('/callback', (_req, res) => {
  return res.status(403).json({
    success: false,
    error: 'Google Sign-In is disabled. Please sign in with your college email and password.',
  });
});

// POST /api/auth/logout - Logout user
router.post('/logout', (_req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
});

// GET /api/auth/session - Verify session token and refresh if expired
router.get('/session', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.split(' ')[1]
      : null;
    const token = bearerToken || null;
    const refreshToken = req.headers['x-refresh-token'] || null;

    if (!token && !refreshToken) {
      return res.json({ success: true, user: null, session: null });
    }

    if (token) {
      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (!error && user) {
        if (!(await isAllowedEmailOrAdmin(user))) {
          return res.json({ success: true, user: null, session: null });
        }
        const adminUser = await isUserAdmin(user.id, token, user.email);
        if (!adminUser && !(await isStudentAllowedToLogin(user.email))) {
          return res.json({ success: true, user: null, session: null });
        }
        return res.json({
          success: true,
          user,
          session: {
            access_token: token,
            ...(refreshToken ? { refresh_token: refreshToken } : {}),
            user,
          },
        });
      }
    }

    if (refreshToken) {
      const { data: refreshed, error: refreshErr } = await supabase.auth.refreshSession({
        refresh_token: refreshToken,
      });
      if (!refreshErr && refreshed?.session && refreshed?.user) {
        if (!(await isAllowedEmailOrAdmin(refreshed.user))) {
          return res.json({ success: true, user: null, session: null });
        }
        const adminUser = await isUserAdmin(
          refreshed.user.id,
          refreshed.session.access_token,
          refreshed.user.email,
        );
        if (!adminUser && !(await isStudentAllowedToLogin(refreshed.user.email))) {
          return res.json({ success: true, user: null, session: null });
        }
        return res.json({
          success: true,
          user: refreshed.user,
          session: refreshed.session,
        });
      }
    }

    return res.json({ success: true, user: null, session: null });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/auth/is-admin - Check if current authenticated user is an admin
router.get('/is-admin', requireAuth, async (req, res) => {
  try {
    const isAdmin = await isUserAdmin(
      req.user.id,
      req.headers.authorization,
      req.user.email
    );
    res.json({ success: true, isAdmin });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/auth/reset-password - Request password reset email
router.post('/reset-password', async (req, res) => {
  try {
    const { email, redirectTo } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: redirectTo || undefined,
    });

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    res.json({ success: true, message: 'Password reset link sent' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
