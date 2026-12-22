import { useState, useMemo, useEffect, useCallback } from "react";
import {
  Lightbulb,
  Mic,
  ChevronRight,
  ChevronLeft,
  Play,
  RotateCcw,
  CheckCircle2,
  Loader2,
  Shuffle,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { BRANCH_PILLS } from "@/data/academicConstants";
import { VIVA_SUBJECTS_BY_BRANCH } from "@/data/vivaData";

const DIFFICULTIES = ["All", "Basic", "Intermediate", "Advanced"];
const QUESTION_COUNTS = [5, 10, 15, 20];

const DIFFICULTY_STYLES = {
  Basic:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  Intermediate:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  Advanced:
    "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20",
};

function flattenStaticVivaBank() {
  const flat = [];
  Object.entries(VIVA_SUBJECTS_BY_BRANCH).forEach(([branch, subjects]) => {
    (subjects || []).forEach((group) => {
      (group.questions || []).forEach((q) => {
        flat.push({
          ...q,
          branch,
          subject: group.subject,
        });
      });
    });
  });
  return flat;
}

function pickRandomLocal(items, count) {
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

const STATIC_FALLBACK_QUESTIONS = flattenStaticVivaBank();

const MockVivaPage = () => {
  const [bankQuestions, setBankQuestions] = useState([]);
  const [isAdminBank, setIsAdminBank] = useState(false);
  const [loadingBank, setLoadingBank] = useState(true);

  // Setup selectors
  const [selectedBranch, setSelectedBranch] = useState("All");
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");
  const [questionCount, setQuestionCount] = useState(5);

  // Session state
  const [sessionActive, setSessionActive] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [sessionQuestions, setSessionQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [sessionAnswers, setSessionAnswers] = useState({});
  const [sessionFinished, setSessionFinished] = useState(false);

  const loadBank = useCallback(async () => {
    setLoadingBank(true);
    try {
      const res = await api.viva.list();
      const items = Array.isArray(res?.data) ? res.data : [];
      if (items.length > 0) {
        setBankQuestions(items);
        setIsAdminBank(true);
      } else {
        setBankQuestions(STATIC_FALLBACK_QUESTIONS);
        setIsAdminBank(false);
      }
    } catch {
      setBankQuestions(STATIC_FALLBACK_QUESTIONS);
      setIsAdminBank(false);
    } finally {
      setLoadingBank(false);
    }
  }, []);

  useEffect(() => {
    loadBank();
  }, [loadBank]);

  const branchOptions = useMemo(() => {
    const present = new Set(bankQuestions.map((q) => q.branch).filter(Boolean));
    const pills = BRANCH_PILLS.filter((b) => present.has(b.value));
    const extra = [...present].filter(
      (b) =>
        b !== "General / All Branches" &&
        !BRANCH_PILLS.some((p) => p.value === b),
    );
    return [
      { label: "All Departments", value: "All" },
      ...(pills.length > 0 ? pills : []),
      ...extra.map((b) => ({ label: b, value: b })),
    ];
  }, [bankQuestions]);

  const branchFiltered = useMemo(() => {
    if (selectedBranch === "All") return bankQuestions;
    return bankQuestions.filter(
      (q) =>
        q.branch === selectedBranch || q.branch === "General / All Branches",
    );
  }, [bankQuestions, selectedBranch]);

  const subjectNames = useMemo(() => {
    const unique = [
      ...new Set(branchFiltered.map((q) => q.subject).filter(Boolean)),
    ];
    return ["All", ...unique];
  }, [branchFiltered]);

  const matchingQuestions = useMemo(() => {
    return branchFiltered.filter((item) => {
      if (selectedSubject !== "All" && item.subject !== selectedSubject) {
        return false;
      }
      if (
        selectedDifficulty !== "All" &&
        item.difficulty !== selectedDifficulty
      ) {
        return false;
      }
      return true;
    });
  }, [branchFiltered, selectedSubject, selectedDifficulty]);

  const handleBranchChange = (branchValue) => {
    setSelectedBranch(branchValue);
    setSelectedSubject("All");
  };

  const startSession = async () => {
    if (matchingQuestions.length === 0) {
      toast.error("No questions available for the selected options.");
      return;
    }

    const desiredCount =
      questionCount === "all"
        ? matchingQuestions.length
        : Math.min(Number(questionCount) || 5, matchingQuestions.length);

    setSessionLoading(true);
    try {
      let picked = [];
      if (isAdminBank) {
        const res = await api.viva.getSession({
          branch: selectedBranch,
          subject: selectedSubject,
          difficulty: selectedDifficulty,
          count: desiredCount,
        });
        picked = Array.isArray(res?.data) ? res.data : [];
      }
      if (picked.length === 0) {
        picked = pickRandomLocal(matchingQuestions, desiredCount);
      }
      setSessionQuestions(picked);
      setCurrentIdx(0);
      setSessionAnswers({});
      setSessionFinished(false);
      setSessionActive(true);
    } catch {
      const picked = pickRandomLocal(matchingQuestions, desiredCount);
      setSessionQuestions(picked);
      setCurrentIdx(0);
      setSessionAnswers({});
      setSessionFinished(false);
      setSessionActive(true);
    } finally {
      setSessionLoading(false);
    }
  };

  const exitSession = () => {
    setSessionActive(false);
    setSessionFinished(false);
  };

  // ===================== COMPLETED VIVA: SHOW ALL QUESTIONS & ANSWERS =====================
  if (sessionActive && sessionFinished && sessionQuestions.length > 0) {
    const answeredCount = sessionQuestions.filter(
      (q) => (sessionAnswers[q.id] || "").trim().length > 0,
    ).length;

    return (
      <div className="min-h-full py-8 px-4 md:px-8 max-w-4xl mx-auto space-y-6">
        <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-xs text-center space-y-4">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mx-auto">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground">
              Viva Complete
            </h1>
            <p className="text-sm text-muted-foreground">
              You answered {answeredCount} of {sessionQuestions.length} question
              {sessionQuestions.length === 1 ? "" : "s"}. Review all questions
              and their answers below.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={startSession}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-hero-gradient text-white text-sm font-semibold h-10 px-5 shadow-sm hover:opacity-95 transition-opacity"
            >
              <Shuffle className="h-4 w-4" />
              Start New Viva
            </button>
            <button
              type="button"
              onClick={exitSession}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-input bg-background hover:bg-accent text-sm font-medium h-10 px-5"
            >
              Change Department / Settings
            </button>
          </div>
        </div>

        {/* All Questions & Answers Revealed After Viva */}
        <div className="space-y-3">
          <h2 className="font-display text-lg font-semibold">
            Questions &amp; Answers
          </h2>
          {sessionQuestions.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-xl border border-border/80 bg-card p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono font-bold text-muted-foreground">
                  Q{idx + 1}
                </span>
                {item.difficulty && (
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      DIFFICULTY_STYLES[item.difficulty] || ""
                    }`}
                  >
                    {item.difficulty}
                  </span>
                )}
                {item.subject && (
                  <span className="text-xs text-muted-foreground">
                    {item.subject}
                  </span>
                )}
              </div>

              <h3 className="text-sm sm:text-base font-semibold text-foreground leading-snug">
                {item.question}
              </h3>

              {(sessionAnswers[item.id] || "").trim() && (
                <div className="rounded-lg bg-muted/60 px-3.5 py-2.5 text-xs sm:text-sm text-muted-foreground">
                  <strong className="text-foreground">Your Answer:</strong>{" "}
                  {sessionAnswers[item.id]}
                </div>
              )}

              <div className="pt-2 border-t border-border/60 space-y-2">
                <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed">
                  <strong>Answer:</strong> {item.answer}
                </p>
                {item.tip && (
                  <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 border border-amber-500/20 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                    <Lightbulb className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      <strong>Tip:</strong> {item.tip}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ===================== ACTIVE VIVA: ONE QUESTION AT A TIME (NO ANSWERS) =====================
  if (sessionActive && sessionQuestions.length > 0) {
    const currentQuestion = sessionQuestions[currentIdx];
    const progressPct = ((currentIdx + 1) / sessionQuestions.length) * 100;

    return (
      <div className="min-h-full py-8 px-4 md:px-8 max-w-3xl mx-auto space-y-6">
        {/* Session Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <Mic className="h-4 w-4" />
            <span>
              Question {currentIdx + 1} of {sessionQuestions.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={startSession}
              className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-3"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Restart
            </button>
            <button
              type="button"
              onClick={exitSession}
              className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-3"
            >
              Exit
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2.5">
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-hero-gradient transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {sessionQuestions.map((q, idx) => {
              const hasAnswer = (sessionAnswers[q.id] || "").trim().length > 0;
              const isCurrent = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-8 w-8 rounded-lg text-xs font-bold border transition-all ${
                    isCurrent
                      ? "bg-primary text-primary-foreground border-primary shadow-sm"
                      : hasAnswer
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                        : "bg-card text-muted-foreground border-border hover:bg-accent"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Single Question Card (Answers hidden until viva completes) */}
        <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {currentQuestion.difficulty && (
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  DIFFICULTY_STYLES[currentQuestion.difficulty] || ""
                }`}
              >
                {currentQuestion.difficulty}
              </span>
            )}
            {currentQuestion.subject && (
              <span className="text-xs font-medium text-muted-foreground">
                {currentQuestion.subject}
              </span>
            )}
          </div>

          <h2 className="text-lg sm:text-xl font-semibold text-foreground leading-snug">
            {currentQuestion.question}
          </h2>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Your answer (optional)
            </label>
            <textarea
              rows={4}
              value={sessionAnswers[currentQuestion.id] || ""}
              onChange={(e) =>
                setSessionAnswers((prev) => ({
                  ...prev,
                  [currentQuestion.id]: e.target.value,
                }))
              }
              placeholder="Write your answer here. All answers will be revealed after you finish the viva."
              className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background hover:bg-accent disabled:opacity-50 text-sm font-medium h-10 px-4"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>

          {currentIdx < sessionQuestions.length - 1 ? (
            <button
              type="button"
              onClick={() =>
                setCurrentIdx((i) => Math.min(sessionQuestions.length - 1, i + 1))
              }
              className="inline-flex items-center gap-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-semibold h-10 px-5"
            >
              Next Question <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSessionFinished(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-hero-gradient text-white hover:opacity-95 text-sm font-semibold h-10 px-5"
            >
              <CheckCircle2 className="h-4 w-4" /> Finish Viva &amp; View Answers
            </button>
          )}
        </div>
      </div>
    );
  }

  // ===================== MAIN SETUP PAGE (NO QUESTION LISTING) =====================
  return (
    <div className="min-h-full py-10 px-4 md:px-8 max-w-2xl mx-auto">
      <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Mock Lab Viva
          </h1>
          <p className="text-sm text-muted-foreground">
            Select your department and start the viva. Answers are shown after
            you finish.
          </p>
        </div>

        {loadingBank ? (
          <div className="py-10 text-center space-y-2">
            <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
            <p className="text-xs text-muted-foreground">Loading viva setup...</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Department */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">
                Department
              </label>
              <select
                value={selectedBranch}
                onChange={(e) => handleBranchChange(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {branchOptions.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Subject */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">
                Subject
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {subjectNames.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj === "All" ? "All Subjects" : subj}
                  </option>
                ))}
              </select>
            </div>

            {/* Difficulty & Number of Questions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Difficulty
                </label>
                <select
                  value={selectedDifficulty}
                  onChange={(e) => setSelectedDifficulty(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {d === "All" ? "All Difficulties" : d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Questions
                </label>
                <select
                  value={questionCount}
                  onChange={(e) =>
                    setQuestionCount(
                      e.target.value === "all" ? "all" : Number(e.target.value),
                    )
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {QUESTION_COUNTS.map((n) => (
                    <option key={n} value={n}>
                      {n} Questions
                    </option>
                  ))}
                  <option value="all">
                    All ({matchingQuestions.length})
                  </option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">
                <strong className="text-foreground">
                  {matchingQuestions.length}
                </strong>{" "}
                question{matchingQuestions.length === 1 ? "" : "s"} available
              </span>

              <button
                type="button"
                disabled={sessionLoading || matchingQuestions.length === 0}
                onClick={startSession}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-hero-gradient text-white text-sm font-semibold h-11 px-6 shadow-sm hover:opacity-95 disabled:opacity-50 transition-opacity"
              >
                {sessionLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                Start Viva
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MockVivaPage;
