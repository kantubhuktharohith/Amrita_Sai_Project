import { supabase } from './services/supabase.js';
import { getSupabaseStorageConfig } from './services/supabaseStorage.js';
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

  const tables = [
    'profiles',
    'academics_notes',
    'resources_exam_papers',
    'free_courses',
    'course_roadmaps',
    'technical_bodies',
    'visual_represent',
    'mock_viva',
    'question_banks',
    'student_perks',
    'student_activity',
    'campus_updates',
    'college_books',
    'book_requests',
    'notes_drive_settings',
  ];
  let allOk = true;

  for (const table of tables) {
    try {
      const { error, count } = await supabase.from(table).select('*', { count: 'exact', head: true });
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
  console.log(' Checking Supabase Storage Config...');
  const storageConfig = getSupabaseStorageConfig();
  console.log(` Supabase Storage Configured: ${storageConfig.isConfigured ? 'YES' : 'NO (set SUPABASE_URL and SUPABASE_ANON_KEY)'}`);
  for (const bucket of storageConfig.buckets) {
    try {
      const { error } = await supabase.storage.from(bucket).list('', { limit: 1 });
      if (error) {
        console.log(` Bucket [${bucket}]: FAILED (${error.message})`);
      } else {
        console.log(` Bucket [${bucket}]: OK`);
      }
    } catch (err) {
      console.log(` Bucket [${bucket}]: ERROR (${err.message})`);
    }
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
