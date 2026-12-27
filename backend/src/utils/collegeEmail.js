import {
  getSupabaseAdminClient,
  getSupabaseClient,
  supabase,
} from '../services/supabase.js';

export const ALLOWED_COLLEGE_EMAIL_DOMAIN = (
  process.env.ALLOWED_COLLEGE_EMAIL_DOMAIN || 'amritasai.org.in'
)
  .trim()
  .toLowerCase()
  .replace(/^@+/, '');

const isProduction = process.env.NODE_ENV === 'production';
const rawAdminEmails =
  process.env.ALLOWED_ADMIN_EMAILS ??
  (isProduction ? '' : 'kantubhuktharohith@gmail.com,sanjeevchintala111@gmail.com');

export const ALLOWED_ADMIN_EMAILS = new Set(
  rawAdminEmails
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const COLLEGE_EMAIL_REGEX = new RegExp(
  `^[^@\\s]+@${escapeRegex(ALLOWED_COLLEGE_EMAIL_DOMAIN)}$`,
  'i'
);

export function isCollegeEmail(email) {
  if (!email || typeof email !== 'string') return false;
  return COLLEGE_EMAIL_REGEX.test(email.trim().toLowerCase());
}

export function getCollegeEmailErrorMessage() {
  return `Only college student emails (@${ALLOWED_COLLEGE_EMAIL_DOMAIN}) are allowed.`;
}

export async function isUserAdmin(userId, accessToken = null, email = null) {
  if (isAllowedAdminEmail(email)) return true;
  if (!userId) return false;
  try {
    const client =
      getSupabaseAdminClient() ||
      (accessToken ? getSupabaseClient(accessToken) : supabase);

    const { data, error } = await client
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .eq('role', 'admin')
      .maybeSingle();

    return !error && Boolean(data);
  } catch {
    return false;
  }
}

export function isAllowedAdminEmail(email) {
  if (!email || typeof email !== 'string') return false;
  return ALLOWED_ADMIN_EMAILS.has(email.trim().toLowerCase());
}

export async function isAllowedEmailOrAdmin(user, accessToken = null) {
  if (!user) return false;
  if (isCollegeEmail(user.email)) return true;
  if (isAllowedAdminEmail(user.email)) return true;
  return isUserAdmin(user.id, accessToken, user.email);
}
