import crypto from 'node:crypto';

const ADMIN_TOKEN_TTL_SECONDS = 12 * 60 * 60; // 12 hours

function getAdminSigningKey() {
  const secret =
    process.env.ADMIN_JWT_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.JWT_SECRET;

  if (!secret) {
    throw new Error(
      'Missing ADMIN_JWT_SECRET or SUPABASE_SERVICE_ROLE_KEY for admin token signing.'
    );
  }

  return crypto
    .createHash('sha256')
    .update(`campusorbit-admin-jwt:${secret}`)
    .digest();
}

function base64UrlEncode(value) {
  const buf = Buffer.isBuffer(value) ? value : Buffer.from(String(value), 'utf8');
  return buf.toString('base64url');
}

function base64UrlDecodeJson(segment) {
  return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8'));
}

export function signAdminToken(admin) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: admin.id,
      email: admin.email,
      admin_id: admin.admin_id || null,
      full_name: admin.full_name || 'Administrator',
      role: 'admin',
      typ: 'admin_db',
      iat: now,
      exp: now + ADMIN_TOKEN_TTL_SECONDS,
    })
  );

  const signingInput = `${header}.${payload}`;
  const signature = crypto
    .createHmac('sha256', getAdminSigningKey())
    .update(signingInput)
    .digest('base64url');

  return `${signingInput}.${signature}`;
}

export function verifyAdminToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const [headerB64, payloadB64, sigB64] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getAdminSigningKey())
      .update(`${headerB64}.${payloadB64}`)
      .digest();
    const providedSig = Buffer.from(sigB64, 'base64url');

    if (
      expectedSig.length !== providedSig.length ||
      !crypto.timingSafeEqual(expectedSig, providedSig)
    ) {
      return null;
    }

    const payload = base64UrlDecodeJson(payloadB64);
    if (payload?.typ !== 'admin_db' || payload?.role !== 'admin') {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== 'number' || payload.exp <= now) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function buildAdminUserObject(payload) {
  return {
    id: payload.sub,
    email: payload.email,
    admin_id: payload.admin_id || null,
    full_name: payload.full_name || 'Administrator',
    role: 'admin',
    isDbAdmin: true,
    user_metadata: {
      full_name: payload.full_name || 'Administrator',
      admin_id: payload.admin_id || null,
      role: 'admin',
    },
  };
}

/**
 * Resolves a valid auth.users UUID when a DB admin inserts into tables
 * whose user_id column references auth.users(id) (e.g., notes, exam_papers).
 */
export async function resolveAuthUserIdForInsert(adminClient, req) {
  if (!req.user?.isDbAdmin) {
    return req.user.id;
  }

  const email = String(req.user.email || '').trim().toLowerCase();

  // 1. Check profiles table by email (fast single query)
  if (email) {
    const { data: profile } = await adminClient
      .from('profiles')
      .select('user_id')
      .ilike('email', email)
      .limit(1)
      .maybeSingle();
    if (profile?.user_id) {
      return profile.user_id;
    }
  }

  // 2. Check auth.users directly via Admin API for the admin's email
  if (email && adminClient?.auth?.admin?.listUsers) {
    const { data: listData } = await adminClient.auth.admin.listUsers({
      perPage: 200,
    });
    const matched = listData?.users?.find(
      (u) => String(u.email || '').trim().toLowerCase() === email
    );
    if (matched?.id) {
      return matched.id;
    }
  }

  // 3. Fallback to an existing admin user_id in user_roles (if present)
  const { data: existingAdminRole } = await adminClient
    .from('user_roles')
    .select('user_id')
    .eq('role', 'admin')
    .limit(1)
    .maybeSingle();
  if (existingAdminRole?.user_id) {
    return existingAdminRole.user_id;
  }

  return req.user.id;
}
