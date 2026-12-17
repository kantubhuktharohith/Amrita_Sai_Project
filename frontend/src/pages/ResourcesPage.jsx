import { Suspense, lazy, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { GraduationCap, FileSpreadsheet, BookOpen, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const BrowseExamPapersPage = lazy(() => import("@/pages/BrowseExamPapersPage"));

const TABS = [
  { id: "exam-papers", label: "Exam Papers", icon: GraduationCap },
  { id: "question-bank", label: "Question Bank", icon: FileSpreadsheet },
];

const QUESTION_BANK_CATEGORIES = [
  {
    title: "Unit-Wise Important Questions",
    desc: "Curated 2-mark and 10-mark important questions across CSE, ECE, EEE, Mechanical, and Civil semesters.",
    to: "/exam-papers",
    action: "Browse Papers & Banks",
  },
  {
    title: "Mid-Term & Semester Model Papers",
    desc: "Previous year JNTUK / Amrita Sai internal and external question papers with subject-wise filtering.",
    to: "/exam-papers",
    action: "View Model Papers",
  },
  {
    title: "Lab Viva & Practical Question Bank",
    desc: "Prepare for external lab exams with branch-wise viva questions and examiner tips.",
    to: "/ai-tools?tab=mock-viva",
    action: "Open Mock Lab Viva",
  },
];

const ResourcesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "exam-papers";
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : "exam-papers"
  );

  useEffect(() => {
    const urlTab = searchParams.get("tab");
    if (urlTab && TABS.some((t) => t.id === urlTab)) {
      setActiveTab(urlTab);
    }
  }, [searchParams]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams(tabId === "exam-papers" ? {} : { tab: tabId });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-card/50">
        <div className="container mx-auto max-w-7xl px-4 pt-6">
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground mb-4">
            Resources
          </h1>

          <div className="flex gap-2 overflow-x-auto scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
                    active
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {activeTab === "exam-papers" ? (
        <Suspense
          fallback={
            <div className="flex min-h-[40vh] items-center justify-center">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          }
        >
          <BrowseExamPapersPage />
        </Suspense>
      ) : (
        <div className="container mx-auto max-w-7xl px-4 py-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-foreground">
                Question Bank
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Semester-wise question banks, previous papers, and lab viva
                question sets.
              </p>
            </div>
            <Link to="/academics">
              <Button variant="outline" size="sm" className="gap-1.5">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Go to Class Notes
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {QUESTION_BANK_CATEGORIES.map((item) => (
              <div
                key={item.title}
                className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-xs hover:border-primary/40 transition-all"
              >
                <div>
                  <h3 className="font-display text-lg font-bold text-foreground">
                    {item.title}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-border/60">
                  <Link
                    to={item.to}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                  >
                    <span>{item.action}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ResourcesPage;
