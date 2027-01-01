import { Suspense, lazy, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Mic, Bot, ScrollText, FileSearch, LayoutGrid, ArrowRight, ArrowLeft, ShieldAlert } from "lucide-react";
import { api, getStoredToken } from "@/lib/api";

const AI_GATED_TABS = new Set(["mock-interview", "resume-analyzer"]);

const MockVivaPage = lazy(() => import("@/pages/MockVivaPage"));
const MockInterviewPage = lazy(() => import("@/pages/MockInterviewPage"));
const ResumeBuilderPage = lazy(() => import("@/pages/ResumeBuilderPage"));
const ResumeAnalyzerPage = lazy(() => import("@/pages/ResumeAnalyzerPage"));

const TABS = [
  { id: "overview", label: "All AI Tools", icon: LayoutGrid },
  { id: "mock-viva", label: "Mock Lab Viva", icon: Mic },
  { id: "mock-interview", label: "Mock Interview", icon: Bot },
  { id: "resume-builder", label: "Resume Builder", icon: ScrollText },
  { id: "resume-analyzer", label: "Resume Analyzer", icon: FileSearch },
];

const VivaIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <circle cx="20" cy="7" r="1.5" fill="#2DD4BF" />
    <circle cx="26" cy="5" r="2" fill="#2DD4BF" />
    <circle cx="28" cy="10" r="1.2" fill="#2DD4BF" />
    <path d="M19 13h10M21 13v7.5L13.5 34a2.5 2.5 0 0 0 2.1 3.8h16.8a2.5 2.5 0 0 0 2.1-3.8L27 20.5V13" stroke="#1E3A5F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M16.2 29.5h15.6l2.2 4a1.5 1.5 0 0 1-1.3 2.3H15.3a1.5 1.5 0 0 1-1.3-2.3l2.2-4Z" fill="#38BDF8"fillOpacity="0.35"/>
    <path d="M13 24a11 11 0 0 1 22 0" stroke="#0F766E" strokeWidth="2" strokeLinecap="round"/>
    <rect x="10" y="22" width="4" height="7" rx="2" fill="#0F766E" />
    <rect x="34" y="22" width="4" height="7" rx="2" fill="#0F766E" />
    <path d="M36 29c0 3.5-2.5 5-6 5h-3" stroke="#0F766E" strokeWidth="1.8" strokeLinecap="round"/>
  </svg>
);

const InterviewIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <path d="M8 14a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H17l-5 4v-4h0a4 4 0 0 1-4-4V14Z" fill="#4F46E5"/>
    <path d="M16 16l-3 3 3 3M24 16l3 3-3 3M21 15l-2 8" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M22 30a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-2v3.5L29.5 40H26a4 4 0 0 1-4-4v-6Z" fill="#A5B4FC" />
    <path d="M26 11a9 9 0 0 1 9 9v3" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
    <rect x="33" y="19" width="4" height="6" rx="2" fill="#1E293B" />
  </svg>
);

const ResumeBuilderIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <path d="M12 8a3 3 0 0 1 3-3h14l7 7v27a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V8Z" fill="#FFF1F2" stroke="#9F1239" strokeWidth="2" strokeLinejoin="round" />
    <path d="M29 5v7h7" stroke="#9F1239" strokeWidth="2" strokeLinejoin="round" />
    <rect x="16" y="14" width="9" height="10" rx="1.5" fill="#FDA4AF" />
    <circle cx="20.5" cy="17.5" r="2" fill="#9F1239" />
    <path d="M17.5 22.5c.8-1.5 5.2-1.5 6 0" stroke="#9F1239" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M28 16h4M28 20h4M16 28h12M16 32h9" stroke="#BE123C" strokeWidth="2" strokeLinecap="round" />
    <path d="M26 35l10.5-10.5a2.1 2.1 0 0 1 3 3L29 38l-4 1 1-4Z" fill="#FB7185" stroke="#881337" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

const ResumeAnalyzerIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <path d="M8 12c0-1.5 1.2-2.5 2.7-2.2L24 12v25l-13.3-2.5A2.5 2.5 0 0 1 8 32V12Z" fill="#F5F3FF" stroke="#4C1D95" strokeWidth="2" strokeLinejoin="round"/>
    <path d="M40 12c0-1.5-1.2-2.5-2.7-2.2L24 12v25l13.3-2.5A2.5 2.5 0 0 0 40 32V12Z" fill="#EDE9FE" stroke="#4C1D95" strokeWidth="2" strokeLinejoin="round"/>
    <rect x="12" y="15" width="7" height="8" rx="1" fill="#C4B5FD" />
    <path d="M12 27h8M12 31h6" stroke="#6D28D9" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M27 25v-4M31 25v-7M35 25v-10" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="32" cy="27" r="6" fill="#FFFFFF" stroke="#4C1D95" strokeWidth="2" />
    <path d="M36.5 31.5L41 36" stroke="#4C1D95" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

const AI_TOOL_ITEMS = [
  {
    id: "mock-viva",
    tag: "VIVA PREP",
    title: "Mock Lab Viva",
    desc: "Practice branch-wise lab viva and final-year project questions with AI examiner tips.",
    Illustration: VivaIllustration,
    tileClass:
      "bg-emerald-50/90 border-emerald-100/90 hover:border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800/40 dark:hover:border-emerald-700/60",
  },
  {
    id: "mock-interview",
    tag: "PREPARE",
    title: "Mock Interview",
    desc: "Practice coding, system design, and behavioral interviews with real-time readiness feedback.",
    Illustration: InterviewIllustration,
    tileClass:
      "bg-blue-50/90 border-blue-100/90 hover:border-blue-200 dark:bg-blue-950/30 dark:border-blue-800/40 dark:hover:border-blue-700/60",
  },
  {
    id: "resume-builder",
    tag: "BUILD",
    title: "Resume Builder",
    desc: "Create a clean, ATS-friendly engineering resume with live preview and instant PDF export.",
    Illustration: ResumeBuilderIllustration,
    tileClass:
      "bg-rose-50/90 border-rose-100/90 hover:border-rose-200 dark:bg-rose-950/30 dark:border-rose-800/40 dark:hover:border-rose-700/60",
  },
  {
    id: "resume-analyzer",
    tag: "ANALYZE",
    title: "Resume Analyzer",
    desc: "Upload your resume to get an instant ATS score, keyword gaps, and actionable improvements.",
    Illustration: ResumeAnalyzerIllustration,
    tileClass:
      "bg-violet-50/90 border-violet-100/90 hover:border-violet-200 dark:bg-violet-950/30 dark:border-violet-800/40 dark:hover:border-violet-700/60",
  },
];

const AiToolsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "overview";
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : "overview"
  );
  const [aiAccess, setAiAccess] = useState({
    enabled: true,
    reason: "ok",
    userYear: null,
  });

  useEffect(() => {
    let cancelled = false;
    if (!getStoredToken()) return undefined;
    api.career
      .getAiAccess()
      .then((res) => {
        if (!cancelled && res?.data) {
          setAiAccess({
            enabled: res.data.enabled !== false,
            reason: res.data.reason || "ok",
            userYear: res.data.userYear || null,
          });
        }
      })
      .catch(() => {
        // Leave default enabled on transient error; backend enforces authoritatively.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const urlTab = searchParams.get("tab") || "overview";
    if (TABS.some((t) => t.id === urlTab)) {
      setActiveTab(urlTab);
    }
  }, [searchParams]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    if (tabId === "overview") {
      setSearchParams({});
    } else {
      setSearchParams({ tab: tabId });
    }
  };

  const isAiBlocked = !aiAccess.enabled;
  const aiBlockedMessage =
    aiAccess.reason === "global_disabled"
      ? "AI features are temporarily paused for all students by an administrator."
      : aiAccess.reason === "year_disabled"
        ? `AI features are currently disabled for Year ${aiAccess.userYear || ""} students by an administrator.`
        : "AI features are currently disabled for your account by an administrator.";

  return (
    <div className="bg-background">
      {activeTab === "overview" ? (
        <div className="container mx-auto max-w-6xl px-4 py-8 sm:py-10">
          <div className="mb-7">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
              AI Tools
            </h1>
            <div className="mt-1.5 h-1 w-10 rounded-full bg-indigo-600 dark:bg-indigo-400" />
            <p className="mt-3 text-sm sm:text-base text-muted-foreground">
              Explore our curated AI-powered tools for viva preparation, mock interviews, and resume optimization.
            </p>
          </div>

          {isAiBlocked && (
            <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200">
              <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="font-semibold">AI Access Disabled</p>
                <p className="mt-0.5 opacity-90">{aiBlockedMessage}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {AI_TOOL_ITEMS.map(({ id, tag, title, desc, Illustration, tileClass }) => {
              const disabledByAdmin = isAiBlocked && AI_GATED_TABS.has(id);
              return (
                <button
                  key={id}
                  type="button"
                  disabled={disabledByAdmin}
                  onClick={() => handleTabChange(id)}
                  className={`group flex items-center gap-3 sm:gap-5 rounded-2xl border p-4 sm:p-6 text-left shadow-xs transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${tileClass} ${
                    disabledByAdmin
                      ? "opacity-60 cursor-not-allowed"
                      : "hover:-translate-y-0.5 hover:shadow-md"
                  }`}
                >
                  <div className="flex h-20 w-20 sm:h-24 sm:w-24 shrink-0 flex-col items-center justify-center gap-1 sm:gap-1.5 rounded-xl bg-white dark:bg-card/90 p-2 shadow-xs">
                    <Illustration />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      {tag}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-foreground leading-snug">
                        {title}
                      </h2>
                      {disabledByAdmin && (
                        <span className="inline-flex items-center rounded-full border border-destructive/30 bg-destructive/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-destructive">
                          Off
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-muted-foreground leading-relaxed">
                      {desc}
                    </p>
                  </div>

                  <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full bg-white dark:bg-card/90 text-slate-700 dark:text-foreground shadow-xs transition-transform duration-200 group-hover:translate-x-1">
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          <div className="border-b border-border bg-card/50">
            <div className="container mx-auto max-w-7xl px-4 py-3.5">
              <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
                AI Tools
              </h1>
            </div>
          </div>
          <div className="container mx-auto max-w-7xl px-4 pt-4">
            <button type="button" onClick={() => handleTabChange("overview")} className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-9 rounded-md px-3 gap-1.5 text-muted-foreground hover:text-foreground -ml-2 mb-2">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to AI Tools
            </button>
            {isAiBlocked && AI_GATED_TABS.has(activeTab) ? (
              <div className="my-8 flex flex-col items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/10 p-8 text-center">
                <ShieldAlert className="h-10 w-10 text-amber-600 dark:text-amber-400 mb-3" />
                <h2 className="text-lg font-semibold text-foreground">
                  AI Access Disabled
                </h2>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">
                  {aiBlockedMessage}
                </p>
              </div>
            ) : (
              <Suspense
                fallback={
                  <div className="flex min-h-[40vh] items-center justify-center">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  </div>
                }>
                {activeTab === "mock-viva" && <MockVivaPage />}
                {activeTab === "mock-interview" && <MockInterviewPage />}
                {activeTab === "resume-builder" && <ResumeBuilderPage />}
                {activeTab === "resume-analyzer" && <ResumeAnalyzerPage />}
              </Suspense>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default AiToolsPage;
