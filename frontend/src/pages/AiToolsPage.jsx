import { Suspense, lazy, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Mic,
  Bot,
  ScrollText,
  FileSearch,
  Sparkles,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const MockVivaPage = lazy(() => import("@/pages/MockVivaPage"));
const MockInterviewPage = lazy(() => import("@/pages/MockInterviewPage"));
const ResumeBuilderPage = lazy(() => import("@/pages/ResumeBuilderPage"));

const TABS = [
  { id: "overview", label: "All AI Tools", icon: Sparkles },
  { id: "mock-viva", label: "Mock Lab Viva", icon: Mic },
  { id: "mock-interview", label: "Mock Interview", icon: Bot },
  { id: "resume-builder", label: "Resume Builder", icon: ScrollText },
  { id: "resume-analyzer", label: "Resume Analyzer", icon: FileSearch },
];

const AI_TOOL_CARDS = [
  {
    id: "mock-viva",
    tag: "VIVA PREP",
    title: "Mock Lab Viva",
    desc: "Practice branch-wise lab viva and final-year project questions with AI examiner tips.",
    action: "Start mock lab viva",
    image: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=80",
    alt: "Students preparing for lab viva questions",
  },
  {
    id: "mock-interview",
    tag: "PREPARE",
    title: "Mock Interview",
    desc: "Practice coding, system design, and behavioral interviews with real-time readiness feedback.",
    action: "Start mock interview",
    image: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=800&auto=format&fit=crop&q=80",
    alt: "Student practicing an AI mock interview with readiness gauge",
  },
  {
    id: "resume-builder",
    tag: "BUILD",
    title: "Resume Builder",
    desc: "Create a clean, ATS-friendly engineering resume with live preview and instant PDF export.",
    action: "Open resume builder",
    image: "https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=800&auto=format&fit=crop&q=80",
    alt: "Engineering student building a technical resume",
  },
  {
    id: "resume-analyzer",
    tag: "ANALYZE",
    title: "Resume Analyzer",
    desc: "Upload your resume to get an instant ATS score, keyword gaps, and actionable improvements.",
    action: "Analyze your resume",
    image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80",
    alt: "Resume ATS score analysis dashboard",
  },
];

const AiToolsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "overview";
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : "overview"
  );

  useEffect(() => {
    const urlTab = searchParams.get("tab") || "overview";
    if (TABS.some((t) => t.id === urlTab)) {
      setActiveTab(urlTab);
    }
  }, [searchParams]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    if (tabId === "resume-analyzer") {
      setSearchParams({ tab: tabId, mode: "analyzer" });
    } else if (tabId === "resume-builder") {
      setSearchParams({ tab: tabId, mode: "builder" });
    } else if (tabId === "overview") {
      setSearchParams({});
    } else {
      setSearchParams({ tab: tabId });
    }
  };

  return (
    <div className="bg-background">
      <div className="border-b border-border bg-card/50">
        <div className="container mx-auto max-w-7xl px-4 py-3.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            AI Tools
          </h1>
        </div>
      </div>

      {activeTab === "overview" ? (
        <div className="container mx-auto max-w-7xl px-4 py-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {AI_TOOL_CARDS.map((card, idx) => (
              <button
                key={card.id}
                type="button"
                onClick={() => handleTabChange(card.id)}
                className="group text-left flex flex-col h-full rounded-xl border border-border/70 bg-card overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-300/80 dark:hover:border-emerald-600/50 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="relative h-28 sm:h-32 w-full overflow-hidden bg-muted">
                  <img
                    src={card.image}
                    alt={card.alt}
                    className="h-full w-full object-cover group-hover:scale-103 transition-transform duration-300"
                    loading={idx < 2 ? "eager" : "lazy"}
                  />
                  <div className="absolute top-2.5 left-2.5">
                    <span className="rounded-md bg-white/95 dark:bg-black/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-foreground shadow-xs backdrop-blur-xs">
                      {card.tag}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 flex flex-col justify-between flex-1 w-full">
                  <div>
                    <h2 className="font-display text-base font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
                      {card.title}
                    </h2>
                    <p className="text-xs text-muted-foreground mt-1 leading-snug line-clamp-2">
                      {card.desc}
                    </p>
                  </div>

                  <div className="pt-3 mt-auto flex items-center justify-between text-xs font-semibold text-foreground group-hover:text-primary transition-colors w-full">
                    <span>{card.action}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transform group-hover:translate-x-1 transition-transform"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="container mx-auto max-w-7xl px-4 pt-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleTabChange("overview")}
            className="gap-1.5 text-muted-foreground hover:text-foreground -ml-2 mb-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to AI Tools
          </Button>
          <Suspense
            fallback={
              <div className="flex min-h-[40vh] items-center justify-center">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              </div>
            }
          >
            {activeTab === "mock-viva" && <MockVivaPage />}
            {activeTab === "mock-interview" && <MockInterviewPage />}
            {(activeTab === "resume-builder" ||
              activeTab === "resume-analyzer") && (
              <ResumeBuilderPage key={activeTab} />
            )}
          </Suspense>
        </div>
      )}
    </div>
  );
};

export default AiToolsPage;
