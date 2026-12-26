import { useState } from "react";
import { Link } from "react-router-dom";
import { api, getGenericErrorMessage } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Library, Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { toast } from "sonner";

export const LibraryAdminLoginGate = ({ onSuccess }) => {
  const { refreshSession } = useAuth();
  const [adminId, setAdminId] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setIsLoggingIn(true);

    try {
      const res = await api.auth.libraryAdminLogin({
        identifier: adminId.trim().toLowerCase(),
        password: adminPassword,
      });
      if (res?.success && res?.session?.access_token) {
        await refreshSession();
        sessionStorage.setItem("campusorbit_library_admin_auth", "true");
        onSuccess();
        toast.success("Welcome, Library Admin!");
        return;
      }
      setLoginError("Invalid library admin credentials.");
    } catch (err) {
      setLoginError(getGenericErrorMessage(err));
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="rounded-2xl border bg-card p-6 sm:p-8 shadow-xl space-y-6">
          <div className="text-center space-y-2">
            <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              <Library className="h-7 w-7 text-primary" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Library Admin Login
            </h1>
            <p className="text-xs text-muted-foreground">
              Amrita Sai Library Management System
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="lib-admin-id"
                className="text-sm font-medium leading-none"
              >
                Librarian ID / Email
              </label>
              <input
                id="lib-admin-id"
                type="text"
                placeholder="e.g. LIB001 or librarian@amritasai.org.in"
                value={adminId}
                onChange={(e) => setAdminId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                autoFocus
                required
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="lib-admin-password"
                className="text-sm font-medium leading-none"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="lib-admin-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pr-10 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {loginError && (
              <p className="text-xs text-destructive font-medium bg-destructive/10 rounded-lg px-3 py-2">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-semibold transition-colors bg-primary hover:bg-primary/90 bg-hero-gradient text-primary-foreground px-4 h-10 w-full disabled:opacity-50"
            >
              {isLoggingIn ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  Login to Library Admin
                </>
              )}
            </button>
          </form>

          <div className="text-center">
            <Link
              to="/"
              className="text-xs text-muted-foreground hover:text-primary transition-colors"
            >
              ← Back to CampusOrbit
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
