/**
 * Global authentication context for the React app.
 *
 * Strategy:
 * 1. Hydrate immediately from `localStorage` so page reloads don't flicker.
 * 2. If a cached token/session exists, verify & refresh it in the background
 *    via `/api/auth/session` without blocking the initial render.
 */

import { createContext, useContext, useEffect, useState } from "react";
import {
  api,
  getStoredSession,
  getStoredToken,
  setStoredSession,
} from "@/lib/api";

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

  // Validates the stored token with the backend and updates session state.
  // Falls back to the cached session if the network call fails.
  const refreshSession = async () => {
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
  };

  useEffect(() => {
    if (getStoredSession() || getStoredToken()) {
      refreshSession();
    }
  }, []);

  // Always clear local session state even if the logout API call fails.
  const signOut = async () => {
    try {
      await api.auth.logout();
    } finally {
      setSession(null);
      setStoredSession(null);
    }
  };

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
