import { supabase } from './services/supabase.js';
import dotenv from 'dotenv';
dotenv.config();

async function testDatabase() {
  console.log('\n=========================================');
  console.log('🔍 Testing Supabase Database Connection...');
  console.log('=========================================');

  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  console.log(`📡 URL: ${url ? url.replace(/(https:\/\/[^.]+).*/, '$1.supabase.co') : 'NOT SET'}`);
  console.log(`🔑 Key: ${key ? `${key.substring(0, 15)}... (${key.length} chars)` : 'NOT SET'}`);
  console.log('-----------------------------------------');

  if (!url || !key) {
    console.error('❌ Error: SUPABASE_URL or SUPABASE_ANON_KEY missing in .env file!');
    process.exit(1);
  }

  const tables = ['profiles', 'notes', 'exam_papers', 'community_posts', 'comments', 'ratings'];
  let allOk = true;

  for (const table of tables) {
    try {
      const { data, error, count } = await supabase.from(table).select('*', { count: 'exact', head: true });
      if (error) {
        console.log(`❌ Table [${table}]: FAILED (${error.message})`);
        allOk = false;
      } else {
        console.log(`✅ Table [${table}]: OK (${count ?? 0} rows found)`);
      }
    } catch (err) {
      console.log(`❌ Table [${table}]: ERROR (${err.message})`);
      allOk = false;
    }
  }

  console.log('-----------------------------------------');
  console.log('📦 Checking Storage Buckets...');
  const buckets = ['notes', 'exam-papers', 'avatars'];
  for (const b of buckets) {
    try {
      const { data, error } = await supabase.storage.from(b).list('', { limit: 1 });
      if (error) {
        console.log(`⚠️ Bucket [${b}]: ${error.message}`);
      } else {
        console.log(`✅ Bucket [${b}]: Accessible`);
      }
    } catch (err) {
      console.log(`⚠️ Bucket [${b}]: ${err.message}`);
    }
  }

  console.log('=========================================');
  if (allOk) {
    console.log('🎉 Database is FULLY CONNECTED and operational!');
  } else {
    console.log('⚠️ Some tables were not found or not accessible.');
    console.log('💡 Tip: If tables are missing, run backend/supabase/full_schema.sql in your Supabase SQL editor.');
  }
  console.log('=========================================\n');
}

testDatabase();
