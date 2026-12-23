import { useState } from "react";
import { Link } from "react-router-dom";
import { api, getGenericErrorMessage } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Lock, Eye, EyeOff, Loader2, Shield } from "lucide-react";
import { toast } from "sonner";

export const AdminLoginGate = ({ onSuccess }) => {
  const { refreshSession } = useAuth();
  const [adminId, setAdminId] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setIsLoggingIn(true);

    const enteredId = adminId.trim().toLowerCase();

    try {
      const res = await api.auth.adminLogin({
        identifier: enteredId,
        password: adminPassword,
      });
      if (res?.success && res?.session?.access_token) {
        await refreshSession();
        sessionStorage.setItem("campusorbit_admin_auth", "true");
        onSuccess();
        toast.success("Welcome, Admin!");
        return;
      }
      setLoginError("Invalid admin credentials.");
    } catch (err) {
      setLoginError(getGenericErrorMessage(err));
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="rounded-2xl border bg-card p-6 sm:p-8 shadow-xl space-y-6">
          <div className="text-center space-y-2">
            <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              <Lock className="h-7 w-7 text-primary" />
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Admin Login
            </h2>
            <p className="text-xs text-muted-foreground">
              Enter your admin credentials to access the panel
            </p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="admin-id" className="text-sm font-medium leading-none">
                Admin ID / Email
              </label>
              <input
                id="admin-id"
                type="text"
                placeholder="Enter admin email or ID"
                value={adminId}
                onChange={(e) => setAdminId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                autoFocus
                required
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="admin-password" className="text-sm font-medium leading-none">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pr-10 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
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
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary hover:bg-primary/90 px-4 py-2 w-full bg-hero-gradient text-white font-semibold h-10"
            >
              {isLoggingIn ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  <Shield className="h-4 w-4 mr-2" />
                  Login to Admin Panel
                </>
              )}
            </button>
          </form>

          <div className="text-center">
            <Link
              to="/"
              className="text-xs text-muted-foreground hover:text-primary transition-colors"
            >
              ← Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
