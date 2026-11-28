import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || 'https://tbonnyvcqyjsfehyridi.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || 'sb_publishable_Ve5Nd4dX_t9OFuhr_DFBkQ_cPh1JkoC';

export const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Creates a scoped Supabase client with the caller's JWT token
 * This ensures Row-Level Security (auth.uid() = user_id) passes seamlessly.
 */
export const getSupabaseClient = (authHeaderOrToken) => {
  if (!authHeaderOrToken) return supabase;
  const token = authHeaderOrToken.startsWith('Bearer ')
    ? authHeaderOrToken.split(' ')[1]
    : authHeaderOrToken;

  return createClient(supabaseUrl, supabaseKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });
};

