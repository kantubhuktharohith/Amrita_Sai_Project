import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

const isCloudflareWorker =
  typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers';

if (!isCloudflareWorker) {
  dotenv.config();
}

function getSupabaseConfig() {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL)?.trim();
  const supabaseKey = (
    process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  )?.trim();

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      'Missing Supabase configuration: set SUPABASE_URL and SUPABASE_ANON_KEY (or VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY) in environment variables.'
    );
  }

  return { supabaseUrl, supabaseKey };
}

let cachedAnonClient = null;
let cachedAnonKey = '';

function getBaseSupabaseClient() {
  const { supabaseUrl, supabaseKey } = getSupabaseConfig();
  const cacheKey = `${supabaseUrl}::${supabaseKey}`;
  if (!cachedAnonClient || cachedAnonKey !== cacheKey) {
    cachedAnonClient = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: !isCloudflareWorker,
        persistSession: !isCloudflareWorker,
      },
    });
    cachedAnonKey = cacheKey;
  }
  return cachedAnonClient;
}

/**
 * Lazy proxy so importing `supabase` at module load never throws in Cloudflare Workers
 * before per-request environment bindings are populated.
 */
export const supabase = new Proxy(
  {},
  {
    get(_target, prop) {
      const client = getBaseSupabaseClient();
      const value = client[prop];
      return typeof value === 'function' ? value.bind(client) : value;
    },
  }
);

/**
 * Creates a scoped Supabase client with the caller's JWT token
 * This ensures Row-Level Security (auth.uid() = user_id) passes seamlessly.
 */
export const getSupabaseClient = (authHeaderOrToken) => {
  if (!authHeaderOrToken) return getBaseSupabaseClient();
  const { supabaseUrl, supabaseKey } = getSupabaseConfig();
  const token = authHeaderOrToken.startsWith('Bearer ')
    ? authHeaderOrToken.split(' ')[1]
    : authHeaderOrToken;

  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      autoRefreshToken: !isCloudflareWorker,
      persistSession: !isCloudflareWorker,
    },
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });
};

/**
 * Returns a Supabase client authenticated with the service role key (if configured).
 * Required for admin.createUser with immediate email confirmation.
 */
export const getSupabaseAdminClient = () => {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!serviceRoleKey) return null;
  const { supabaseUrl } = getSupabaseConfig();
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
};

/**
 * Returns an isolated anon Supabase client that does not persist sessions.
 */
export const createEphemeralSupabaseClient = () => {
  const { supabaseUrl, supabaseKey } = getSupabaseConfig();
  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
};

