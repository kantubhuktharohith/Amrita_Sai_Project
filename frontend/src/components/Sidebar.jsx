import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Home,
  BookOpen,
  Newspaper,
  Compass,
  Upload,
  FileText,
  FolderUp,
  User,
  Shield,
  LogOut,
  LogIn,
  X,
  FlaskConical,
  MonitorPlay,
  Presentation,
  BarChart3,
  Library,
  FolderKanban,
  Cpu,
  Award,
  Briefcase,
  GraduationCap,
  Globe,
} from "lucide-react";
import collegeLogo from "@/assets/college-logo.webp";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";

const Sidebar = ({ isCollapsed, mobileOpen, setMobileOpen }) => {
  const location = useLocation();
  const { user, signOut } = useAuth();
  const { isAdmin } = useIsAdmin();

  // Close mobile drawer on route change
  useEffect(() => {
    if (setMobileOpen) {
      setMobileOpen(false);
    }
  }, [location.pathname, setMobileOpen]);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const isActive = (path) => {
    if (path === "/") return location.pathname === "/";
    if (path === "/academics") {
      return (
        location.pathname.startsWith("/academics") ||
        location.pathname.startsWith("/browse") ||
        location.pathname.startsWith("/teachmint-class")
      );
    }
    if (path === "/resources") {
      return (
        location.pathname.startsWith("/resources") ||
        location.pathname.startsWith("/exam-papers")
      );
    }
    if (path === "/ai-tools") {
      return (
        location.pathname.startsWith("/ai-tools") ||
        location.pathname.startsWith("/mock-viva") ||
        location.pathname.startsWith("/mock-interview") ||
        location.pathname.startsWith("/resume-builder")
      );
    }
    if (path === "/courses") {
      return (
        location.pathname.startsWith("/courses") ||
        location.pathname.startsWith("/watch")
      );
    }
    return location.pathname.startsWith(path);
  };

  const navItems = [
    { to: "/", label: "Home", icon: Home },
    { to: "/analysis", label: "Analysis", icon: BarChart3 },
    { to: "/academics", label: "Academics", icon: BookOpen },
    { to: "/courses", label: "Free Courses", icon: GraduationCap },
    { to: "/resources", label: "Resources", icon: FolderKanban },
    { to: "/ai-tools", label: "AI Tools", icon: Cpu },
    { to: "/guided-labs", label: "Guided Labs", icon: FlaskConical },
    { to: "/virtual-labs", label: "Virtual Labs", icon: MonitorPlay },
    { to: "/visual-represent", label: "Visual Represent", icon: Presentation },
    { to: "/technical-bodies", label: "Technical Bodies", icon: Library },
    { to: "/swayam-portal", label: "SWAYAM Portal", icon: Globe },
    { to: "/student-perks", label: "Student Perks", icon: Award },
    { to: "/tech-jobs", label: "Tech Jobs", icon: Briefcase },
    { to: "/roadmaps", label: "Open Source & Software Repository", icon: Compass },
    { to: "/live-news", label: "Live News", icon: Newspaper },
  ];

  const extraSections = [
    ...(isAdmin
      ? [
          {
            title: "ADMIN RESOURCES",
            items: [
              { to: "/upload", label: "Upload Notes", icon: Upload },
              {
                to: "/upload-exam-paper",
                label: "Upload Paper",
                icon: FileText,
              },
              { to: "/my-uploads", label: "Manage Uploads", icon: FolderUp },
            ],
          },
        ]
      : []),
    {
      title: "ACCOUNT",
      items: [
        { to: "/profile", label: "Profile", icon: User },
        ...(isAdmin
          ? [
              {
                to: "/admin",
                label: "Admin Panel",
                icon: Shield,
                isAdminItem: true,
              },
            ]
          : []),
      ],
    },
  ];

  // ================= EXPANDED VIEW =================
  const renderExpandedContent = () => (
    <div className="flex flex-col h-full justify-between overflow-hidden">
      <div className="flex-1 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden py-3 px-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                active
                  ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
              }`}
            >
              <Icon
                className={`h-4.5 w-4.5 shrink-0 transition-colors duration-200 ${
                  active
                    ? "text-primary-foreground"
                    : "text-muted-foreground group-hover:text-foreground"
                }`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {/* Admin & Account Sections */}
        <div className="pt-3 space-y-3">
          {extraSections.map((section) => (
            <div key={section.title} className="space-y-0.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-3 py-1">
                {section.title}
              </div>
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200 ${
                      active
                        ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                        : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                    }`}
                  >
                    <Icon
                      className={`h-4.5 w-4.5 shrink-0 transition-colors duration-200 ${
                        active
                          ? "text-primary-foreground"
                          : item.isAdminItem
                            ? "text-primary"
                            : "text-muted-foreground group-hover:text-foreground"
                      }`}
                    />
                    <span
                      className={
                        item.isAdminItem && !active
                          ? "text-primary font-medium"
                          : ""
                      }
                    >
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Log out / Sign in button */}
      <div className="p-2.5">
        {user ? (
          <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition duration-200"
          >
            <LogOut className="h-4.5 w-4.5 shrink-0" />
            <span>Log out</span>
          </button>
        ) : (
          <Link
            to="/login"
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-primary/10 hover:text-primary transition duration-200"
          >
            <LogIn className="h-4.5 w-4.5 shrink-0" />
            <span>Sign in</span>
          </Link>
        )}
      </div>
    </div>
  );

  // ================= COLLAPSED VIEW (MINI ICON RAIL) =================
  const renderCollapsedContent = () => (
    <div className="flex flex-col h-full justify-between items-center py-2 overflow-hidden select-none">
      <div className="flex-1 w-full space-y-1.5 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden px-2 flex flex-col items-center">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-label={item.label}
              title={item.label}
              className={`flex items-center justify-center w-9 h-9 rounded-xl ${
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
              }`}
            >
              <Icon className="h-4.5 w-4.5" aria-hidden="true" />
            </Link>
          );
        })}

        <div className="w-6 border-t border-border/60 my-1" />

        {extraSections.flatMap((section) =>
          section.items.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-label={item.label}
                title={item.label}
                className={`flex items-center justify-center w-9 h-9 rounded-xl ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                }`}
              >
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
              </Link>
            );
          }),
        )}
      </div>

      <div className="pt-1 w-full flex justify-center">
        {user ? (
          <button
            type="button"
            onClick={signOut}
            aria-label="Log out"
            title="Log out"
            className="flex items-center justify-center w-9 h-9 rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        ) : (
          <Link
            to="/login"
            aria-label="Sign in"
            title="Sign in"
            className="flex items-center justify-center w-9 h-9 rounded-xl text-muted-foreground hover:bg-primary/10 hover:text-primary"
          >
            <LogIn className="h-4.5 w-4.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* ================= MOBILE DRAWER / OVERLAY ================= */}
      <div
        className={`fixed inset-0 z-50 flex md:hidden transition-opacity duration-200 ${
          mobileOpen
            ? "pointer-events-auto opacity-100 visible"
            : "pointer-events-none opacity-0 invisible"
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur transition-opacity duration-200"
          onClick={() => setMobileOpen && setMobileOpen(false)}
        />

        <aside
          className={`fixed top-0 bottom-0 z-10 flex h-full w-[280px] max-w-[85vw] flex-col bg-card shadow-2xl overflow-hidden transition-all duration-200 ${
            mobileOpen ? "left-0" : "-left-full"
          }`}
        >
          <div className="flex h-14 items-center justify-between border-b px-4">
            <Link to="/" className="flex items-center gap-2.5">
              <img
                src={collegeLogo}
                alt="CampusOrbit Logo"
                width={32}
                height={32}
                decoding="async"
                className="h-8 w-8 rounded-lg object-cover"
              />
              <div>
                <div className="font-display text-sm font-bold leading-none">
                  CampusOrbit
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5">
                  Amrita Sai Institute
                </div>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen && setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-8 w-8"
              title="Close menu"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-hidden">
            {renderExpandedContent()}
          </div>
        </aside>
      </div>

      {/* ================= DESKTOP SIDEBAR ================= */}
      <aside
        className={`hidden md:flex flex-col sticky top-14 h-[calc(100vh-3.5rem)] shrink-0 bg-card/95 backdrop-blur-md z-30 transition-all duration-200 overflow-hidden ${
          isCollapsed ? "w-[72px]" : "w-64"
        }`}
      >
        {isCollapsed ? renderCollapsedContent() : renderExpandedContent()}
      </aside>
    </>
  );
};

export default Sidebar;
