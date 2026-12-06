import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, setStoredSession } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const AuthCallbackPage = () => {
  const navigate = useNavigate();
  const { refreshSession } = useAuth();
  const [errorMsg, setErrorMsg] = useState("");
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    const finishLogin = async () => {
      const isAdmin = await api.auth.isAdmin();
      if (isAdmin) {
        await api.auth.logout();
        toast.error("Admin accounts can only access the Admin Panel (/admin).");
        navigate("/admin", { replace: true });
        return;
      }
      await refreshSession();
      toast.success("Signed in with Google successfully!");
      navigate("/", { replace: true });
    };

    const handleAuth = async () => {
      try {
        const hash = window.location.hash.substring(1);
        const hashParams = new URLSearchParams(hash);
        const searchParams = new URLSearchParams(window.location.search);

        const oauthError =
          hashParams.get("error_description") ||
          hashParams.get("error") ||
          searchParams.get("error_description") ||
          searchParams.get("error");

        if (oauthError) {
          throw new Error(oauthError);
        }

        // 1. Implicit flow: access_token in URL hash fragment (#access_token=...&refresh_token=...)
        const accessToken = hashParams.get("access_token");
        if (accessToken) {
          const refreshToken = hashParams.get("refresh_token");
          const expiresIn = hashParams.get("expires_in");
          window.history.replaceState(null, "", window.location.pathname);

          const res = await api.auth.syncOAuthSession({
            access_token: accessToken,
            refresh_token: refreshToken,
            expires_in: expiresIn,
          });
          if (res?.session) {
            setStoredSession(res.session);
            await finishLogin();
            return;
          }
        }

        // 2. PKCE flow: code in query search parameters (?code=...)
        const code = searchParams.get("code");
        if (code) {
          const res = await api.auth.exchangeOAuthCode(code);
          if (res?.session) {
            setStoredSession(res.session);
            await finishLogin();
            return;
          }
        }

        // 3. Fallback: Check if session is already active
        const sessionRes = await api.auth.getSession();
        if (sessionRes?.user) {
          await refreshSession();
          toast.success("Signed in successfully!");
          navigate("/", { replace: true });
          return;
        }

        throw new Error("No authentication credentials found in URL callback.");
      } catch (err) {
        console.error("OAuth callback error:", err);
        setErrorMsg(err.message || "Failed to complete Google Sign In.");
        toast.error(err.message || "Google Sign In failed.");
        setTimeout(() => {
          navigate("/login", { replace: true });
        }, 2500);
      }
    };

    handleAuth();
  }, [navigate, refreshSession]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="w-full max-w-sm rounded-xl border bg-card p-8 shadow-sm space-y-4">
        {errorMsg ? (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive text-xl font-bold">
              ✕
            </div>
            <h2 className="text-lg font-semibold text-foreground">Sign In Failed</h2>
            <p className="text-sm text-muted-foreground">{errorMsg}</p>
            <p className="text-xs text-muted-foreground">Redirecting back to login...</p>
          </>
        ) : (
          <>
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            <h2 className="text-lg font-semibold text-foreground">Signing in with Google...</h2>
            <p className="text-sm text-muted-foreground">
              Please wait while we set up your session and profile.
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default AuthCallbackPage;
