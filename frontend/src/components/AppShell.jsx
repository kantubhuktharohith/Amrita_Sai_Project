import { useState, Suspense } from "react";
import { Navigate, useLocation, matchPath } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import TopNavbar from "@/components/TopNavbar";
import Sidebar from "@/components/Sidebar";
import MobileBottomNav from "@/components/MobileBottomNav";
import ErrorBoundary from "@/components/ErrorBoundary";
import { KNOWN_ROUTES } from "@/routes/routeMeta";

const AppShell = ({ children }) => {
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();
  const isKnownRoute = KNOWN_ROUTES.some((route) =>
    matchPath(route, location.pathname),
  );
  const isAdminRoute =
    location.pathname === "/admin" ||
    location.pathname.startsWith("/admin/") ||
    location.pathname === "/library-admin" ||
    location.pathname.startsWith("/library-admin/");
  const isAuthRoute =
    location.pathname === "/login" ||
    location.pathname === "/signup" ||
    location.pathname === "/auth/callback";
  const hideShell =
    !isKnownRoute ||
    isAdminRoute ||
    isAuthRoute ||
    (!authLoading && !user) ||
    location.pathname.startsWith("/view/") ||
    location.pathname.startsWith("/watch/") ||
    location.pathname.startsWith("/mock-interview/session");
  const { isAdmin, isLoading: adminLoading } = useIsAdmin();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleSidebar = () => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setMobileOpen((prev) => !prev);
    } else {
      setCollapsed((prev) => {
        const next = !prev;
        try {
          localStorage.setItem("sidebar_collapsed", String(next));
        } catch {
          /* ignore storage errors */
        }
        return next;
      });
    }
  };

  if (!adminLoading && isAdmin && !isAdminRoute) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
      >
        Skip to main content
      </a>
      {!hideShell && (
        <TopNavbar isCollapsed={collapsed} onToggleSidebar={toggleSidebar} />
      )}
      <div className="flex flex-1 min-h-0">
        {!hideShell && (
          <Sidebar
            isCollapsed={collapsed}
            mobileOpen={mobileOpen}
            setMobileOpen={setMobileOpen}
          />
        )}
        <div
          className={`flex flex-1 flex-col min-w-0 ${hideShell ? "" : "pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))] md:pb-0"}`}
        >
          <main id="main-content" className="flex-1">
            <ErrorBoundary key={location.pathname}>
              <Suspense
                fallback={
                  <div
                    className="flex min-h-[80vh] items-center justify-center"
                    role="status"
                    aria-label="Loading page"
                  >
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  </div>
                }
              >
                {children}
              </Suspense>
            </ErrorBoundary>
          </main>
          {!hideShell && <MobileBottomNav />}
        </div>
      </div>
    </div>
  );
};

export default AppShell;
