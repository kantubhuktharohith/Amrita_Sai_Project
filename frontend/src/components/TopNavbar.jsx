import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { Menu } from "lucide-react";
import collegeLogo from "@/assets/college-logo.webp";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";

const UserAccountMenu = lazy(() => import("@/components/UserAccountMenu"));

const TopNavbar = ({ onToggleSidebar }) => {
  const { user, signOut } = useAuth();
  const { isAdmin } = useIsAdmin();

  return (
    <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur-md">
      {/* Left: Hamburger menu toggle + College Logo & App Brand */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-all duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-9 w-9 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg"
          title="Toggle sidebar (Expand / Collapse)"
          aria-label="Toggle sidebar"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <Link to="/" className="flex items-center gap-2.5 group">
          <img
            src={collegeLogo}
            alt="CampusOrbit — Amrita Sai Logo"
            width={32}
            height={32}
            decoding="async"
            className="h-8 w-8 rounded-lg object-cover shadow-xs"
          />
          <div className="flex flex-col">
            <span className="font-display text-base font-bold tracking-tight text-foreground group-hover:text-primary transition-colors leading-none">
              CampusOrbit
            </span>
            <span className="text-[10px] text-muted-foreground font-medium mt-0.5 hidden sm:inline">
              Amrita Sai Unified Learning Portal
            </span>
          </div>
        </Link>
      </div>

      {/* Right: User Avatar / Auth CTA */}
      <div className="flex items-center gap-3">
        {user ? (
          <Suspense
            fallback={
              <div className="h-9 w-9 rounded-full bg-primary/15 border border-primary/30" />
            }
          >
            <UserAccountMenu user={user} isAdmin={isAdmin} signOut={signOut} />
          </Suspense>
        ) : (
          <div className="flex items-center gap-2">
            <Link to="/login">
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground px-3 h-8 text-xs"
              >
                Sign In
              </button>
            </Link>
            <Link to="/signup">
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 px-3 h-8 text-xs bg-hero-gradient text-primary-foreground hover:opacity-90"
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
