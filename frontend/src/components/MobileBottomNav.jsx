import { Link, useLocation } from "react-router-dom";
import { Home, Compass, Users, Activity, BookOpen } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
const tabs = [
    { to: "/", icon: Home, label: "Home" },
    { to: "/courses", icon: BookOpen, label: "Courses" },
    { to: "/roadmaps", icon: Compass, label: "Roadmaps" },
    { to: "/community", icon: Users, label: "Community" },
    { to: "/analysis", icon: Activity, label: "Analysis" },
];
const MobileBottomNav = () => {
    const location = useLocation();
    const { user } = useAuth();
    const isActive = (path) => {
        if (path === "/")
            return location.pathname === "/";
        return location.pathname.startsWith(path);
    };
    const getProfileLink = () => (user ? "/profile" : "/login");
    return (<nav aria-label="Mobile navigation" className="fixed bottom-0 left-0 right-0 z-50 border-t bg-card/95 backdrop-blur-md md:hidden safe-area-bottom">
      <div className="flex items-center justify-around h-14">
        {tabs.map((tab) => {
            const targetTo = tab.to === "/profile" ? getProfileLink() : tab.to;
            const active = isActive(tab.to === "/profile" ? (user ? "/profile" : "/login") : tab.to);
            return (<Link key={tab.label} to={targetTo} aria-current={active ? "page" : undefined} className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-medium transition-colors ${active ? "text-primary" : "text-muted-foreground"}`}>
              <tab.icon className={`h-5 w-5 ${active ? "text-primary" : ""}`} aria-hidden="true" />
              {tab.label}
            </Link>);
        })}
      </div>
    </nav>);
};
export default MobileBottomNav;
