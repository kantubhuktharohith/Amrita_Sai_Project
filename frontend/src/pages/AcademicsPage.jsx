import { Suspense, lazy, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BookOpen, HardDrive, Video } from "lucide-react";

const BrowsePage = lazy(() => import("@/pages/BrowsePage"));
const TeachmintClassPage = lazy(() => import("@/pages/TeachmintClassPage"));
const DriveLinksPage = lazy(() => import("@/pages/DriveLinksPage"));

const TABS = [
  { id: "class-notes", label: "Class Notes", icon: BookOpen },
  { id: "teachmint-class", label: "Teachmint Class", icon: Video },
  { id: "drive-links", label: "Drive Links", icon: HardDrive },
];

const AcademicsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "class-notes";
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : "class-notes",
  );

  useEffect(() => {
    const urlTab = searchParams.get("tab");
    if (urlTab && TABS.some((t) => t.id === urlTab)) {
      setActiveTab(urlTab);
    }
  }, [searchParams]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams(tabId === "class-notes" ? {} : { tab: tabId });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-card/50">
        <div className="container mx-auto max-w-7xl px-4 pt-6">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground mb-4">
            Academics
          </h1>

          <div className="flex gap-2 overflow-x-auto scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button key={tab.id} type="button" onClick={() => handleTabChange(tab.id)} className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
                    active
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}>
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="flex min-h-[40vh] items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        }
      >
        {activeTab === "class-notes" ? (
          <BrowsePage />
        ) : activeTab === "teachmint-class" ? (
          <TeachmintClassPage />
        ) : (
          <DriveLinksPage />
        )}
      </Suspense>
    </div>
  );
};

export default AcademicsPage;
