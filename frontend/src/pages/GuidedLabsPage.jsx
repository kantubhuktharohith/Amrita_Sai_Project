import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  FlaskConical,
  Code2,
  ShieldCheck,
  BrainCircuit,
  Activity,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const LAB_CATEGORIES = [
  { id: "all", label: "All Labs", icon: FlaskConical },
  { id: "programming", label: "Programming", icon: Code2 },
  { id: "cyber", label: "Cyber", icon: ShieldCheck },
  { id: "ai", label: "AI/ML", icon: BrainCircuit },
  { id: "stat", label: "Stat Simulation", icon: Activity },
];

const ProgrammingIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <path
      d="M15 26a7 7 0 0 1-.5-13.9A9 9 0 0 1 32 14a6 6 0 0 1 1 11.9H15Z"
      fill="#BAE6FD"
      stroke="#0369A1"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M16 25l-6 5 6 5M32 25l6 5-6 5M26 23l-4 14"
      stroke="#0F766E"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const CyberIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <path
      d="M24 6L10 11.5v10.8c0 9 5.9 16.9 14 19.7 8.1-2.8 14-10.7 14-19.7V11.5L24 6Z"
      fill="#DBEAFE"
      stroke="#1E3A8A"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <rect x="18" y="19" width="12" height="10" rx="2" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="1.8" />
    <path d="M20.5 19v-3a3.5 3.5 0 0 1 7 0v3" stroke="#1E3A8A" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="24" cy="24" r="1.4" fill="#FFFFFF" />
    <rect x="25" y="27" width="14" height="11" rx="2" fill="#1E293B" stroke="#FFFFFF" strokeWidth="1.5" />
    <path d="M28.5 31l2.5 2-2.5 2M33 35h3" stroke="#38BDF8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const AiMlIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <path
      d="M11 16l9-5 9 6M11 26l9-5 9 5M11 35l9-4 9-5M20 11v20M11 16v19"
      stroke="#BE123C"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <circle cx="11" cy="16" r="2.5" fill="#FDA4AF" stroke="#9F1239" strokeWidth="1.5" />
    <circle cx="11" cy="26" r="2.5" fill="#FDA4AF" stroke="#9F1239" strokeWidth="1.5" />
    <circle cx="11" cy="35" r="2.5" fill="#FDA4AF" stroke="#9F1239" strokeWidth="1.5" />
    <circle cx="20" cy="11" r="2.5" fill="#FDA4AF" stroke="#9F1239" strokeWidth="1.5" />
    <circle cx="20" cy="21" r="2.5" fill="#FDA4AF" stroke="#9F1239" strokeWidth="1.5" />
    <circle cx="20" cy="31" r="2.5" fill="#FDA4AF" stroke="#9F1239" strokeWidth="1.5" />
    <path
      d="M32 12a6 6 0 0 1 6 6c1.8 1 2.5 3.5 1.5 5.5A5 5 0 0 1 35 30h-4V12h1Z"
      fill="#FFE4E6"
      stroke="#9F1239"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M34 17c1.5 0 2.5 1 2.5 2.5M34 23c1.2 0 2 1 2 2" stroke="#BE123C" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const StatSimulationIllustration = () => (
  <svg viewBox="0 0 48 48" fill="none" className="h-11 w-11" aria-hidden="true">
    <path d="M8 38h32M8 10v28" stroke="#4C1D95" strokeWidth="2" strokeLinecap="round" />
    <path
      d="M10 38c4 0 6.5-18 11.5-18s7.5 18 11.5 18H10Z"
      fill="#DDD6FE"
      stroke="#5B21B6"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M21.5 13v25" stroke="#6D28D9" strokeWidth="1.6" strokeDasharray="3 2" />
    <circle cx="15" cy="31" r="2" fill="#7C3AED" />
    <circle cx="21.5" cy="20" r="2" fill="#7C3AED" />
    <circle cx="28" cy="29" r="2" fill="#7C3AED" />
    <path d="M31 24v14M35 20v18M39 27v11" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

const OVERVIEW_ITEMS = [
  {
    id: "programming",
    tag: "CODE & CLOUD",
    title: "Programming",
    desc: "Practice full-stack web development, Git workflows, CI/CD, and cloud sandboxes.",
    Illustration: ProgrammingIllustration,
    tileClass:
      "bg-emerald-50/90 border-emerald-100/90 hover:border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800/40 dark:hover:border-emerald-700/60",
  },
  {
    id: "cyber",
    tag: "SECURITY",
    title: "Cyber",
    desc: "Hands-on ethical hacking rooms, Linux wargames, OWASP security, and CTF challenges.",
    Illustration: CyberIllustration,
    tileClass:
      "bg-blue-50/90 border-blue-100/90 hover:border-blue-200 dark:bg-blue-950/30 dark:border-blue-800/40 dark:hover:border-blue-700/60",
  },
  {
    id: "ai",
    tag: "AI & DATA SCIENCE",
    title: "AI/ML",
    desc: "Interactive Python, Machine Learning, Deep Learning, and LLM notebooks with free GPUs.",
    Illustration: AiMlIllustration,
    tileClass:
      "bg-rose-50/90 border-rose-100/90 hover:border-rose-200 dark:bg-rose-950/30 dark:border-rose-800/40 dark:hover:border-rose-700/60",
  },
  {
    id: "stat",
    tag: "SIMULATIONS",
    title: "Stat Simulation",
    desc: "Visual probability distributions, Monte Carlo models, RStudio cloud, and STEM simulations.",
    Illustration: StatSimulationIllustration,
    tileClass:
      "bg-violet-50/90 border-violet-100/90 hover:border-violet-200 dark:bg-violet-950/30 dark:border-violet-800/40 dark:hover:border-violet-700/60",
  },
];

const GuidedLabsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get("category") || "all";
  const [selectedCategory, setSelectedCategory] = useState(
    LAB_CATEGORIES.some((c) => c.id === initialCat) ? initialCat : "all"
  );

  useEffect(() => {
    const urlCat = searchParams.get("category") || "all";
    if (LAB_CATEGORIES.some((c) => c.id === urlCat)) {
      setSelectedCategory(urlCat);
    }
  }, [searchParams]);

  const handleCategoryChange = (catId) => {
    setSelectedCategory(catId);
    if (catId === "all") {
      setSearchParams({});
    } else {
      setSearchParams({ category: catId });
    }
  };

  const activeCategoryMeta = LAB_CATEGORIES.find(
    (c) => c.id === selectedCategory
  );
  const ActiveIcon = activeCategoryMeta?.icon || FlaskConical;

  return (
    <div className="bg-background">
      {selectedCategory === "all" ? (
        <div className="container mx-auto max-w-6xl px-4 py-8 sm:py-10">
          <div className="mb-7">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              Guided Labs
            </h1>
            <div className="mt-1.5 h-1 w-10 rounded-full bg-indigo-600 dark:bg-indigo-400" />
            <p className="mt-3 text-sm sm:text-base text-muted-foreground">
              Explore interactive hands-on labs across programming, cybersecurity, AI/ML, and statistical simulations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {OVERVIEW_ITEMS.map(({ id, tag, title, desc, Illustration, tileClass }) => (
              <button
                key={id}
                type="button"
                onClick={() => handleCategoryChange(id)}
                className={`group flex items-center gap-4 sm:gap-5 rounded-2xl border p-5 sm:p-6 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${tileClass}`}
              >
                <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-card/90 p-2 shadow-xs">
                  <Illustration />
                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 text-center leading-tight">
                    {tag}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-foreground leading-snug">
                    {title}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-muted-foreground leading-relaxed">
                    {desc}
                  </p>
                </div>

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white dark:bg-card/90 text-slate-700 dark:text-foreground shadow-xs transition-transform duration-200 group-hover:translate-x-1">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="border-b border-border bg-card/50">
            <div className="container mx-auto max-w-7xl px-4 py-3.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
                Guided Labs
              </h1>
            </div>
          </div>

          <div className="container mx-auto max-w-7xl px-4 py-5 space-y-6">
            <div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleCategoryChange("all")}
                className="gap-1.5 text-muted-foreground hover:text-foreground -ml-2"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to Guided Labs
              </Button>
            </div>

            <div className="rounded-2xl border border-dashed border-border bg-card/50 p-14 text-center">
              <ActiveIcon
                className="h-9 w-9 text-muted-foreground mx-auto mb-3"
                aria-hidden="true"
              />
              <h2 className="font-display text-xl font-bold text-foreground">
                {activeCategoryMeta?.label} Labs
              </h2>
              <p className="text-sm text-muted-foreground mt-1.5">
                No labs have been added yet.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default GuidedLabsPage;
