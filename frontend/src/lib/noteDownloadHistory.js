import { recordDailyActivity } from "./dailyStreak";

const STORAGE_KEY = "campusorbit_user_note_downloads_v1";

export function getUserNoteDownloads() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { totalDownloads: 0, noteIds: [] };
    const parsed = JSON.parse(raw);
    return {
      totalDownloads: Number(parsed?.totalDownloads) || 0,
      noteIds: Array.isArray(parsed?.noteIds) ? parsed.noteIds : [],
    };
  } catch {
    return { totalDownloads: 0, noteIds: [] };
  }
}

export function recordNoteDownload(noteId) {
  const current = getUserNoteDownloads();
  const nextIds =
    noteId && !current.noteIds.includes(noteId)
      ? [...current.noteIds, noteId]
      : current.noteIds;
  const next = {
    totalDownloads: current.totalDownloads + 1,
    noteIds: nextIds,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  recordDailyActivity(undefined, 1);
  return next;
}
