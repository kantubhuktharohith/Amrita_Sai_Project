import {
  supabase,
  getSupabaseAdminClient,
  getSupabaseClient,
} from "../services/supabase.js";
import { isUserAdmin } from "../utils/collegeEmail.js";
import { logPrivateError } from "../utils/errorHandler.js";

export function sanitizeSearchTerm(value) {
  if (typeof value !== "string") return "";
  return value
    .replace(/[,()"'\\*%_]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

export function normalizeFileType(fileType) {
  const raw = String(fileType || "pdf").toLowerCase();
  if (["pdf", "image", "doc"].includes(raw)) return raw;
  if (["png", "jpg", "jpeg", "gif", "webp"].includes(raw)) return "image";
  return "doc";
}

export async function resolveOptionalCaller(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);
    if (error || !user) return null;
    return { id: user.id, email: user.email, authHeader };
  } catch {
    return null;
  }
}

export function getWriteClient(req) {
  if (req.user?.isDbAdmin && req.user?.role === "admin") {
    const adminClient = getSupabaseAdminClient();
    if (!adminClient) {
      throw new Error(
        "SUPABASE_SERVICE_ROLE_KEY is required for DB admin write operations.",
      );
    }
    return adminClient;
  }
  return getSupabaseClient(req.headers.authorization);
}

export async function checkOwnerOrAdmin(req, ownerId) {
  const isDbAdmin = Boolean(req.user?.isDbAdmin && req.user?.role === "admin");
  if (isDbAdmin) {
    return { allowed: true, isAdmin: true, isDbAdmin: true };
  }
  if (ownerId === req.user.id) {
    return { allowed: true, isAdmin: false, isDbAdmin: false };
  }
  const isAdmin = await isUserAdmin(
    req.user.id,
    req.headers.authorization,
    req.user.email,
  );
  return { allowed: isAdmin, isAdmin, isDbAdmin: false };
}

export async function incrementResourceDownloads({
  table,
  id,
  notFoundContext,
  req,
}) {
  const client = getSupabaseAdminClient() || supabase;

  const { data: rpcCount, error: rpcErr } = await client.rpc(
    "increment_resource_downloads",
    { p_table: table, p_id: id },
  );

  if (!rpcErr && typeof rpcCount === "number") {
    return rpcCount;
  }
  if (!rpcErr && rpcCount === null) {
    logPrivateError(notFoundContext, { id }, req);
    return null;
  }

  // Fallback if the atomic RPC migration hasn't been applied yet
  const { data: row, error: fetchErr } = await client
    .from(table)
    .select("downloads, status")
    .eq("id", id)
    .single();

  if (fetchErr || !row || row.status !== "approved") {
    logPrivateError(notFoundContext, { id, fetchErr }, req);
    return null;
  }

  const nextCount = (row.downloads || 0) + 1;
  const { error: updateErr } = await client
    .from(table)
    .update({ downloads: nextCount })
    .eq("id", id);

  if (updateErr) throw updateErr;
  return nextCount;
}
