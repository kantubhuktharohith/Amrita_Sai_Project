import { createSyncedStore } from "@/lib/storage";

const store = createSyncedStore({
  prefix: "campusorbit_mock_interview_history_v1",
  syncKey: "interviewHistory",
  getDefault: () => [],
  parse: (parsed) => (Array.isArray(parsed) ? parsed : []),
});

export function getInterviewHistory(userId) {
  return store.read(userId);
}

export function setInterviewHistory(userId, list = []) {
  return store.write(userId, Array.isArray(list) ? list : [], { sync: false });
}

export function mergeInterviewHistories(localList = [], remoteList = []) {
  const byId = new Map();
  for (const item of [...(Array.isArray(remoteList) ? remoteList : []), ...(Array.isArray(localList) ? localList : [])]) {
    if (!item || typeof item !== "object") continue;
    const key = item.id || `${item.createdAt || ""}_${item.targetRole || ""}`;
    if (!byId.has(key)) {
      byId.set(key, item);
    }
  }
  return Array.from(byId.values())
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 25);
}

export function saveInterviewSession(userId, session) {
  const existing = getInterviewHistory(userId);
  const entry = {
    id: session.id || `mi-${Date.now()}`,
    createdAt: session.createdAt || new Date().toISOString(),
    targetRole: session.targetRole || "Software Engineer",
    interviewType: session.interviewType || "Mixed",
    difficulty: session.difficulty || "Intermediate",
    durationSeconds: Number(session.durationSeconds) || 0,
    overallScore: Number(session.overallScore) || 0,
    readinessLevel: session.readinessLevel || "Needs Practice",
    hireSignal: session.hireSignal || null,
    rubricScores: session.rubricScores || null,
    summary: session.summary || "",
    topStrengths: Array.isArray(session.topStrengths) ? session.topStrengths : [],
    focusAreas: Array.isArray(session.focusAreas) ? session.focusAreas : [],
    recommendedNextSteps: Array.isArray(session.recommendedNextSteps)
      ? session.recommendedNextSteps
      : [],
    qaHistory: Array.isArray(session.qaHistory) ? session.qaHistory : [],
  };

  const next = [entry, ...existing.filter((item) => item.id !== entry.id)].slice(0, 25);
  return store.write(userId, next);
}

export function deleteInterviewSession(userId, sessionId) {
  const existing = getInterviewHistory(userId);
  const next = existing.filter((item) => item.id !== sessionId);
  return store.write(userId, next);
}

export function formatInterviewDuration(totalSeconds) {
  const secs = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}
