import { getSupabaseAdminClient, getSupabaseClient, supabase } from './supabase.js';

const ALLOWED_BUCKETS = new Set(['notes', 'exam-papers', 'avatars']);

/**
 * Return current Supabase Storage configuration from environment variables.
 */
export function getSupabaseStorageConfig() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL)?.trim();
  const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY)?.trim();

  return {
    url,
    buckets: Array.from(ALLOWED_BUCKETS),
    isConfigured: Boolean(url && anonKey),
  };
}

function validateBucket(bucket) {
  if (!ALLOWED_BUCKETS.has(bucket)) {
    throw new Error(
      `Invalid storage bucket "${bucket}". Allowed: ${Array.from(ALLOWED_BUCKETS).join(', ')}`
    );
  }
}

function cleanObjectKey(objectKey) {
  return String(objectKey || '').replace(/^\/+/, '');
}

function resolveStorageClient({ authToken, useAdminClient = false }) {
  if (useAdminClient) {
    const adminClient = getSupabaseAdminClient();
    if (!adminClient) {
      throw new Error('SUPABASE_SERVICE_ROLE_KEY is required for DB admin storage operations.');
    }
    return adminClient;
  }
  return authToken ? getSupabaseClient(authToken) : supabase;
}

/**
 * Upload a file buffer to Supabase Storage and return its public URL and object path.
 */
export async function uploadToSupabaseStorage({
  bucket = 'notes',
  key,
  body,
  contentType,
  authToken,
  useAdminClient = false,
}) {
  validateBucket(bucket);
  const objectPath = cleanObjectKey(key);
  if (!objectPath) {
    throw new Error('Object key is required for upload');
  }

  const client = resolveStorageClient({ authToken, useAdminClient });

  const { error: uploadError } = await client.storage
    .from(bucket)
    .upload(objectPath, body, {
      contentType: contentType || 'application/octet-stream',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Supabase storage upload failed: ${uploadError.message}`);
  }

  const { data: publicUrlData } = client.storage
    .from(bucket)
    .getPublicUrl(objectPath);

  return {
    url: publicUrlData.publicUrl,
    path: objectPath,
    bucket,
  };
}

/**
 * Delete an object from Supabase Storage.
 */
export async function deleteFromSupabaseStorage({
  bucket = 'notes',
  key,
  authToken,
  useAdminClient = false,
}) {
  validateBucket(bucket);
  const objectPath = cleanObjectKey(key);
  if (!objectPath) {
    throw new Error('Object key is required for deletion');
  }

  const client = resolveStorageClient({ authToken, useAdminClient });

  const { error } = await client.storage.from(bucket).remove([objectPath]);
  if (error) {
    throw new Error(`Supabase storage delete failed: ${error.message}`);
  }
}

/**
 * Best-effort deletion of a file given its Supabase public storage URL.
 * Ignores non-Supabase URLs and returns true if deleted, false otherwise.
 */
export async function deleteStorageFileByUrl(
  fileUrl,
  { authToken, useAdminClient = false } = {},
) {
  if (!fileUrl || typeof fileUrl !== 'string') return false;
  const match = fileUrl.match(/\/storage\/v1\/object\/public\/([^/]+)\/([^?#]+)/i);
  if (!match) return false;
  const bucket = decodeURIComponent(match[1]);
  const key = decodeURIComponent(match[2]);
  await deleteFromSupabaseStorage({ bucket, key, authToken, useAdminClient });
  return true;
}

/**
 * Create a short-lived signed upload URL so clients upload directly to Supabase Storage
 * without buffering large files in Node.js memory.
 */
export async function createSignedUploadUrl({
  bucket = 'notes',
  key,
  authToken,
  useAdminClient = false,
}) {
  validateBucket(bucket);
  const objectPath = cleanObjectKey(key);
  if (!objectPath) {
    throw new Error('Object key is required for signed upload URL');
  }

  const client = resolveStorageClient({ authToken, useAdminClient });
  const { data, error } = await client.storage
    .from(bucket)
    .createSignedUploadUrl(objectPath);

  if (error || !data) {
    throw new Error(`Failed to create signed upload URL: ${error?.message || 'Unknown error'}`);
  }

  const { data: publicUrlData } = client.storage
    .from(bucket)
    .getPublicUrl(objectPath);

  return {
    signedUrl: data.signedUrl,
    token: data.token,
    path: objectPath,
    bucket,
    publicUrl: publicUrlData.publicUrl,
  };
}
