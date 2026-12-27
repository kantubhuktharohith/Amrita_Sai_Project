import { supabase, getSupabaseClient, getSupabaseAdminClient } from './supabase.js';
import { TTLCache } from '../utils/cache.js';

const activityCache = new TTLCache({
  maxEntries: 6000,
  defaultTtlMs: 2 * 60 * 1000,
});

function normalizeActivityRow(userId, row) {
  const dailyActivity = row?.daily_activity || row?.dailyActivity;
  const resumeDraft = row?.resume_draft ?? row?.resumeDraft ?? null;

  return {
    userId,
    courseProgress: row?.course_progress || row?.courseProgress || {},
    interviewHistory: Array.isArray(row?.interview_history || row?.interviewHistory)
      ? row.interview_history || row.interviewHistory
      : [],
    noteDownloads: row?.note_downloads || row?.noteDownloads || { totalDownloads: 0, noteIds: [] },
    dailyActivity: dailyActivity && typeof dailyActivity === 'object' ? dailyActivity : {},
    resumeDraft: resumeDraft && typeof resumeDraft === 'object' ? resumeDraft : null,
    updatedAt: row?.updated_at || row?.updatedAt || null,
  };
}

function emptyActivity(userId) {
  return {
    userId,
    courseProgress: {},
    interviewHistory: [],
    noteDownloads: { totalDownloads: 0, noteIds: [] },
    dailyActivity: {},
    resumeDraft: null,
    updatedAt: null,
  };
}

function mergeDailyMaps(existing = {}, incoming = {}) {
  const merged = { ...(existing && typeof existing === 'object' ? existing : {}) };
  if (incoming && typeof incoming === 'object') {
    for (const [dateKey, count] of Object.entries(incoming)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) continue;
      const numeric = Math.max(0, Number(count) || 0);
      merged[dateKey] = Math.max(Number(merged[dateKey]) || 0, numeric);
    }
  }
  return merged;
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

  return activityCache.get(userId) || emptyActivity(userId);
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
    dailyActivity:
      updates.dailyActivity && typeof updates.dailyActivity === 'object'
        ? mergeDailyMaps(existing.dailyActivity, updates.dailyActivity)
        : existing.dailyActivity || {},
    resumeDraft:
      updates.resumeDraft === null
        ? null
        : updates.resumeDraft && typeof updates.resumeDraft === 'object'
          ? updates.resumeDraft
          : existing.resumeDraft || null,
    updatedAt: new Date().toISOString(),
  };

  activityCache.set(userId, next);

  try {
    const client = authHeader ? getSupabaseClient(authHeader) : supabase;
    const basePayload = {
      user_id: userId,
      course_progress: next.courseProgress,
      interview_history: next.interviewHistory,
      note_downloads: next.noteDownloads,
      updated_at: next.updatedAt,
    };

    const { data, error } = await client
      .from('student_activity')
      .upsert(
        {
          ...basePayload,
          daily_activity: next.dailyActivity,
          resume_draft: next.resumeDraft,
        },
        { onConflict: 'user_id' }
      )
      .select()
      .single();

    if (error) {
      // Fallback if SQL migration for daily_activity / resume_draft hasn't been applied yet
      const isMissingColumn =
        /daily_activity|resume_draft/i.test(error.message || '') ||
        error.code === 'PGRST204' ||
        error.code === '42703';
      if (isMissingColumn) {
        console.warn(
          '[activityStore] Missing daily_activity/resume_draft column in Supabase. Run backend/supabase/supabase_student_activity_resume_streak.sql'
        );
        const { data: fallbackData, error: fallbackError } = await client
          .from('student_activity')
          .upsert(basePayload, { onConflict: 'user_id' })
          .select()
          .single();
        if (!fallbackError && fallbackData) {
          const merged = {
            ...normalizeActivityRow(userId, fallbackData),
            dailyActivity: next.dailyActivity,
            resumeDraft: next.resumeDraft,
          };
          activityCache.set(userId, merged);
          return merged;
        }
      }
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

export async function getAllStudentActivities({ limit = 1000, offset = 0, userIds = null } = {}) {
  const merged = {};
  const client = getSupabaseAdminClient() || supabase;

  if (Array.isArray(userIds)) {
    const cleanIds = userIds.filter(Boolean);
    if (cleanIds.length === 0) return merged;
    const missingIds = [];
    for (const uid of cleanIds) {
      const cached = activityCache.get(uid);
      if (cached) {
        merged[uid] = cached;
      } else {
        missingIds.push(uid);
      }
    }
    if (missingIds.length === 0) return merged;

    try {
      const CHUNK = 200;
      for (let i = 0; i < missingIds.length; i += CHUNK) {
        const batch = missingIds.slice(i, i + CHUNK);
        const { data, error } = await client
          .from('student_activity')
          .select('*')
          .in('user_id', batch);
        if (error) {
          console.warn('[activityStore] Supabase getAllStudentActivities (by userIds) warning:', error.message);
        } else if (Array.isArray(data)) {
          for (const row of data) {
            if (!row.user_id) continue;
            const normalized = normalizeActivityRow(row.user_id, row);
            activityCache.set(row.user_id, normalized);
            merged[row.user_id] = normalized;
          }
        }
      }
    } catch (err) {
      console.warn('[activityStore] Supabase getAllStudentActivities (by userIds) error:', err.message);
    }
    return merged;
  }

  const safeLimit = Math.max(1, Math.min(Number(limit) || 1000, 5000));
  const safeOffset = Math.max(0, Number(offset) || 0);

  try {
    const { data, error } = await client
      .from('student_activity')
      .select('*')
      .order('updated_at', { ascending: false })
      .range(safeOffset, safeOffset + safeLimit - 1);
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
