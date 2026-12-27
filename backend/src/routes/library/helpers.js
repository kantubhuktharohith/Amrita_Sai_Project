import crypto from "node:crypto";
import { getSupabaseAdminClient, supabase } from "../../services/supabase.js";
import { appCache } from "../../utils/cache.js";

export function normalizeHeader(key) {
  return String(key || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function cleanAccession(val) {
  return String(val ?? "")
    .trim()
    .replace(/^['"]+|['"]+$/g, "")
    .trim();
}

export function getBooksReadClient() {
  return getSupabaseAdminClient() || supabase;
}

export function getBooksAdminClient() {
  const adminClient = getSupabaseAdminClient();
  if (!adminClient) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is required for college books write operations.",
    );
  }
  return adminClient;
}

export function generatePickupCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return `LIB-${code}`;
}

export function addDaysISO(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function isMissingColumnError(err) {
  return /column .* does not exist/i.test(String(err?.message || ""));
}

export async function restoreBookCopy(adminClient, bookId) {
  // Prefer atomic SQL RPC to avoid lost updates under concurrency
  const { error: rpcErr } = await adminClient.rpc("restore_book_copy_atomic", {
    p_book_id: bookId,
  });
  if (!rpcErr) {
    appCache.invalidatePrefix("college_books:list:");
    return;
  }

  const { data: book } = await adminClient
    .from("college_books")
    .select("id, total_copies, available_copies")
    .eq("id", bookId)
    .maybeSingle();

  if (book && book.available_copies !== undefined && book.available_copies !== null) {
    const total = Math.max(Number(book.total_copies || 1), 1);
    const nextAvail = Math.min(Number(book.available_copies) + 1, total);
    await adminClient
      .from("college_books")
      .update({ available_copies: nextAvail })
      .eq("id", book.id);
    appCache.invalidatePrefix("college_books:list:");
  }
}
