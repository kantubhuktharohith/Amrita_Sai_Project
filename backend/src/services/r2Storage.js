import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

const ALLOWED_BUCKETS = new Set(['notes', 'exam-papers', 'avatars']);

let cachedClient = null;
let cachedEndpoint = null;

/**
 * Return current Cloudflare R2 configuration from environment variables.
 */
export function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucketName = process.env.R2_BUCKET_NAME?.trim();
  const publicUrl = process.env.R2_PUBLIC_URL?.trim()?.replace(/\/+$/, '');

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicUrl,
    isConfigured: Boolean(accountId && accessKeyId && secretAccessKey && publicUrl),
  };
}

function getR2Client() {
  const { accountId, accessKeyId, secretAccessKey, isConfigured } = getR2Config();
  if (!isConfigured) {
    throw new Error(
      'Cloudflare R2 is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_PUBLIC_URL in backend/.env.'
    );
  }

  const endpoint = `https://${accountId}.r2.cloudflarestorage.com`;
  if (!cachedClient || cachedEndpoint !== endpoint) {
    cachedEndpoint = endpoint;
    cachedClient = new S3Client({
      region: 'auto',
      endpoint,
      credentials: { accessKeyId, secretAccessKey },
    });
  }
  return cachedClient;
}

function resolveBucketAndKey(logicalBucket, objectKey) {
  if (!ALLOWED_BUCKETS.has(logicalBucket)) {
    throw new Error(`Invalid storage bucket "${logicalBucket}". Allowed: ${Array.from(ALLOWED_BUCKETS).join(', ')}`);
  }
  const { bucketName } = getR2Config();
  const cleanKey = String(objectKey || '').replace(/^\/+/, '');
  // If a single R2_BUCKET_NAME is configured, namespace files by logical bucket folder;
  // otherwise use the logical bucket name directly as the R2 bucket.
  const targetBucket = bucketName || logicalBucket;
  const targetKey = bucketName ? `${logicalBucket}/${cleanKey}` : cleanKey;
  return { targetBucket, targetKey };
}

/**
 * Upload a file buffer to Cloudflare R2 and return its public URL and object key.
 */
export async function uploadToR2({ bucket = 'notes', key, body, contentType }) {
  const client = getR2Client();
  const { publicUrl } = getR2Config();
  const { targetBucket, targetKey } = resolveBucketAndKey(bucket, key);

  await client.send(
    new PutObjectCommand({
      Bucket: targetBucket,
      Key: targetKey,
      Body: body,
      ContentType: contentType || 'application/octet-stream',
    })
  );

  return {
    url: `${publicUrl}/${targetKey}`,
    path: targetKey,
    bucket: targetBucket,
  };
}

/**
 * Delete an object from Cloudflare R2.
 */
export async function deleteFromR2({ bucket = 'notes', key }) {
  const client = getR2Client();
  const { bucketName } = getR2Config();
  const cleanKey = String(key || '').replace(/^\/+/, '');
  const targetBucket = bucketName || bucket;
  const targetKey =
    bucketName && !cleanKey.startsWith(`${bucket}/`) ? `${bucket}/${cleanKey}` : cleanKey;

  await client.send(
    new DeleteObjectCommand({
      Bucket: targetBucket,
      Key: targetKey,
    })
  );
}
