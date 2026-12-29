import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { api, getGenericErrorMessage } from "@/lib/api";
import { toast } from "sonner";
import collegeLogo from "@/assets/college-logo.webp";
import { useAuth } from "@/contexts/AuthContext";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import {
  ALLOWED_COLLEGE_EMAIL_DOMAIN,
  getCollegeEmailErrorMessage,
  isAllowedAdminEmail,
  isCollegeEmail,
} from "@/lib/collegeEmail";

const LoginPage = () => {
  const navigate = useNavigate();
  const { user, setSession, refreshSession } = useAuth();

  useEffect(() => {
    if (user) navigate("/", { replace: true });
  }, [user, navigate]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password;

    if (!cleanEmail || !cleanPassword) {
      toast.error("Please fill in all fields.");
      return;
    }

    if (!isCollegeEmail(cleanEmail) && !isAllowedAdminEmail(cleanEmail)) {
      toast.error(getCollegeEmailErrorMessage());
      return;
    }

    setLoading(true);
    try {
      const loginRes = await api.auth.login({
        email: cleanEmail,
        password: cleanPassword,
      });
      const isAdmin = await api.auth.isAdmin();
      if (isAdmin) {
        await api.auth.logout();
        toast.error("Admin accounts can only access the Admin Panel (/admin).");
        navigate("/admin", { replace: true });
        return;
      }
      const activeSession = loginRes?.session || (await refreshSession());
      if (!activeSession?.user) {
        toast.error("Login succeeded, but your session could not be verified. Please try again.");
        return;
      }
      setSession(activeSession);
      toast.success("Logged in successfully!");
      navigate("/");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl overflow-hidden">
            <img src={collegeLogo} alt="Amrita Sai Institute Logo" width={48} height={48} decoding="async" className="h-full w-full object-cover" />
          </div>
          <h1 className="font-display text-2xl font-semibold">Welcome back</h1>
          <p className="text-sm text-muted-foreground">Sign in to your CampusOrbit account</p>
        </div>

        <div className="space-y-4 rounded-lg border bg-card p-6 shadow-card">
          <GoogleSignInButton label="Continue with Google" disabled={loading} />

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-border" />
            <span className="mx-3 shrink-0 text-xs uppercase tracking-wider text-muted-foreground">
              or sign in with email
            </span>
            <div className="flex-grow border-t border-border" />
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium leading-none">College Email</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={`you@${ALLOWED_COLLEGE_EMAIL_DOMAIN}`}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="email"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              />
              <p className="text-xs text-muted-foreground">
                Use your @{ALLOWED_COLLEGE_EMAIL_DOMAIN} student email.
              </p>
            </div>
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium leading-none">Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pr-10 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground h-10 px-4 py-2 w-full bg-hero-gradient hover:opacity-90"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link to="/signup" className="font-medium text-primary hover:underline">
            Sign up with Google
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
