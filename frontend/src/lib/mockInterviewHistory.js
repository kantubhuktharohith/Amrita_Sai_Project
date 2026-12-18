import { api } from "@/lib/api";

const STORAGE_PREFIX = "campusorbit_mock_interview_history_v1";

function getStorageKey(userId) {
  return `${STORAGE_PREFIX}_${userId || "guest"}`;
}

export function getInterviewHistory(userId) {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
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
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(next));
  } catch {
    // Ignore localStorage quota errors
  }
  if (userId && userId !== "guest") {
    api.profiles.syncActivity(userId, { interviewHistory: next }).catch(() => {});
  }
  return next;
}

export function deleteInterviewSession(userId, sessionId) {
  const existing = getInterviewHistory(userId);
  const next = existing.filter((item) => item.id !== sessionId);
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(next));
  } catch {
    // Ignore localStorage quota errors
  }
  if (userId && userId !== "guest") {
    api.profiles.syncActivity(userId, { interviewHistory: next }).catch(() => {});
  }
  return next;
}

export function formatInterviewDuration(totalSeconds) {
  const secs = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}
