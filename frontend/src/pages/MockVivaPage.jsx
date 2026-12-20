import { useState, useMemo, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Eye,
  EyeOff,
  Lightbulb,
  Mic,
  Bot,
  ChevronRight,
  ChevronLeft,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Database,
  Shuffle,
  ListFilter,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { BRANCH_PILLS } from "@/data/academicConstants";
import { VIVA_SUBJECTS_BY_BRANCH } from "@/data/vivaData";

const SESSION_SIZE = 5;
const DIFFICULTIES = ["All", "Basic", "Intermediate", "Advanced"];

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

function pickRandomLocal(items, count = SESSION_SIZE) {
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
  const [maxCapacity, setMaxCapacity] = useState(50);
  const [isAdminBank, setIsAdminBank] = useState(false);
  const [loadingBank, setLoadingBank] = useState(true);

  // Filters
  const [selectedBranch, setSelectedBranch] = useState("All");
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");
  const [search, setSearch] = useState("");

  // Browse state
  const [revealedIds, setRevealedIds] = useState({});
  const [showAllAnswers, setShowAllAnswers] = useState(false);

  // 5-Question Session state
  const [sessionActive, setSessionActive] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [sessionQuestions, setSessionQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [sessionRevealed, setSessionRevealed] = useState({});
  const [sessionNotes, setSessionNotes] = useState({});
  const [sessionScores, setSessionScores] = useState({}); // { [id]: "got_it" | "review" }
  const [sessionFinished, setSessionFinished] = useState(false);

  const loadBank = useCallback(async () => {
    setLoadingBank(true);
    try {
      const res = await api.viva.list();
      const items = Array.isArray(res?.data) ? res.data : [];
      if (res?.maxCapacity) setMaxCapacity(res.maxCapacity);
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
      { label: "All Branches", value: "All" },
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
    const unique = [...new Set(branchFiltered.map((q) => q.subject).filter(Boolean))];
    return ["All", ...unique];
  }, [branchFiltered]);

  const filteredQuestions = useMemo(() => {
    const q = search.trim().toLowerCase();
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
      if (q) {
        const hay = [
          item.question,
          item.answer,
          item.subject,
          item.branch,
          item.tip,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [branchFiltered, selectedSubject, selectedDifficulty, search]);

  const filteredGroups = useMemo(() => {
    const map = new Map();
    filteredQuestions.forEach((item) => {
      const key = item.subject || "General Lab Viva";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    });
    return [...map.entries()].map(([subject, questions]) => ({
      subject,
      questions,
    }));
  }, [filteredQuestions]);

  const handleBranchChange = (branchValue) => {
    setSelectedBranch(branchValue);
    setSelectedSubject("All");
  };

  const resetFilters = () => {
    setSelectedBranch("All");
    setSelectedSubject("All");
    setSelectedDifficulty("All");
    setSearch("");
  };

  const toggleReveal = (id) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const startSession = async () => {
    if (filteredQuestions.length === 0) {
      toast.error("No questions match your current filters.");
      return;
    }

    setSessionLoading(true);
    try {
      let picked = [];
      if (isAdminBank) {
        const res = await api.viva.getSession({
          branch: selectedBranch,
          subject: selectedSubject,
          difficulty: selectedDifficulty,
          search: search.trim(),
          count: SESSION_SIZE,
        });
        picked = Array.isArray(res?.data) ? res.data : [];
      }
      if (picked.length === 0) {
        picked = pickRandomLocal(filteredQuestions, SESSION_SIZE);
      }
      setSessionQuestions(picked);
      setCurrentIdx(0);
      setSessionRevealed({});
      setSessionNotes({});
      setSessionScores({});
      setSessionFinished(false);
      setSessionActive(true);
    } catch {
      const picked = pickRandomLocal(filteredQuestions, SESSION_SIZE);
      setSessionQuestions(picked);
      setCurrentIdx(0);
      setSessionRevealed({});
      setSessionNotes({});
      setSessionScores({});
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

  const currentQuestion = sessionQuestions[currentIdx] || null;
  const gotItCount = Object.values(sessionScores).filter(
    (v) => v === "got_it",
  ).length;
  const reviewCount = Object.values(sessionScores).filter(
    (v) => v === "review",
  ).length;

  // ===================== ACTIVE 5-QUESTION VIVA SESSION =====================
  if (sessionActive && sessionQuestions.length > 0) {
    if (sessionFinished) {
      return (
        <div className="min-h-full py-8 px-4 md:px-8 max-w-4xl mx-auto space-y-6">
          <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-xs text-center space-y-4">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mx-auto">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground">
                Viva Session Complete
              </h1>
              <p className="text-sm text-muted-foreground">
                You practiced {sessionQuestions.length} random question
                {sessionQuestions.length === 1 ? "" : "s"} from your filtered
                pool of {filteredQuestions.length}.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 max-w-md mx-auto pt-2">
              <div className="rounded-xl border bg-background p-3">
                <div className="text-xl font-bold text-foreground">
                  {sessionQuestions.length}
                </div>
                <div className="text-[11px] text-muted-foreground">Asked</div>
              </div>
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  {gotItCount}
                </div>
                <div className="text-[11px] text-muted-foreground">Got It</div>
              </div>
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                <div className="text-xl font-bold text-amber-600 dark:text-amber-400">
                  {reviewCount}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Need Review
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={startSession}
                className="inline-flex items-center justify-center gap-1.5 rounded-md bg-hero-gradient text-white text-sm font-semibold h-10 px-5 shadow-sm hover:opacity-95 transition-opacity"
              >
                <Shuffle className="h-4 w-4" />
                Ask New 5 Questions
              </button>
              <button
                type="button"
                onClick={exitSession}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-input bg-background hover:bg-accent text-sm font-medium h-10 px-5"
              >
                <ListFilter className="h-4 w-4" />
                Back to Question Bank
              </button>
            </div>
          </div>

          {/* Review List */}
          <div className="space-y-3">
            <h2 className="font-display text-lg font-semibold">
              Session Review
            </h2>
            {sessionQuestions.map((item, idx) => {
              const status = sessionScores[item.id];
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-border/80 bg-card p-5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-muted-foreground">
                        Q{idx + 1}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          DIFFICULTY_STYLES[item.difficulty] || ""
                        }`}
                      >
                        {item.difficulty}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {item.subject}
                      </span>
                    </div>
                    {status === "got_it" ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Got It
                      </span>
                    ) : status === "review" ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                        <AlertCircle className="h-3.5 w-3.5" /> Need Review
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Not rated
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold">
                    {item.question}
                  </h3>
                  {sessionNotes[item.id]?.trim() && (
                    <div className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                      <strong className="text-foreground">Your Answer:</strong>{" "}
                      {sessionNotes[item.id]}
                    </div>
                  )}
                  <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed pt-1 border-t border-border/50">
                    <strong>Model Answer:</strong> {item.answer}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    const isRevealed = Boolean(sessionRevealed[currentQuestion.id]);
    const currentScore = sessionScores[currentQuestion.id];
    const progressPct =
      ((currentIdx + 1) / sessionQuestions.length) * 100;

    return (
      <div className="min-h-full py-8 px-4 md:px-8 max-w-4xl mx-auto space-y-6">
        {/* Session Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <Mic className="h-3.5 w-3.5" />
              <span>
                5-Question Viva Session &bull; Question {currentIdx + 1} of{" "}
                {sessionQuestions.length}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Drawn randomly from {filteredQuestions.length} matching question
              {filteredQuestions.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={startSession}
              className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-3"
            >
              <RotateCcw className="h-3.5 w-3.5" /> New Set
            </button>
            <button
              type="button"
              onClick={exitSession}
              className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-3"
            >
              Exit Session
            </button>
          </div>
        </div>

        {/* Progress bar & step dots */}
        <div className="space-y-3">
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-hero-gradient transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex items-center gap-2">
            {sessionQuestions.map((q, idx) => {
              const s = sessionScores[q.id];
              const isCurrent = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-8 w-8 rounded-lg text-xs font-bold border transition-all ${
                    isCurrent
                      ? "bg-primary text-primary-foreground border-primary shadow-sm"
                      : s === "got_it"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                        : s === "review"
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30"
                          : "bg-card text-muted-foreground border-border hover:bg-accent"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Question Card */}
        <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                DIFFICULTY_STYLES[currentQuestion.difficulty] || ""
              }`}
            >
              {currentQuestion.difficulty}
            </span>
            <span className="text-xs font-medium text-muted-foreground">
              {currentQuestion.subject}
            </span>
            {currentQuestion.branch && (
              <span className="text-xs text-muted-foreground/80">
                &bull; {currentQuestion.branch}
              </span>
            )}
          </div>

          <h2 className="text-lg sm:text-xl font-semibold text-foreground leading-snug">
            {currentQuestion.question}
          </h2>

          {/* Optional user answer box */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Your answer / notes (optional, before revealing)
            </label>
            <textarea
              rows={3}
              value={sessionNotes[currentQuestion.id] || ""}
              onChange={(e) =>
                setSessionNotes((prev) => ({
                  ...prev,
                  [currentQuestion.id]: e.target.value,
                }))
              }
              placeholder="Think out loud or jot key points you would tell the examiner..."
              className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              setSessionRevealed((prev) => ({
                ...prev,
                [currentQuestion.id]: !prev[currentQuestion.id],
              }))
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-input bg-background hover:bg-accent text-xs font-semibold h-9 px-4"
          >
            {isRevealed ? (
              <>
                <EyeOff className="h-4 w-4" /> Hide Model Answer
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" /> Reveal Model Answer &amp; Tip
              </>
            )}
          </button>

          {isRevealed && (
            <div className="pt-4 border-t border-border/60 space-y-3 animate-fade-in">
              <p className="text-sm text-foreground/90 leading-relaxed">
                {currentQuestion.answer}
              </p>
              {currentQuestion.tip && (
                <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 border border-amber-500/20 px-3 py-2.5 text-xs text-amber-800 dark:text-amber-300">
                  <Lightbulb className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>Examiner Tip:</strong> {currentQuestion.tip}
                  </span>
                </div>
              )}

              {/* Self rating */}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <span className="text-xs text-muted-foreground mr-1">
                  How did you do?
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSessionScores((prev) => ({
                      ...prev,
                      [currentQuestion.id]: "got_it",
                    }))
                  }
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 h-8 text-xs font-semibold transition-colors ${
                    currentScore === "got_it"
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "border-emerald-500/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Got It
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSessionScores((prev) => ({
                      ...prev,
                      [currentQuestion.id]: "review",
                    }))
                  }
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 h-8 text-xs font-semibold transition-colors ${
                    currentScore === "review"
                      ? "bg-amber-600 text-white border-amber-600"
                      : "border-amber-500/30 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10"
                  }`}
                >
                  <AlertCircle className="h-3.5 w-3.5" /> Need Review
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Footer */}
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
              <CheckCircle2 className="h-4 w-4" /> Finish Viva
            </button>
          )}
        </div>
      </div>
    );
  }

  // ===================== BANK BROWSE + FILTER VIEW =====================
  return (
    <div className="min-h-full py-8 px-4 md:px-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <Mic className="h-3.5 w-3.5" />
              <span>Lab &amp; Project Viva Prep</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
              <Database className="h-3 w-3" />
              {isAdminBank
                ? `Admin Bank: ${bankQuestions.length}/${maxCapacity}`
                : `Starter Bank: ${bankQuestions.length} Qs`}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Mock Lab Viva
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Filter the question bank and start a quick 5-question viva session
            picked randomly for you.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              placeholder="Search viva questions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pl-9 text-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <button
            type="button"
            disabled={loadingBank || sessionLoading || filteredQuestions.length === 0}
            onClick={startSession}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-semibold transition-opacity bg-hero-gradient text-white h-10 px-4 shadow-sm hover:opacity-95 disabled:opacity-50"
          >
            {sessionLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            Start {Math.min(SESSION_SIZE, filteredQuestions.length || SESSION_SIZE)}-Question Viva
          </button>
          <Link to="/mock-interview">
            <button
              type="button"
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-semibold border border-input bg-background hover:bg-accent h-10 px-3 w-full sm:w-auto"
            >
              <Bot className="h-4 w-4" />
              Live AI Practice
            </button>
          </Link>
        </div>
      </div>

      {/* Branch Filter Pills */}
      <div className="flex flex-wrap gap-1.5 sm:gap-2">
        {branchOptions.map((b) => (
          <button
            key={b.value}
            type="button"
            onClick={() => handleBranchChange(b.value)}
            className={`inline-flex items-center justify-center gap-2 whitespace-nowrap text-xs font-medium transition-colors h-9 px-3 rounded-xl ${
              selectedBranch === b.value
                ? "bg-hero-gradient text-white border-transparent shadow-sm"
                : "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
            }`}
          >
            {b.label}
          </button>
        ))}
      </div>

      {/* Subject Chips, Difficulty Filter & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {subjectNames.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSelectedSubject(subj)}
              className={`inline-flex items-center justify-center whitespace-nowrap text-xs font-medium transition-colors px-3 h-8 rounded-lg ${
                selectedSubject === subj
                  ? "bg-secondary text-secondary-foreground"
                  : "hover:bg-accent hover:text-accent-foreground"
              }`}
            >
              {subj}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Difficulty select */}
          <select
            aria-label="Filter by difficulty"
            value={selectedDifficulty}
            onChange={(e) => setSelectedDifficulty(e.target.value)}
            className="h-8 rounded-md border border-input bg-background px-2.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {d === "All" ? "All Difficulties" : d}
              </option>
            ))}
          </select>

          <span className="text-xs text-muted-foreground">
            <strong className="text-foreground">
              {filteredQuestions.length}
            </strong>{" "}
            of {bankQuestions.length} match
          </span>
          <button
            type="button"
            onClick={() => setShowAllAnswers((prev) => !prev)}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium border border-input bg-background hover:bg-accent h-8 px-3"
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
      {loadingBank ? (
        <div className="rounded-xl border bg-card p-12 text-center space-y-2">
          <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
          <p className="text-xs text-muted-foreground">
            Loading viva question bank...
          </p>
        </div>
      ) : filteredGroups.length > 0 ? (
        <div className="space-y-6">
          {filteredGroups.map((group) => (
            <section key={group.subject} className="space-y-3">
              <h2 className="font-display text-lg font-semibold text-foreground">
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
                              className={`inline-flex items-center rounded-full border px-2.5 py-0 text-[10px] font-semibold h-5 ${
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
                          className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md text-xs font-medium border border-input bg-background hover:bg-accent h-8 px-3 shrink-0"
                        >
                          <span>{isOpen ? "Hide" : "Answer"}</span>
                          <ChevronRight
                            className={`h-3.5 w-3.5 transition-transform duration-200 ${
                              isOpen ? "rotate-90" : ""
                            }`}
                          />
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
            No questions matched your current filters. Try clearing your search
            or changing the branch/difficulty.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-xs font-medium border border-input bg-background hover:bg-accent h-9 px-3"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
};

export default MockVivaPage;
