import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { api, getGenericErrorMessage } from "@/lib/api";
import { useAuth } from "@/components/AuthContext";
import { toast } from "sonner";

const AuthCallbackPage = () => {
  const navigate = useNavigate();
  const { setSession, refreshSession } = useAuth();
  const handledRef = useRef(false);
  const [statusMessage, setStatusMessage] = useState("Completing Google sign-in...");

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    const finalizeOAuth = async () => {
      const searchParams = new URLSearchParams(window.location.search);
      const hashString = window.location.hash.startsWith("#")
        ? window.location.hash.slice(1)
        : window.location.hash;
      const hashParams = new URLSearchParams(hashString);

      const oauthError =
        searchParams.get("error_description") ||
        hashParams.get("error_description") ||
        searchParams.get("error") ||
        hashParams.get("error");

      if (oauthError) {
        toast.error(decodeURIComponent(oauthError.replace(/\+/g, " ")));
        navigate("/login", { replace: true });
        return;
      }

      const code = searchParams.get("code");
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");
      const expiresIn = hashParams.get("expires_in");

      if (!code && !accessToken) {
        toast.error("Google sign-in did not return credentials. Please try again.");
        navigate("/login", { replace: true });
        return;
      }

      try {
        setStatusMessage("Verifying your college Google account...");
        let callbackRes;
        if (code) {
          callbackRes = await api.auth.exchangeOAuthCode(code);
        } else {
          callbackRes = await api.auth.syncOAuthSession({
            access_token: accessToken,
            refresh_token: refreshToken || undefined,
            expires_in: expiresIn || undefined,
          });
        }

        const isAdmin = await api.auth.isAdmin().catch(() => false);
        if (isAdmin) {
          await api.auth.logout();
          toast.error("Admin accounts can only access the Admin Panel (/admin).");
          navigate("/admin", { replace: true });
          return;
        }

        const verifiedSession = callbackRes?.session || (await refreshSession());
        if (!verifiedSession?.user) {
          toast.error("Sign-in succeeded, but your session could not be verified. Please try again.");
          navigate("/login", { replace: true });
          return;
        }
        setSession(verifiedSession);
        toast.success("Signed in with Google successfully!");
        navigate("/", { replace: true });
      } catch (err) {
        toast.error(getGenericErrorMessage(err));
        navigate("/login", { replace: true });
      }
    };

    finalizeOAuth();
  }, [navigate, refreshSession, setSession]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
        <p className="text-sm font-medium text-foreground">{statusMessage}</p>
        <p className="text-xs text-muted-foreground">Please wait while we redirect you.</p>
      </div>
    </div>
  );
};

export default AuthCallbackPage;
