import { api, getStoredToken } from "@/lib/api";
import { recordDailyActivity } from "./dailyStreak";

const STORAGE_KEY = "campusorbit_user_note_downloads_v1";

function getUserIdFromToken() {
  try {
    const token = getStoredToken();
    if (!token) return null;
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload?.sub || null;
  } catch {
    return null;
  }
}

function getStorageKey(userId) {
  const uid = userId || getUserIdFromToken();
  return uid ? `${STORAGE_KEY}_${uid}` : STORAGE_KEY;
}

export function getUserNoteDownloads(userId) {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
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

export function recordNoteDownload(noteId, userId) {
  const uid = userId || getUserIdFromToken();
  const current = getUserNoteDownloads(uid);
  const nextIds =
    noteId && !current.noteIds.includes(noteId)
      ? [...current.noteIds, noteId]
      : current.noteIds;
  const next = {
    totalDownloads: current.totalDownloads + 1,
    noteIds: nextIds,
  };
  try {
    localStorage.setItem(getStorageKey(uid), JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  recordDailyActivity(undefined, 1);
  if (uid) {
    api.profiles.syncActivity(uid, { noteDownloads: next }).catch(() => {});
  }
  return next;
}
