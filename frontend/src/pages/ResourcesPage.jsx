import { Suspense, lazy, useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, GraduationCap, FileSpreadsheet, Loader2, SlidersHorizontal, X } from "lucide-react";
import { api } from "@/lib/api";
import ExamPaperCard from "@/components/ExamPaperCard";
import SearchBar from "@/components/SearchBar";
import FilterPanel from "@/components/FilterPanel";
import { useIsMobile } from "@/hooks/use-mobile";
import { useDebounce } from "@/hooks/useDebounce";

const BrowseExamPapersPage = lazy(() => import("@/pages/BrowseExamPapersPage"));

const TABS = [
  { id: "exam-papers", label: "Previous Years Exam Papers", icon: GraduationCap },
  { id: "question-bank", label: "Question Bank", icon: FileSpreadsheet },
];

const ResourcesPage = () => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "exam-papers";
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : "exam-papers"
  );

  // Question Bank filter state (mirrors BrowsePage / Notes filters)
  const [qbFiltersOpen, setQbFiltersOpen] = useState(false);
  const [qbSearch, setQbSearch] = useState("");
  const debouncedQbSearch = useDebounce(qbSearch, 200);
  const [qbDepartment, setQbDepartment] = useState("all");
  const [qbSemester, setQbSemester] = useState("all");
  const [qbSubject, setQbSubject] = useState("all");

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

  const { data: questionBanks = [], isLoading: questionBanksLoading } = useQuery({
    queryKey: ["question-banks"],
    queryFn: async () => {
      const res = await api.questionBanks.list();
      return res?.data || [];
    },
    enabled: activeTab === "question-bank",
  });

  const qbSubjects = useMemo(() => {
    const subjectSet = new Set();
    questionBanks.forEach((item) => {
      if (qbDepartment !== "all" && item.department !== qbDepartment) return;
      if (qbSemester !== "all" && Number(item.semester) !== Number(qbSemester)) return;
      const trimmed = item.subject?.trim();
      if (trimmed) subjectSet.add(trimmed);
    });
    return Array.from(subjectSet).sort((a, b) => a.localeCompare(b));
  }, [questionBanks, qbDepartment, qbSemester]);

  useEffect(() => {
    if (!questionBanksLoading && qbSubject !== "all" && !qbSubjects.includes(qbSubject)) {
      setQbSubject("all");
    }
  }, [questionBanksLoading, qbSubject, qbSubjects]);

  const hasActiveQbFilters = Boolean(
    qbSearch || qbDepartment !== "all" || qbSemester !== "all" || qbSubject !== "all"
  );

  const clearQbFilters = useCallback(() => {
    setQbSearch("");
    setQbDepartment("all");
    setQbSemester("all");
    setQbSubject("all");
  }, []);

  const filteredQuestionBanks = useMemo(() => {
    const q = debouncedQbSearch.trim().toLowerCase();
    return questionBanks
      .filter((item) => {
        if (!q) return true;
        const content = `${item.title || ""} ${item.subject || ""} ${item.description || ""}`.toLowerCase();
        return content.includes(q);
      })
      .filter((item) => qbDepartment === "all" || item.department === qbDepartment)
      .filter((item) => qbSemester === "all" || Number(item.semester) === Number(qbSemester))
      .filter((item) => qbSubject === "all" || item.subject?.trim() === qbSubject);
  }, [questionBanks, debouncedQbSearch, qbDepartment, qbSemester, qbSubject]);

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-card/50">
        <div className="container mx-auto max-w-7xl px-4 pt-6">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground mb-4">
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
        <div className="container py-8">
          <div className="mb-6">
            <h2 className="font-display text-3xl font-semibold mb-1">
              Question Bank
            </h2>
          </div>

          <div className="mb-6 space-y-4">
            <SearchBar
              value={qbSearch}
              onChange={setQbSearch}
              placeholder="Search question banks..."
            />
            <div className="flex items-center gap-2 md:hidden">
              <button
                type="button"
                onClick={() => setQbFiltersOpen(!qbFiltersOpen)}
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
                {hasActiveQbFilters && (
                  <span className="ml-1 h-2 w-2 rounded-full bg-primary" />
                )}
              </button>
              {hasActiveQbFilters && (
                <button
                  type="button"
                  onClick={clearQbFilters}
                  aria-label="Clear filters"
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 px-3 text-muted-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            {(qbFiltersOpen || !isMobile) && (
              <div className="overflow-hidden">
                <div className="flex flex-wrap items-center gap-3">
                  <FilterPanel
                    department={qbDepartment}
                    semester={qbSemester}
                    subject={qbSubject}
                    subjects={qbSubjects}
                    onDepartmentChange={setQbDepartment}
                    onSemesterChange={setQbSemester}
                    onSubjectChange={setQbSubject}
                    showSubject={true}
                    showYear={false}
                  />
                  {hasActiveQbFilters && (
                    <button
                      type="button"
                      onClick={clearQbFilters}
                      className="hidden md:inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 px-3 text-muted-foreground"
                    >
                      <X className="h-3.5 w-3.5" /> Clear filters
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <p className="mb-4 min-h-5 text-sm text-muted-foreground" aria-live="polite">
            {!questionBanksLoading && filteredQuestionBanks.length > 0
              ? `${filteredQuestionBanks.length} result${filteredQuestionBanks.length !== 1 ? "s" : ""}`
              : "\u00A0"}
          </p>

          {questionBanksLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : filteredQuestionBanks.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-muted-foreground">
                {hasActiveQbFilters
                  ? "No question banks found. Try adjusting your filters."
                  : "No question banks uploaded yet."}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredQuestionBanks.map((paper) => (
                <ExamPaperCard key={paper.id} paper={paper} isQuestionBank />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ResourcesPage;
