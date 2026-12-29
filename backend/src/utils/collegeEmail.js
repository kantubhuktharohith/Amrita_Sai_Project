import {
  getSupabaseAdminClient,
  getSupabaseClient,
  supabase,
} from '../services/supabase.js';

export function getAllowedCollegeEmailDomain() {
  return (process.env.ALLOWED_COLLEGE_EMAIL_DOMAIN || 'amritasai.org.in')
    .trim()
    .toLowerCase()
    .replace(/^@+/, '');
}

export function getAllowedAdminEmails() {
  const rawAdminEmails = process.env.ALLOWED_ADMIN_EMAILS || '';
  return new Set(
    rawAdminEmails
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  );
}

// Legacy exports kept for compatibility (prefer the getter functions above on Cloudflare Workers)
export const ALLOWED_COLLEGE_EMAIL_DOMAIN = getAllowedCollegeEmailDomain();
export const ALLOWED_ADMIN_EMAILS = getAllowedAdminEmails();

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function isCollegeEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const domain = getAllowedCollegeEmailDomain();
  const collegeEmailRegex = new RegExp(`^[^@\\s]+@${escapeRegex(domain)}$`, 'i');
  return collegeEmailRegex.test(email.trim().toLowerCase());
}

export function getCollegeEmailErrorMessage() {
  return `Only college student emails (@${getAllowedCollegeEmailDomain()}) are allowed.`;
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
  return getAllowedAdminEmails().has(email.trim().toLowerCase());
}

export async function isAllowedEmailOrAdmin(user, accessToken = null) {
  if (!user) return false;
  if (isCollegeEmail(user.email)) return true;
  if (isAllowedAdminEmail(user.email)) return true;
  return isUserAdmin(user.id, accessToken, user.email);
}
