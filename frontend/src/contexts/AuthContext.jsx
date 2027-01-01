/**
 * Global authentication context for the React app.
 *
 * Strategy:
 * 1. Hydrate immediately from `sessionStorage` so closing the tab logs the
 *    user out on shared/lab computers without flickering on reload.
 * 2. If a cached token/session exists, verify & refresh it in the background
 *    via `/api/auth/session` without blocking the initial render.
 * 3. Automatically sign out after 20 minutes of inactivity.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import {
  api,
  getStoredSession,
  getStoredToken,
  setStoredSession,
} from "@/lib/api";

const IDLE_TIMEOUT_MS = 20 * 60 * 1000; // 20 minutes
const LAST_ACTIVITY_KEY = "amrita_last_activity_at";
const ACTIVITY_THROTTLE_MS = 5 * 1000;
const ACTIVITY_EVENTS = [
  "mousemove",
  "mousedown",
  "keydown",
  "scroll",
  "touchstart",
  "pointerdown",
];

const AuthContext = createContext({
  session: null,
  user: null,
  loading: true,
  signOut: async () => {},
  refreshSession: async () => {},
  setSession: () => {},
});

/** Hook to access the current user, session, loading flag, and signOut helper. */
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(() => getStoredSession());
  const [loading, setLoading] = useState(() =>
    Boolean(getStoredSession() || getStoredToken()),
  );
  const lastRecordedRef = useRef(0);
  const idleTimerRef = useRef(null);

  // Validates the stored token with the backend and updates session state.
  // Falls back to the cached session if the network call fails.
  const refreshSession = useCallback(async () => {
    try {
      const res = await api.auth.getSession();
      const nextSession = res.session || null;
      setSession(nextSession);
      return nextSession;
    } catch {
      const cached = getStoredSession();
      const nextSession = cached || null;
      setSession(nextSession);
      return nextSession;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (getStoredSession() || getStoredToken()) {
      refreshSession();
    }
  }, [refreshSession]);

  // Always clear local session state even if the logout API call fails.
  const signOut = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      sessionStorage.removeItem(LAST_ACTIVITY_KEY);
      setSession(null);
      setStoredSession(null);
    }
  }, []);

  const hasSession = Boolean(session?.access_token);

  useEffect(() => {
    if (!hasSession) {
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      return;
    }

    const triggerIdleLogout = () => {
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      toast.info("You were signed out due to inactivity.");
      signOut();
    };

    const scheduleTimer = (remainingMs) => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(
        triggerIdleLogout,
        Math.max(0, remainingMs),
      );
    };

    const checkIdle = () => {
      const stored = Number(sessionStorage.getItem(LAST_ACTIVITY_KEY) || 0);
      const lastActive = stored || Date.now();
      const elapsed = Date.now() - lastActive;
      if (elapsed >= IDLE_TIMEOUT_MS) {
        triggerIdleLogout();
        return false;
      }
      scheduleTimer(IDLE_TIMEOUT_MS - elapsed);
      return true;
    };

    const recordActivity = (force = false) => {
      const now = Date.now();
      if (!force && now - lastRecordedRef.current < ACTIVITY_THROTTLE_MS) {
        return;
      }
      lastRecordedRef.current = now;
      sessionStorage.setItem(LAST_ACTIVITY_KEY, String(now));
      scheduleTimer(IDLE_TIMEOUT_MS);
    };

    const existingLastActive = Number(
      sessionStorage.getItem(LAST_ACTIVITY_KEY) || 0,
    );
    if (existingLastActive && Date.now() - existingLastActive >= IDLE_TIMEOUT_MS) {
      triggerIdleLogout();
      return;
    }

    if (!existingLastActive) {
      recordActivity(true);
    } else {
      lastRecordedRef.current = existingLastActive;
      scheduleTimer(IDLE_TIMEOUT_MS - (Date.now() - existingLastActive));
    }

    const handleActivity = () => recordActivity(false);
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkIdle();
      }
    };

    ACTIVITY_EVENTS.forEach((event) => {
      window.addEventListener(event, handleActivity, { passive: true });
    });
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      ACTIVITY_EVENTS.forEach((event) => {
        window.removeEventListener(event, handleActivity);
      });
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [hasSession, signOut]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
        signOut,
        refreshSession,
        setSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
