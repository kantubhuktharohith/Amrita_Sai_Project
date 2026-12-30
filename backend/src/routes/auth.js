/**
 * Authentication Routes (`/api/auth`)
 *
 * Handles:
 * - Student email/password login & signup (via Supabase Auth)
 * - Google OAuth sign-in / sign-up restricted to college domain (`GET /google`, `POST /callback`)
 * - Dedicated Main Admin login (via `verify_admin_login` RPC + HMAC JWT)
 * - Dedicated Library Admin login (via `verify_library_admin_login` RPC + HMAC JWT)
 * - Session verification & token refresh
 * - Role checks (`is-admin`, `is-library-admin`) & password resets
 */

import { Router } from 'express';
import {
  createEphemeralSupabaseClient,
  getSupabaseAdminClient,
  getSupabaseClient,
  supabase,
} from '../services/supabase.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  buildAdminUserObject,
  buildLibraryAdminUserObject,
  signAdminToken,
  signLibraryAdminToken,
  verifyAdminToken,
  verifyLibraryAdminToken,
} from '../utils/adminAuth.js';
import {
  getAllowedCollegeEmailDomain,
  getCollegeEmailErrorMessage,
  isAllowedEmailOrAdmin,
  isCollegeEmail,
  isUserAdmin,
} from '../utils/collegeEmail.js';
import { isStudentAllowedToLogin } from '../services/dbStore.js';
import {
  logPrivateError,
  sendGenericError,
} from '../utils/errorHandler.js';

const router = Router();

// Internal Helpers

/** Detects transient network or Supabase outage errors so we can return 503. */
function isNetworkOrServiceError(error) {
  if (!error) return false;
  if (error.name === 'AuthRetryableFetchError') return true;
  if (typeof error.status === 'number' && (error.status === 0 || error.status >= 500)) {
    return true;
  }
  const msg = String(error.message || '');
  if (
    /fetch failed|failed to fetch|networkerror|network request failed|econnrefused|econnreset|enotfound|etimedout|eai_again|socket hang up|timeout|service unavailable|bad gateway/i.test(
      msg
    )
  ) {
    return true;
  }
  const code = String(error.code || error.cause?.code || '').toUpperCase();
  return ['ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'ETIMEDOUT', 'EAI_AGAIN'].includes(code);
}

/**
 * Shared check for Supabase users during session restore/refresh.
 * Verifies allowed email domain and ensures non-admin students are still active.
 */
async function isAuthorizedSupabaseUser(user, accessToken) {
  if (!(await isAllowedEmailOrAdmin(user, accessToken))) {
    return false;
  }
  const adminUser = await isUserAdmin(user.id, accessToken, user.email);
  return adminUser || (await isStudentAllowedToLogin(user.email, accessToken));
}

/**
 * Ensures a row exists in `public.profiles` for a newly signed-in/signed-up student.
 * Acts as a safety net alongside the `on_auth_user_created` database trigger.
 */
async function ensureStudentProfile(user, extra = {}) {
  if (!user?.id || !user?.email) return;
  const adminClient = getSupabaseAdminClient();
  const profileClient =
    adminClient || (extra.accessToken ? getSupabaseClient(extra.accessToken) : null);
  if (!profileClient) return;

  const meta = user.user_metadata || {};
  const fullName =
    String(extra.fullName || meta.full_name || meta.name || user.email.split('@')[0] || 'Student').trim();
  const avatarUrl = String(meta.avatar_url || meta.picture || '').trim();
  const department = extra.department || meta.department || null;
  const parsedYear = extra.year ?? meta.year;
  const year = parsedYear !== undefined && parsedYear !== null && parsedYear !== '' && Number.isFinite(Number(parsedYear))
    ? Number(parsedYear)
    : null;

  try {
    const { data: existing, error: selectError } = await profileClient
      .from('profiles')
      .select('id, full_name, avatar_url, department, year')
      .eq('user_id', user.id)
      .maybeSingle();

    if (selectError) {
      console.warn('[auth] ensureStudentProfile select warning:', selectError.message);
    }

    if (!existing) {
      const { error: upsertError } = await profileClient.from('profiles').upsert(
        {
          user_id: user.id,
          email: user.email.trim().toLowerCase(),
          full_name: fullName,
          avatar_url: avatarUrl,
          department,
          year,
        },
        { onConflict: 'user_id' }
      );
      if (upsertError) {
        console.warn('[auth] ensureStudentProfile upsert warning:', upsertError.message);
      }
    } else if (!existing.full_name || (!existing.avatar_url && avatarUrl)) {
      const { error: updateError } = await profileClient
        .from('profiles')
        .update({
          full_name: existing.full_name || fullName,
          avatar_url: existing.avatar_url || avatarUrl,
        })
        .eq('user_id', user.id);
      if (updateError) {
        console.warn('[auth] ensureStudentProfile update warning:', updateError.message);
      }
    }

    // Best-effort tracking of auth provider & last login time (requires updated schema columns)
    const provider = String(extra.authProvider || user.app_metadata?.provider || 'email').trim();
    try {
      await profileClient
        .from('profiles')
        .update({
          auth_provider: provider,
          last_login_at: new Date().toISOString(),
        })
        .eq('user_id', user.id);
    } catch {
      // Ignore if optional columns have not been migrated yet
    }
  } catch (err) {
    console.warn('[auth] ensureStudentProfile warning:', err.message);
  }
}

/**
 * Shared login handler for both Main Admins and Library Admins.
 * Only the RPC name, token/user builders, and log/error labels differ.
 */
async function handleScopedAdminLogin(req, res, config) {
  const {
    rpcName,
    signToken,
    buildUser,
    logPrefix,
    label,
    lowerLabel,
  } = config;

  try {
    const rawIdentifier = req.body?.identifier ?? req.body?.email ?? '';
    const identifier = String(rawIdentifier).trim().toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      logPrivateError(`${logPrefix}MissingFields`, { hasIdentifier: Boolean(identifier), hasPassword: Boolean(password) }, req);
      return res.status(400).json({ success: false, error: `Please enter both your ${lowerLabel} ID/email and password.` });
    }

    const adminClient = getSupabaseAdminClient();
    if (!adminClient) {
      logPrivateError(`${logPrefix}NoServiceClient`, { reason: 'SUPABASE_SERVICE_ROLE_KEY not configured' }, req);
      return res.status(500).json({ success: false, error: `${label} login is currently unavailable. Please contact support.` });
    }

    const { data, error } = await adminClient.rpc(rpcName, {
      p_identifier: identifier,
      p_password: password,
    });

    if (error) {
      logPrivateError(`${logPrefix}RpcError`, error, req);
      return res.status(500).json({ success: false, error: `Unable to verify ${lowerLabel} credentials right now. Please try again.` });
    }

    const adminRow = Array.isArray(data) ? data[0] : data;
    if (!adminRow?.id) {
      logPrivateError(`${logPrefix}InvalidCredentials`, { identifier }, req);
      return res.status(401).json({ success: false, error: `Invalid ${lowerLabel} credentials.` });
    }

    const token = signToken(adminRow);
    const userObject = buildUser({
      sub: adminRow.id,
      email: adminRow.email,
      admin_id: adminRow.admin_id,
      full_name: adminRow.full_name,
    });

    return res.json({
      success: true,
      user: userObject,
      admin: userObject,
      session: {
        access_token: token,
        user: userObject,
      },
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: `${logPrefix}Exception`,
      status: 500,
      req,
      message: `Unable to complete ${lowerLabel} sign in. Please try again.`,
    });
  }
}

/** Validates that a password-reset redirect URL points to an allowed origin. */
function getSafeRedirectUrl(redirectTo) {
  if (!redirectTo || typeof redirectTo !== 'string') return undefined;
  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:8080').trim();
  const isProduction = process.env.NODE_ENV === 'production';
  const allowedOrigins = new Set(
    (isProduction
      ? [clientUrl]
      : [clientUrl, 'http://localhost:8080', 'http://127.0.0.1:8080', 'http://localhost:5173']
    )
      .map((u) => {
        try {
          return new URL(u).origin;
        } catch {
          return null;
        }
      })
      .filter(Boolean)
  );
  try {
    const parsed = new URL(redirectTo);
    if (allowedOrigins.has(parsed.origin)) {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

// Student Login & Admin Logins

// POST /api/auth/login - Login user with password
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      logPrivateError('AuthLoginMissingFields', { hasEmail: Boolean(email), hasPassword: Boolean(password) }, req);
      return res.status(400).json({ success: false, error: 'Please enter both your email address and password.' });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      logPrivateError('AuthLoginFailed', error, req);
      if (isNetworkOrServiceError(error)) {
        return res.status(503).json({
          success: false,
          error: 'Unable to reach the authentication server. Please check your internet connection and try again.',
        });
      }
      if (/email not confirmed/i.test(String(error.message || ''))) {
        return res.status(401).json({
          success: false,
          error: 'Please verify your email address before signing in. Check your college inbox for the confirmation link.',
        });
      }
      const adminClient = getSupabaseAdminClient();
      if (adminClient) {
        try {
          const { data: profile } = await adminClient
            .from('profiles')
            .select('auth_provider')
            .ilike('email', email.trim().toLowerCase())
            .maybeSingle();
          if (profile?.auth_provider === 'google') {
            return res.status(401).json({
              success: false,
              error: "This account was created with Google. Please click 'Continue with Google' to sign in.",
            });
          }
        } catch {
          // Ignore lookup errors and return standard invalid credentials message
        }
      }
      return res.status(401).json({ success: false, error: 'Invalid email or password. Please check your credentials and try again.' });
    }

    const allowed = await isAllowedEmailOrAdmin(data.user);
    if (!allowed) {
      logPrivateError('AuthLoginDisallowedEmail', { email: data.user?.email }, req);
      return res.status(403).json({
        success: false,
        error: 'Please sign in using your official college email address.',
      });
    }

    const adminUser = await isUserAdmin(
      data.user.id,
      data.session?.access_token,
      data.user.email,
    );
    if (!adminUser) {
      await ensureStudentProfile(data.user, {
        authProvider: 'email',
        accessToken: data.session?.access_token,
      });
      const activeStudent = await isStudentAllowedToLogin(
        data.user.email,
        data.session?.access_token,
      );
      if (!activeStudent) {
        logPrivateError('AuthLoginRemovedStudent', { email: data.user?.email }, req);
        return res.status(403).json({
          success: false,
          error: 'Your student account is inactive or not registered. Please contact an administrator.',
        });
      }
    }

    res.json({
      success: true,
      user: data.user,
      session: data.session,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: 'AuthLoginException',
      status: 500,
      req,
      message: 'Unable to sign in right now. Please try again in a moment.',
    });
  }
});

// POST /api/auth/admin-login - Dedicated admin login via public.admin_accounts table
router.post('/admin-login', (req, res) =>
  handleScopedAdminLogin(req, res, {
    rpcName: 'verify_admin_login',
    signToken: signAdminToken,
    buildUser: buildAdminUserObject,
    logPrefix: 'AdminLogin',
    label: 'Admin',
    lowerLabel: 'admin',
  }),
);

// POST /api/auth/library-admin-login - Dedicated Library Admin login
router.post('/library-admin-login', (req, res) =>
  handleScopedAdminLogin(req, res, {
    rpcName: 'verify_library_admin_login',
    signToken: signLibraryAdminToken,
    buildUser: buildLibraryAdminUserObject,
    logPrefix: 'LibraryAdminLogin',
    label: 'Library admin',
    lowerLabel: 'library admin',
  }),
);

// Session, Role Checks & Password Reset

// POST /api/auth/logout - Stateless logout (client clears localStorage token)
router.post('/logout', (_req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
});

// GET /api/auth/session - Verify session token and refresh if expired
router.get('/session', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.split(' ')[1]
      : null;
    const refreshToken = req.headers['x-refresh-token'] || null;

    if (!token && !refreshToken) {
      return res.json({ success: true, user: null, session: null, reason: 'missing_token' });
    }

    const authClient = createEphemeralSupabaseClient();

    if (token) {
      const adminPayload = verifyAdminToken(token);
      if (adminPayload) {
        const adminUser = buildAdminUserObject(adminPayload);
        return res.json({
          success: true,
          user: adminUser,
          session: { access_token: token, user: adminUser },
        });
      }

      const libAdminPayload = verifyLibraryAdminToken(token);
      if (libAdminPayload) {
        const libAdminUser = buildLibraryAdminUserObject(libAdminPayload);
        return res.json({
          success: true,
          user: libAdminUser,
          session: { access_token: token, user: libAdminUser },
        });
      }

      const { data: { user }, error } = await authClient.auth.getUser(token);
      if (!error && user) {
        if (!(await isAuthorizedSupabaseUser(user, token))) {
          logPrivateError('AuthSessionUnauthorized', { email: user.email }, req);
          return res.json({ success: true, user: null, session: null, reason: 'unauthorized_user' });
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
      if (error) {
        logPrivateError('AuthSessionGetUserFailed', { message: error.message, status: error.status }, req);
      }
    }

    if (refreshToken) {
      const { data: refreshed, error: refreshErr } = await authClient.auth.refreshSession({
        refresh_token: refreshToken,
      });
      if (!refreshErr && refreshed?.session && refreshed?.user) {
        if (!(await isAuthorizedSupabaseUser(refreshed.user, refreshed.session.access_token))) {
          logPrivateError('AuthSessionRefreshUnauthorized', { email: refreshed.user.email }, req);
          return res.json({ success: true, user: null, session: null, reason: 'unauthorized_user' });
        }
        return res.json({
          success: true,
          user: refreshed.user,
          session: refreshed.session,
        });
      }
      if (refreshErr) {
        logPrivateError('AuthSessionRefreshFailed', { message: refreshErr.message, status: refreshErr.status }, req);
      }
    }

    return res.json({ success: true, user: null, session: null, reason: 'invalid_token' });
  } catch (error) {
    return sendGenericError(res, error, { context: 'AuthSessionError', status: 500, req });
  }
});

// GET /api/auth/is-admin - Check if current authenticated user is a main admin
router.get('/is-admin', requireAuth, async (req, res) => {
  try {
    if (req.user?.isDbAdmin && req.user?.role === 'admin') {
      return res.json({ success: true, isAdmin: true });
    }
    if (req.user?.isLibraryAdmin) {
      return res.json({ success: true, isAdmin: false });
    }
    const isAdmin = await isUserAdmin(
      req.user.id,
      req.headers.authorization,
      req.user.email
    );
    res.json({ success: true, isAdmin });
  } catch (error) {
    return sendGenericError(res, error, { context: 'AuthIsAdminError', status: 500, req });
  }
});

// GET /api/auth/is-library-admin - Check if current user is a dedicated library admin
router.get('/is-library-admin', requireAuth, async (req, res) => {
  try {
    const isLibraryAdmin = Boolean(
      req.user?.isLibraryAdmin && req.user?.role === 'library_admin'
    );
    res.json({ success: true, isLibraryAdmin });
  } catch (error) {
    return sendGenericError(res, error, { context: 'AuthIsLibraryAdminError', status: 500, req });
  }
});

// POST /api/auth/reset-password - Request password reset email
router.post('/reset-password', async (req, res) => {
  try {
    const { email, redirectTo } = req.body;
    if (!email || typeof email !== 'string' || !email.trim()) {
      logPrivateError('AuthResetPasswordMissingEmail', { reason: 'Email missing' }, req);
      return res.status(400).json({ success: false, error: 'Please enter your email address.' });
    }

    const safeRedirectTo = getSafeRedirectUrl(redirectTo);
    if (redirectTo && !safeRedirectTo) {
      logPrivateError('AuthResetPasswordRejectedRedirect', { redirectTo }, req);
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: safeRedirectTo,
    });

    if (error) {
      // Log privately and return generic success to prevent account enumeration
      logPrivateError('AuthResetPasswordFailed', error, req);
    }

    res.json({ success: true, message: 'If the account exists, a password reset link has been sent.' });
  } catch (error) {
    return sendGenericError(res, error, { context: 'AuthResetPasswordException', status: 500, req });
  }
});

// Public Signup & Google OAuth (College Domain Restricted)

// POST /api/auth/signup - Create a new student account with @amritasai.org.in email
router.post('/signup', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const fullName = String(req.body?.fullName || '').trim();
    const department = req.body?.department ? String(req.body.department).trim() : null;
    const rawYear = req.body?.year;
    const year = rawYear !== undefined && rawYear !== null && rawYear !== '' && Number.isFinite(Number(rawYear))
      ? Number(rawYear)
      : null;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Please enter both your college email and password.',
      });
    }

    if (!isCollegeEmail(email)) {
      return res.status(403).json({
        success: false,
        error: getCollegeEmailErrorMessage(),
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 6 characters long.',
      });
    }

    const client = createEphemeralSupabaseClient();
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName || email.split('@')[0],
          ...(department ? { department } : {}),
          ...(year ? { year } : {}),
        },
      },
    });

    if (error) {
      logPrivateError('AuthSignupFailed', error, req);
      if (isNetworkOrServiceError(error)) {
        return res.status(503).json({
          success: false,
          error: 'Unable to reach the authentication server. Please try again.',
        });
      }
      return res.status(400).json({
        success: false,
        error: error.message || 'Unable to create account. Please try again.',
      });
    }

    // Supabase returns a fake user with empty identities when the email is already registered
    if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return res.status(409).json({
        success: false,
        error: 'An account with this email already exists. Please sign in instead.',
      });
    }

    if (data?.user) {
      await ensureStudentProfile(data.user, { fullName, department, year });
    }

    return res.json({
      success: true,
      user: data?.user || null,
      session: data?.session || null,
      message: data?.session
        ? 'Account created successfully!'
        : 'Account created! Please check your college email to verify your account before signing in.',
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: 'AuthSignupException',
      status: 500,
      req,
      message: 'Unable to create account right now. Please try again.',
    });
  }
});

// GET /api/auth/google - Start Google OAuth flow (restricted to college domain)
router.get('/google', async (req, res) => {
  try {
    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:8080').trim().replace(/\/$/, '');
    const requestedRedirect = typeof req.query.redirectTo === 'string' ? req.query.redirectTo : '';
    const safeRedirectTo = getSafeRedirectUrl(requestedRedirect) || `${clientUrl}/auth/callback`;

    const client = createEphemeralSupabaseClient();
    const { data, error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: safeRedirectTo,
        skipBrowserRedirect: true,
        queryParams: {
          hd: getAllowedCollegeEmailDomain(),
          prompt: 'select_account',
        },
      },
    });

    if (error || !data?.url) {
      logPrivateError('AuthGoogleUrlFailed', error || { reason: 'No OAuth URL returned' }, req);
      return res.status(500).json({
        success: false,
        error: 'Google sign-in is currently unavailable. Please check Supabase Google provider settings.',
      });
    }

    return res.json({
      success: true,
      url: data.url,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: 'AuthGoogleException',
      status: 500,
      req,
      message: 'Unable to start Google sign-in right now.',
    });
  }
});

// POST /api/auth/callback - Finalize Google OAuth session & enforce college domain
router.post('/callback', async (req, res) => {
  try {
    const { code, access_token: rawAccessToken, refresh_token: rawRefreshToken, expires_in } = req.body || {};
    const client = createEphemeralSupabaseClient();

    let user = null;
    let session = null;

    if (typeof code === 'string' && code.trim()) {
      const { data, error } = await client.auth.exchangeCodeForSession(code.trim());
      if (error || !data?.session || !data?.user) {
        logPrivateError('AuthCallbackCodeFailed', error || { reason: 'Missing session from code exchange' }, req);
        return res.status(401).json({
          success: false,
          error: 'Google sign-in failed or expired. Please try again.',
        });
      }
      user = data.user;
      session = data.session;
    } else if (typeof rawAccessToken === 'string' && rawAccessToken.trim()) {
      const accessToken = rawAccessToken.trim();
      const { data, error } = await client.auth.getUser(accessToken);
      if (error || !data?.user) {
        logPrivateError('AuthCallbackTokenFailed', error || { reason: 'Invalid OAuth access token' }, req);
        return res.status(401).json({
          success: false,
          error: 'Google sign-in token is invalid or expired. Please try again.',
        });
      }
      user = data.user;
      session = {
        access_token: accessToken,
        ...(typeof rawRefreshToken === 'string' && rawRefreshToken.trim()
          ? { refresh_token: rawRefreshToken.trim() }
          : {}),
        ...(expires_in ? { expires_in: Number(expires_in) } : {}),
        user,
      };
    } else {
      return res.status(400).json({
        success: false,
        error: 'Missing OAuth credentials. Please try signing in with Google again.',
      });
    }

    const allowed = await isAllowedEmailOrAdmin(user, session.access_token);
    if (!allowed) {
      logPrivateError('AuthCallbackDisallowedEmail', { email: user?.email }, req);
      const adminClient = getSupabaseAdminClient();
      if (adminClient && user?.id) {
        try {
          await adminClient.auth.admin.deleteUser(user.id);
        } catch (delErr) {
          logPrivateError('AuthCallbackDeleteDisallowedWarning', delErr, req);
        }
      }
      return res.status(403).json({
        success: false,
        error: getCollegeEmailErrorMessage(),
      });
    }

    const adminUser = await isUserAdmin(user.id, session.access_token, user.email);
    if (!adminUser) {
      await ensureStudentProfile(user, {
        authProvider: user.app_metadata?.provider || 'google',
        accessToken: session.access_token,
      });
      const activeStudent = await isStudentAllowedToLogin(
        user.email,
        session.access_token,
      );
      if (!activeStudent) {
        logPrivateError('AuthCallbackProfileUnavailable', { email: user?.email }, req);
        return res.status(403).json({
          success: false,
          error: 'Unable to activate your student profile. Please contact an administrator.',
        });
      }
    }

    return res.json({
      success: true,
      user,
      session,
    });
  } catch (error) {
    return sendGenericError(res, error, {
      context: 'AuthCallbackException',
      status: 500,
      req,
      message: 'Unable to complete Google sign-in right now.',
    });
  }
});

export default router;
