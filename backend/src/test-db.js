import { supabase } from './services/supabase.js';
import { getR2Config } from './services/r2Storage.js';
import dotenv from 'dotenv';
dotenv.config();

async function testDatabase() {
  console.log(' Testing Supabase Database Connection...');

  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  console.log(`URL: ${url ? url.replace(/(https:\/\/[^.]+).*/, '$1.supabase.co') : 'NOT SET'}`);
  console.log(`Key: ${key ? `${key.substring(0, 15)}... (${key.length} chars)` : 'NOT SET'}`);
  console.log('-----------------------------------------');

  if (!url || !key) {
    console.error(' Error: SUPABASE_URL or SUPABASE_ANON_KEY missing in .env file!');
    process.exit(1);
  }

  const tables = ['profiles', 'notes', 'exam_papers', 'community_posts', 'comments'];
  let allOk = true;

  for (const table of tables) {
    try {
      const { data, error, count } = await supabase.from(table).select('*', { count: 'exact', head: true });
      if (error) {
        console.log(` Table [${table}]: FAILED (${error.message})`);
        allOk = false;
      } else {
        console.log(` Table [${table}]: OK (${count ?? 0} rows found)`);
      }
    } catch (err) {
      console.log(` Table [${table}]: ERROR (${err.message})`);
      allOk = false;
    }
  }

  console.log('-----------------------------------------');
  console.log(' Checking Cloudflare R2 Storage Config...');
  const r2 = getR2Config();
  console.log(` R2 Configured: ${r2.isConfigured ? 'YES' : 'NO (set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_PUBLIC_URL)'}`);
  if (r2.bucketName) {
    console.log(` R2 Bucket: ${r2.bucketName}`);
  }

  console.log('=========================================');
  if (allOk) {
    console.log(' Database is FULLY CONNECTED and operational!');
  } else {
    console.log(' Some tables were not found or not accessible.');
    console.log(' Tip: If tables are missing, run backend/supabase/full_schema.sql in your Supabase SQL editor.');
  }
  console.log('=========================================\n');
}

testDatabase();
