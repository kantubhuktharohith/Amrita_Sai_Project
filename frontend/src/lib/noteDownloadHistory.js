import { getStoredToken } from "@/lib/api";
import { createSyncedStore } from "@/lib/storage";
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

const store = createSyncedStore({
  syncKey: "noteDownloads",
  getDefault: () => ({ totalDownloads: 0, noteIds: [] }),
  parse: (parsed) => ({
    totalDownloads: Number(parsed?.totalDownloads) || 0,
    noteIds: Array.isArray(parsed?.noteIds) ? parsed.noteIds : [],
  }),
  getKey: (userId) => {
    const uid = userId || getUserIdFromToken();
    return uid ? `${STORAGE_KEY}_${uid}` : STORAGE_KEY;
  },
  shouldSync: (userId) => Boolean(userId),
});

export function getUserNoteDownloads(userId) {
  return store.read(userId);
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
  store.write(uid, next);
  recordDailyActivity(uid, 1);
  return next;
}
