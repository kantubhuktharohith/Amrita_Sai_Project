const ACTIVE_SESSION_KEY = "campusorbit_active_mock_interview_v1";

export function saveActiveInterviewSession(sessionData) {
  try {
    sessionStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(sessionData));
  } catch {
    // Ignore sessionStorage quota errors
  }
}

export function loadActiveInterviewSession() {
  try {
    const raw = sessionStorage.getItem(ACTIVE_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearActiveInterviewSession() {
  try {
    sessionStorage.removeItem(ACTIVE_SESSION_KEY);
  } catch {
    // Ignore sessionStorage errors
  }
}
