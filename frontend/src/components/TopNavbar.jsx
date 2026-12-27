/**
 * Sticky top navigation bar rendered inside `AppShell` on student pages.
 * Shows the sidebar toggle, CampusOrbit branding, and either the lazy-loaded
 * user account menu (when signed in) or Sign In / Sign Up links.
 */

import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { Menu } from "lucide-react";
import collegeLogo from "@/assets/college-logo.webp";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";

const UserAccountMenu = lazy(() => import("@/components/UserAccountMenu"));

const authBtnClass =
  "inline-flex h-8 items-center justify-center rounded-md px-3 text-xs font-medium whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50";

const TopNavbar = ({ onToggleSidebar }) => {
  const { user, signOut } = useAuth();
  const { isAdmin } = useIsAdmin();

  return (
    <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur-md">
      {/* Left: sidebar toggle and college logo */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-all duration-200 hover:scale-105 hover:bg-muted hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
          title="Toggle sidebar"
          aria-label="Toggle sidebar"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <Link to="/" className="group flex items-center gap-2.5">
          <img
            src={collegeLogo}
            alt="CampusOrbit — Amrita Sai Logo"
            width={32}
            height={32}
            decoding="async"
            className="h-8 w-8 rounded-lg object-cover shadow-xs"
          />
          <div className="flex flex-col">
            <span className="font-display text-base font-bold leading-none tracking-tight text-foreground transition-colors group-hover:text-primary">
              CampusOrbit
            </span>
            <span className="mt-0.5 hidden text-[10px] font-medium text-muted-foreground sm:inline">
              Amrita Sai Unified Learning Portal
            </span>
          </div>
        </Link>
      </div>

      <div className="flex items-center gap-3">
        {user ? (
          <Suspense
            fallback={
              <div className="h-9 w-9 rounded-full border border-primary/30 bg-primary/15" />
            }
          >
            <UserAccountMenu user={user} isAdmin={isAdmin} signOut={signOut} />
          </Suspense>
        ) : (
          <div className="flex items-center gap-2">
            <Link to="/login">
              <button
                type="button"
                className={`${authBtnClass} hover:bg-accent hover:text-accent-foreground`}
              >
                Sign In
              </button>
            </Link>
            <Link to="/signup">
              <button
                type="button"
                className={`${authBtnClass} bg-hero-gradient text-primary-foreground hover:opacity-90`}
              >
                Sign Up
              </button>
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};

export default TopNavbar;
