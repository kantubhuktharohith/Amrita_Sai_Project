import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Eye,
  EyeOff,
  Lightbulb,
  Mic,
  Bot,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { BRANCH_PILLS } from "@/data/academicConstants";
import { VIVA_SUBJECTS_BY_BRANCH } from "@/data/vivaData";

const DIFFICULTY_STYLES = {
  Basic:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  Intermediate:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  Advanced:
    "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20",
};

const MockVivaPage = () => {
  const [selectedBranch, setSelectedBranch] = useState(BRANCH_PILLS[0].value);
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [search, setSearch] = useState("");
  const [revealedIds, setRevealedIds] = useState({});
  const [showAllAnswers, setShowAllAnswers] = useState(false);

  const branchSubjects = useMemo(
    () => VIVA_SUBJECTS_BY_BRANCH[selectedBranch] || [],
    [selectedBranch],
  );

  const subjectNames = useMemo(
    () => ["All", ...branchSubjects.map((s) => s.subject)],
    [branchSubjects],
  );

  const handleBranchChange = (branchValue) => {
    setSelectedBranch(branchValue);
    setSelectedSubject("All");
  };

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return branchSubjects
      .filter(
        (group) =>
          selectedSubject === "All" || group.subject === selectedSubject,
      )
      .map((group) => ({
        ...group,
        questions: group.questions.filter(
          (item) =>
            !q ||
            item.question.toLowerCase().includes(q) ||
            item.answer.toLowerCase().includes(q) ||
            group.subject.toLowerCase().includes(q),
        ),
      }))
      .filter((group) => group.questions.length > 0);
  }, [branchSubjects, selectedSubject, search]);

  const totalQuestions = useMemo(
    () => filteredGroups.reduce((sum, g) => sum + g.questions.length, 0),
    [filteredGroups],
  );

  const toggleReveal = (id) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAllAnswers = () => {
    setShowAllAnswers((prev) => !prev);
  };

  return (
    <div className="min-h-full py-8 px-4 md:px-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <Mic className="h-3.5 w-3.5" />
            <span>Lab &amp; Project Viva Prep</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Mock Viva Questions
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Practice branch-wise lab viva and final year project questions with
            examiner tips.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              placeholder="Search viva questions or topics..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pl-9 text-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
          <Link to="/mock-interview">
            <button
              type="button"
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 bg-hero-gradient text-white h-10 px-3 w-full sm:w-auto"
            >
              <Bot className="h-4 w-4" />
              Live AI Practice
            </button>
          </Link>
        </div>
      </div>

      {/* Branch Filter Pills */}
      <div className="flex flex-wrap gap-1.5 sm:gap-2">
        {BRANCH_PILLS.map((b) => (
          <button
            key={b.value}
            type="button"
            onClick={() => handleBranchChange(b.value)}
            className={`inline-flex items-center justify-center gap-2 whitespace-nowrap text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-9 px-3 rounded-xl ${
              selectedBranch === b.value
                ? "bg-primary text-primary-foreground hover:bg-primary/90 bg-hero-gradient text-white border-transparent shadow-sm"
                : "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
            }`}
          >
            {b.label}
          </button>
        ))}
      </div>

      {/* Subject Chips & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div className="flex flex-wrap gap-1.5">
          {subjectNames.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSelectedSubject(subj)}
              className={`inline-flex items-center justify-center gap-2 whitespace-nowrap text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 px-3 h-8 rounded-lg ${
                selectedSubject === subj
                  ? "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                  : "hover:bg-accent hover:text-accent-foreground"
              }`}
            >
              {subj}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            <strong className="text-foreground">{totalQuestions}</strong>{" "}
            questions
          </span>
          <button
            type="button"
            onClick={toggleAllAnswers}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-8 px-3"
          >
            {showAllAnswers ? (
              <>
                <EyeOff className="h-3.5 w-3.5" /> Hide All Answers
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" /> Show All Answers
              </>
            )}
          </button>
        </div>
      </div>

      {/* Questions List */}
      {filteredGroups.length > 0 ? (
        <div className="space-y-6">
          {filteredGroups.map((group) => (
            <section key={group.subject} className="space-y-3">
              <h2 className="font-display text-lg font-bold text-foreground">
                {group.subject}
              </h2>

              <div className="space-y-3">
                {group.questions.map((item, idx) => {
                  const isOpen =
                    showAllAnswers || Boolean(revealedIds[item.id]);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1.5 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-mono font-bold text-muted-foreground">
                              Q{idx + 1}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0 text-[10px] font-semibold transition-colors text-foreground h-5 ${
                                DIFFICULTY_STYLES[item.difficulty] || ""
                              }`}
                            >
                              {item.difficulty}
                            </span>
                          </div>
                          <h3 className="text-sm sm:text-base font-semibold text-foreground leading-snug">
                            {item.question}
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleReveal(item.id)}
                          className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-8 px-3 shrink-0"
                        >
                          {isOpen ? (
                            <>
                              Hide <ChevronUp className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              Answer <ChevronDown className="h-3.5 w-3.5" />
                            </>
                          )}
                        </button>
                      </div>

                      {isOpen && (
                        <div className="pt-3 border-t border-border/60 space-y-2.5 animate-fade-in">
                          <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed">
                            {item.answer}
                          </p>
                          {item.tip && (
                            <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 border border-amber-500/20 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                              <Lightbulb className="h-4 w-4 shrink-0 mt-0.5" />
                              <span>
                                <strong>Examiner Tip:</strong> {item.tip}
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border bg-card p-12 text-center space-y-3">
          <Mic className="h-10 w-10 text-muted-foreground mx-auto opacity-60" />
          <h3 className="font-semibold text-base">No viva questions found</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            No questions matched &quot;{search}&quot;. Try clearing your search
            filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setSelectedSubject("All");
            }}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
};

export default MockVivaPage;
