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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
            <Input
              placeholder="Search viva questions or topics..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-10 text-xs bg-background"
            />
          </div>
          <Link to="/mock-interview">
            <Button
              size="sm"
              className="bg-hero-gradient text-white text-xs font-semibold h-10 gap-1.5 w-full sm:w-auto"
            >
              <Bot className="h-4 w-4" />
              Live AI Practice
            </Button>
          </Link>
        </div>
      </div>

      {/* Branch Filter Pills */}
      <div className="flex flex-wrap gap-1.5 sm:gap-2">
        {BRANCH_PILLS.map((b) => (
          <Button
            key={b.value}
            size="sm"
            variant={selectedBranch === b.value ? "default" : "outline"}
            onClick={() => handleBranchChange(b.value)}
            className={`text-xs rounded-xl ${
              selectedBranch === b.value
                ? "bg-hero-gradient text-white border-transparent shadow-sm"
                : ""
            }`}
          >
            {b.label}
          </Button>
        ))}
      </div>

      {/* Subject Chips & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div className="flex flex-wrap gap-1.5">
          {subjectNames.map((subj) => (
            <Button
              key={subj}
              size="sm"
              variant={selectedSubject === subj ? "secondary" : "ghost"}
              onClick={() => setSelectedSubject(subj)}
              className="h-8 text-xs rounded-lg"
            >
              {subj}
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            <strong className="text-foreground">{totalQuestions}</strong>{" "}
            questions
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={toggleAllAnswers}
            className="h-8 text-xs gap-1.5"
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
          </Button>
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
                            <Badge
                              variant="outline"
                              className={`text-[10px] py-0 h-5 ${
                                DIFFICULTY_STYLES[item.difficulty] || ""
                              }`}
                            >
                              {item.difficulty}
                            </Badge>
                          </div>
                          <h3 className="text-sm sm:text-base font-semibold text-foreground leading-snug">
                            {item.question}
                          </h3>
                        </div>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleReveal(item.id)}
                          className="h-8 text-xs gap-1 shrink-0"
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
                        </Button>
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
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearch("");
              setSelectedSubject("All");
            }}
            className="text-xs"
          >
            Reset Filters
          </Button>
        </div>
      )}
    </div>
  );
};

export default MockVivaPage;
