/**
 * Authentication Routes (`/api/auth`)
 *
 * Handles:
 * - Student email/password login (via Supabase Auth)
 * - Dedicated Main Admin login (via `verify_admin_login` RPC + HMAC JWT)
 * - Dedicated Library Admin login (via `verify_library_admin_login` RPC + HMAC JWT)
 * - Session verification & token refresh
 * - Role checks (`is-admin`, `is-library-admin`) & password resets
 *
 * Note: Public signup and Google OAuth are intentionally disabled.
 * Student accounts are created/imported by administrators.
 */

import { Router } from 'express';
import { getSupabaseAdminClient, supabase } from '../services/supabase.js';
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
  isAllowedEmailOrAdmin,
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
  if (!(await isAllowedEmailOrAdmin(user))) {
    return false;
  }
  const adminUser = await isUserAdmin(user.id, accessToken, user.email);
  return adminUser || (await isStudentAllowedToLogin(user.email));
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
      const activeStudent = await isStudentAllowedToLogin(data.user.email);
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
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.split(' ')[1]
      : null;
    const refreshToken = req.headers['x-refresh-token'] || null;

    if (!token && !refreshToken) {
      return res.json({ success: true, user: null, session: null });
    }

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

      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (!error && user) {
        if (!(await isAuthorizedSupabaseUser(user, token))) {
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
        if (!(await isAuthorizedSupabaseUser(refreshed.user, refreshed.session.access_token))) {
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

// Intentionally Disabled Endpoints

// POST /api/auth/signup - Disabled (admin creates student accounts)
router.post('/signup', (req, res) => {
  logPrivateError('AuthSignupDisabled', { reason: 'Public signup attempted' }, req);
  return res.status(403).json({
    success: false,
    error: 'Public signup is disabled. Please contact your college administrator to create an account.',
  });
});

// GET /api/auth/google - Disabled
router.get('/google', (req, res) => {
  logPrivateError('AuthGoogleDisabled', { reason: 'Google OAuth disabled' }, req);
  return res.status(403).json({
    success: false,
    error: 'Google sign-in is disabled. Please sign in with your college email and password.',
  });
});

// POST /api/auth/callback - Disabled
router.post('/callback', (req, res) => {
  logPrivateError('AuthCallbackDisabled', { reason: 'Google OAuth callback disabled' }, req);
  return res.status(403).json({
    success: false,
    error: 'OAuth callback is disabled. Please sign in with your college email and password.',
  });
});

export default router;
