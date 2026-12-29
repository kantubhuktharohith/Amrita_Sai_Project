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

export function setUserNoteDownloads(userId, value) {
  return store.write(
    userId,
    {
      totalDownloads: Number(value?.totalDownloads) || 0,
      noteIds: Array.isArray(value?.noteIds) ? value.noteIds : [],
    },
    { sync: false },
  );
}

export function mergeNoteDownloads(localVal = {}, remoteVal = {}) {
  const noteIds = Array.from(
    new Set([
      ...(Array.isArray(remoteVal?.noteIds) ? remoteVal.noteIds : []),
      ...(Array.isArray(localVal?.noteIds) ? localVal.noteIds : []),
    ]),
  );
  const totalDownloads = Math.max(
    Number(remoteVal?.totalDownloads) || 0,
    Number(localVal?.totalDownloads) || 0,
    noteIds.length,
  );
  return { totalDownloads, noteIds };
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
