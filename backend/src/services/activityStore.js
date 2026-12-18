import { supabase, getSupabaseClient } from './supabase.js';

const activityCache = new Map();

function normalizeActivityRow(userId, row) {
  return {
    userId,
    courseProgress: row?.course_progress || row?.courseProgress || {},
    interviewHistory: Array.isArray(row?.interview_history || row?.interviewHistory)
      ? row.interview_history || row.interviewHistory
      : [],
    noteDownloads: row?.note_downloads || row?.noteDownloads || { totalDownloads: 0, noteIds: [] },
    updatedAt: row?.updated_at || row?.updatedAt || null,
  };
}

export async function getUserActivity(userId, authHeader) {
  if (!userId) return null;

  try {
    const client = authHeader ? getSupabaseClient(authHeader) : supabase;
    const { data, error } = await client
      .from('student_activity')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (!error && data) {
      const normalized = normalizeActivityRow(userId, data);
      activityCache.set(userId, normalized);
      return normalized;
    }
  } catch (err) {
    console.warn('[activityStore] Supabase getUserActivity fallback:', err.message);
  }

  return (
    activityCache.get(userId) || {
      userId,
      courseProgress: {},
      interviewHistory: [],
      noteDownloads: { totalDownloads: 0, noteIds: [] },
      updatedAt: null,
    }
  );
}

export async function saveUserActivity(userId, updates = {}, authHeader) {
  if (!userId) return null;

  const existing = await getUserActivity(userId, authHeader);
  const next = {
    userId,
    courseProgress:
      updates.courseProgress && typeof updates.courseProgress === 'object'
        ? updates.courseProgress
        : existing.courseProgress || {},
    interviewHistory: Array.isArray(updates.interviewHistory)
      ? updates.interviewHistory.slice(0, 25)
      : existing.interviewHistory || [],
    noteDownloads:
      updates.noteDownloads && typeof updates.noteDownloads === 'object'
        ? {
            totalDownloads: Number(updates.noteDownloads.totalDownloads) || 0,
            noteIds: Array.isArray(updates.noteDownloads.noteIds)
              ? updates.noteDownloads.noteIds
              : [],
          }
        : existing.noteDownloads || { totalDownloads: 0, noteIds: [] },
    updatedAt: new Date().toISOString(),
  };

  activityCache.set(userId, next);

  try {
    const client = authHeader ? getSupabaseClient(authHeader) : supabase;
    const { data, error } = await client
      .from('student_activity')
      .upsert(
        {
          user_id: userId,
          course_progress: next.courseProgress,
          interview_history: next.interviewHistory,
          note_downloads: next.noteDownloads,
          updated_at: next.updatedAt,
        },
        { onConflict: 'user_id' }
      )
      .select()
      .single();

    if (error) {
      console.warn('[activityStore] Supabase upsert warning:', error.message);
    } else if (data) {
      const normalized = normalizeActivityRow(userId, data);
      activityCache.set(userId, normalized);
      return normalized;
    }
  } catch (err) {
    console.warn('[activityStore] Supabase upsert error:', err.message);
  }

  return next;
}

export async function getAllStudentActivities() {
  const merged = Object.fromEntries(activityCache.entries());

  try {
    const { data, error } = await supabase.from('student_activity').select('*');
    if (error) {
      console.warn('[activityStore] Supabase getAllStudentActivities warning:', error.message);
    } else if (Array.isArray(data)) {
      for (const row of data) {
        if (!row.user_id) continue;
        const normalized = normalizeActivityRow(row.user_id, row);
        activityCache.set(row.user_id, normalized);
        merged[row.user_id] = normalized;
      }
    }
  } catch (err) {
    console.warn('[activityStore] Supabase getAllStudentActivities error:', err.message);
  }

  return merged;
}
