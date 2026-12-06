import { Router } from 'express';
import { supabase, getSupabaseClient } from '../services/supabase.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();
const ACCESS_COOKIE = 'amrita_access_token';
const REFRESH_COOKIE = 'amrita_refresh_token';

function getCookieOptions(maxAgeMs, path = '/') {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path,
    maxAge: maxAgeMs,
  };
}

function setAuthCookies(res, session) {
  if (!session?.access_token) return;
  const expiresInMs = session.expires_in
    ? Number(session.expires_in) * 1000
    : 7 * 24 * 60 * 60 * 1000;
  res.cookie(ACCESS_COOKIE, session.access_token, getCookieOptions(expiresInMs, '/'));
  if (session.refresh_token) {
    res.cookie(
      REFRESH_COOKIE,
      session.refresh_token,
      getCookieOptions(30 * 24 * 60 * 60 * 1000, '/api/auth'),
    );
  }
}

function clearAuthCookies(res) {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie(ACCESS_COOKIE, { httpOnly: true, sameSite: 'lax', secure: isProd, path: '/' });
  res.clearCookie(REFRESH_COOKIE, { httpOnly: true, sameSite: 'lax', secure: isProd, path: '/api/auth' });
}

// POST /api/auth/signup - Register new user
router.post('/signup', async (req, res) => {
  try {
    const { email, password, fullName, department, year } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanFullName = fullName?.trim() || cleanEmail.split('@')[0];
    const cleanDept = department?.trim() || null;
    const cleanYear = year ? Number(year) : null;

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: cleanFullName,
          department: cleanDept || '',
          year: cleanYear ? String(cleanYear) : '',
        },
      },
    });

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    let user = data.user;
    let session = data.session;

    // If session is null, attempt instant sign in (works if auto-confirm is enabled)
    if (!session && user) {
      try {
        const signInRes = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInRes.data?.session) {
          session = signInRes.data.session;
          user = signInRes.data.user;
        }
      } catch (signInErr) {
        console.warn('Auto sign-in after signup skipped:', signInErr.message);
      }
    }

    // Upsert profile in public.profiles table
    if (user) {
      const client = session?.access_token
        ? getSupabaseClient(session.access_token)
        : supabase;

      try {
        await client.from('profiles').upsert(
          {
            user_id: user.id,
            full_name: cleanFullName,
            department: cleanDept,
            year: cleanYear,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );
      } catch (profileErr) {
        console.error('Profile creation error during signup:', profileErr);
      }
    }

    if (session) {
      setAuthCookies(res, session);
    }

    res.json({
      success: true,
      user,
      session,
      requiresEmailConfirmation: !session,
      message: session
        ? 'Account created and logged in successfully!'
        : 'Account created! Please check your email to confirm your account.',
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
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

    setAuthCookies(res, data.session);

    res.json({
      success: true,
      user: data.user,
      session: data.session,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/auth/google - Generate Google OAuth login URL
router.get('/google', async (req, res) => {
  try {
    const origin = req.headers.origin || req.headers.referer || process.env.CLIENT_URL || 'http://localhost:8081';
    let cleanOrigin = 'http://localhost:8081';
    try {
      const parsed = new URL(origin);
      cleanOrigin = `${parsed.protocol}//${parsed.host}`;
    } catch {
      cleanOrigin = process.env.CLIENT_URL || 'http://localhost:8081';
    }

    const redirectTo = req.query.redirectTo || `${cleanOrigin}/auth/callback`;

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    res.json({ success: true, url: data.url });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/auth/callback - Exchange OAuth code for session (PKCE flow)
router.post('/callback', async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, error: 'Code is required' });
    }

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    if (data.user) {
      const metadata = data.user.user_metadata || {};
      const fullName = metadata.full_name || metadata.name || data.user.email?.split('@')[0];
      const avatarUrl = metadata.avatar_url || metadata.picture || null;

      try {
        await supabase.from('profiles').upsert(
          {
            user_id: data.user.id,
            full_name: fullName,
            avatar_url: avatarUrl,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );
      } catch (profileErr) {
        console.warn('Profile upsert on OAuth callback:', profileErr.message);
      }
    }

    setAuthCookies(res, data.session);

    res.json({
      success: true,
      user: data.user,
      session: data.session,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/auth/logout - Logout user
router.post('/logout', (_req, res) => {
  clearAuthCookies(res);
  res.json({ success: true, message: 'Logged out successfully' });
});

// GET /api/auth/session - Verify session token and get user
router.get('/session', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.split(' ')[1]
      : null;
    const token = bearerToken || req.cookies?.[ACCESS_COOKIE] || null;
    if (!token) {
      return res.json({ success: true, user: null, session: null });
    }
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return res.json({ success: true, user: null, session: null });
    }

    res.json({
      success: true,
      user,
      session: {
        access_token: token,
        user,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/auth/is-admin - Check if current authenticated user is an admin
router.get('/is-admin', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', req.user.id)
      .eq('role', 'admin')
      .maybeSingle();

    if (error || !data) {
      return res.json({ success: true, isAdmin: false });
    }

    res.json({ success: true, isAdmin: true });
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
