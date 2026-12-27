import { useState, useMemo, useEffect, useCallback, useRef } from "react";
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
  Volume2,
  VolumeX,
  Square,
  ShieldAlert,
  Maximize2,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { getUserProfile } from "@/lib/profileService";
import { BRANCH_PILLS, YEARS, SEMESTERS } from "@/data/academicConstants";

function pickRandomLocal(items, count) {
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

function pickPreferredVoice() {
  const voices = window.speechSynthesis.getVoices?.() || [];
  return (
    voices.find(
      (v) =>
        /en/i.test(v.lang) &&
        /(natural|google|samantha|daniel|aria|jenny|ravi|heera|neerja)/i.test(v.name),
    ) ||
    voices.find((v) => /en-IN/i.test(v.lang)) ||
    voices.find((v) => /^en/i.test(v.lang)) ||
    null
  );
}

const MAX_EXAM_VIOLATIONS = 3;

const SpeakButton = ({ active, onClick, label = "Speak", size = "md" }) => (
  <button
    type="button"
    onClick={onClick}
    className={`shrink-0 inline-flex items-center rounded-md border font-medium transition-colors ${
      size === "sm" ? "gap-1 text-[11px] h-7 px-2.5" : "gap-1.5 text-xs h-8 px-3"
    } ${
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-input bg-background hover:bg-accent text-foreground"
    }`}
    title={active ? "Stop reading" : "Read aloud"}
  >
    {active ? (
      <>
        <Square className="h-3 w-3 fill-current" /> Stop
      </>
    ) : (
      <>
        <Volume2 className="h-3.5 w-3.5" /> {label}
      </>
    )}
  </button>
);

const MockVivaPage = () => {
  const { user } = useAuth();
  const { data: userProfile } = useQuery({
    queryKey: ["user-profile", user?.id],
    queryFn: () => getUserProfile(user.id),
    enabled: Boolean(user?.id),
    staleTime: 5 * 60_000,
  });

  const profileYear = useMemo(() => {
    const raw = String(userProfile?.year ?? "").trim();
    const match = raw.match(/[1-4]/);
    return match ? match[0] : "";
  }, [userProfile?.year]);

  const [bankQuestions, setBankQuestions] = useState([]);
  const [loadingBank, setLoadingBank] = useState(true);

  const [selectedBranch, setSelectedBranch] = useState("All");
  const [selectedYear, setSelectedYear] = useState("All");
  const [selectedSemester, setSelectedSemester] = useState("All");
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [questionsPerStudent, setQuestionsPerStudent] = useState(5);

  useEffect(() => {
    if (profileYear) {
      setSelectedYear(profileYear);
      setSelectedSubject("All");
    }
  }, [profileYear]);

  const [sessionActive, setSessionActive] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [sessionQuestions, setSessionQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [sessionAnswers, setSessionAnswers] = useState({});
  const [sessionFinished, setSessionFinished] = useState(false);

  // Secure exam lockdown state
  const [violations, setViolations] = useState(0);
  const [autoSubmitted, setAutoSubmitted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const hasEnteredFullscreenRef = useRef(false);
  const lastViolationAtRef = useRef(0);
  const isExamLocked = sessionActive && !sessionFinished;

  const ttsSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [speakingKey, setSpeakingKey] = useState(null);
  const utteranceRef = useRef(null);
  const speakTimerRef = useRef(null);

  const stopSpeaking = useCallback(() => {
    if (speakTimerRef.current) {
      clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    if (ttsSupported) window.speechSynthesis.cancel();
    utteranceRef.current = null;
    setSpeakingKey(null);
  }, [ttsSupported]);

  const speakText = useCallback(
    (text, key) => {
      if (!ttsSupported) {
        toast.error("Text-to-speech is not supported in this browser.");
        return;
      }
      const clean = String(text || "").trim();
      if (!clean) return;

      stopSpeaking();
      window.speechSynthesis.resume();

      // Short delay after cancel() prevents Chrome/Edge from dropping speak()
      speakTimerRef.current = setTimeout(() => {
        const utterance = new SpeechSynthesisUtterance(clean);
        const voice = pickPreferredVoice();
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang;
        } else {
          utterance.lang = "en-US";
        }
        utterance.rate = 0.98;
        utterance.onstart = () => setSpeakingKey(key);
        utterance.onend = () => {
          utteranceRef.current = null;
          setSpeakingKey(null);
        };
        utterance.onerror = () => {
          utteranceRef.current = null;
          setSpeakingKey(null);
        };
        utteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      }, 80);
    },
    [ttsSupported, stopSpeaking],
  );

  // Auto-read active question when advancing
  const currentQuestion =
    sessionActive && !sessionFinished ? sessionQuestions[currentIdx] : null;

  useEffect(() => {
    if (!ttsSupported || !autoSpeak || !currentQuestion?.question) return;
    speakText(currentQuestion.question, `q-${currentQuestion.id}`);
  }, [ttsSupported, autoSpeak, currentQuestion?.id, currentQuestion?.question, speakText]);

  // Stop speech when leaving the page
  useEffect(() => stopSpeaking, [stopSpeaking]);

  const enterFullscreen = useCallback(async () => {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) {
        await el.requestFullscreen();
      }
      setIsFullscreen(Boolean(document.fullscreenElement));
      if (document.fullscreenElement) {
        hasEnteredFullscreenRef.current = true;
      }
    } catch {
      // Browser may block fullscreen if not triggered by a direct user gesture
    }
  }, []);

  const exitFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // ignore
    } finally {
      setIsFullscreen(false);
    }
  }, []);

  const recordViolation = useCallback(
    (reason) => {
      const now = Date.now();
      // Debounce so a single Alt+Tab firing both blur & visibilitychange counts once
      if (now - lastViolationAtRef.current < 1200) return;
      lastViolationAtRef.current = now;

      setViolations((prev) => {
        const next = prev + 1;
        if (next >= MAX_EXAM_VIOLATIONS) {
          stopSpeaking();
          setAutoSubmitted(true);
          setSessionFinished(true);
          exitFullscreen();
          toast.error(
            `Exam auto-submitted (${MAX_EXAM_VIOLATIONS}/${MAX_EXAM_VIOLATIONS} violations): ${reason}.`,
          );
        } else {
          toast.warning(
            `Warning ${next}/${MAX_EXAM_VIOLATIONS}: ${reason}. Leaving the exam window again will auto-submit your viva.`,
          );
        }
        return next;
      });
    },
    [stopSpeaking, exitFullscreen],
  );

  // Exam window lockdown listeners (active only while viva is in progress)
  useEffect(() => {
    if (!isExamLocked) return;

    const handleFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (active) {
        hasEnteredFullscreenRef.current = true;
      } else if (hasEnteredFullscreenRef.current) {
        recordViolation("Exited fullscreen mode");
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        recordViolation("Switched tab or minimized browser");
      }
    };

    const handleWindowBlur = () => {
      recordViolation("Left the exam window");
    };

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };

    const preventAction = (e) => {
      e.preventDefault();
    };

    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;
      const blockedShortcut =
        key === "f12" ||
        (ctrlOrMeta && e.shiftKey && ["i", "j", "c"].includes(key)) ||
        (ctrlOrMeta && ["u", "p", "s", "c", "v", "x"].includes(key));
      if (blockedShortcut) {
        e.preventDefault();
      }
    };

    setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("contextmenu", preventAction);
    document.addEventListener("copy", preventAction);
    document.addEventListener("cut", preventAction);
    document.addEventListener("paste", preventAction);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("contextmenu", preventAction);
      document.removeEventListener("copy", preventAction);
      document.removeEventListener("cut", preventAction);
      document.removeEventListener("paste", preventAction);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isExamLocked, recordViolation]);

  // Exit fullscreen if component unmounts during an exam
  useEffect(() => {
    return () => {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  const loadBank = useCallback(async () => {
    setLoadingBank(true);
    try {
      const res = await api.viva.list();
      const items = Array.isArray(res?.data) ? res.data : [];
      if (Number(res?.sessionSize) > 0) {
        setQuestionsPerStudent(Number(res.sessionSize));
      }
      setBankQuestions(items);
    } catch {
      setBankQuestions([]);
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
      { label: "Select Department", value: "All" },
      ...pills,
      ...extra.map((b) => ({ label: b, value: b })),
    ];
  }, [bankQuestions]);

  const branchFiltered = useMemo(
    () =>
      selectedBranch === "All"
        ? bankQuestions
        : bankQuestions.filter(
            (q) =>
              q.branch === selectedBranch || q.branch === "General / All Branches",
          ),
    [bankQuestions, selectedBranch],
  );

  const academicFiltered = useMemo(
    () =>
      branchFiltered.filter((q) => {
        const qYear = String(q.year || "All").trim();
        const qSem = String(q.semester || "All").trim();
        if (selectedYear !== "All" && qYear !== "All" && qYear !== selectedYear) {
          return false;
        }
        if (
          selectedSemester !== "All" &&
          qSem !== "All" &&
          qSem !== selectedSemester
        ) {
          return false;
        }
        return true;
      }),
    [branchFiltered, selectedYear, selectedSemester],
  );

  const subjectNames = useMemo(
    () => [
      "All",
      ...new Set(academicFiltered.map((q) => q.subject).filter(Boolean)),
    ],
    [academicFiltered],
  );

  const matchingQuestions = useMemo(
    () =>
      selectedSubject === "All"
        ? academicFiltered
        : academicFiltered.filter((item) => item.subject === selectedSubject),
    [academicFiltered, selectedSubject],
  );

  const beginSession = (picked) => {
    setSessionQuestions(picked);
    setCurrentIdx(0);
    setSessionAnswers({});
    setViolations(0);
    setAutoSubmitted(false);
    hasEnteredFullscreenRef.current = false;
    lastViolationAtRef.current = 0;
    setSessionFinished(false);
    setSessionActive(true);
  };

  const effectiveYear = profileYear || selectedYear;
  const isSelectionComplete =
    selectedBranch !== "All" &&
    effectiveYear !== "All" &&
    selectedSemester !== "All" &&
    selectedSubject !== "All";

  const startSession = async () => {
    if (!isSelectionComplete) {
      toast.error(
        "Please select Department, Year, Semester, and Subject first.",
      );
      return;
    }
    if (matchingQuestions.length === 0) {
      toast.error("No questions available for the selected options.");
      return;
    }

    const desiredCount = Math.min(
      Number(questionsPerStudent) || 5,
      matchingQuestions.length,
    );

    // Enter fullscreen immediately inside the click gesture
    await enterFullscreen();

    setSessionLoading(true);
    try {
      const res = await api.viva.getSession({
        branch: selectedBranch,
        year: selectedYear,
        semester: selectedSemester,
        subject: selectedSubject,
      });
      const picked = Array.isArray(res?.data) ? res.data : [];
      beginSession(picked.length > 0 ? picked : pickRandomLocal(matchingQuestions, desiredCount));
    } catch {
      beginSession(pickRandomLocal(matchingQuestions, desiredCount));
    } finally {
      setSessionLoading(false);
    }
  };

  const exitSession = () => {
    stopSpeaking();
    exitFullscreen();
    setSessionActive(false);
    setSessionFinished(false);
    setAutoSubmitted(false);
  };

  // Completed viva: show all questions & answers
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
            {autoSubmitted && (
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive mt-2">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                Auto-submitted after {violations}/{MAX_EXAM_VIOLATIONS} window or
                tab violations.
              </div>
            )}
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
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed">
                    <strong>Answer:</strong> {item.answer}
                  </p>
                  {ttsSupported && item.answer && (
                    <SpeakButton
                      size="sm"
                      label="Read"
                      active={speakingKey === `a-${item.id}`}
                      onClick={() =>
                        speakingKey === `a-${item.id}`
                          ? stopSpeaking()
                          : speakText(item.answer, `a-${item.id}`)
                      }
                    />
                  )}
                </div>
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

  // Active viva: one question at a time
  if (sessionActive && currentQuestion) {
    const answeredCount = sessionQuestions.filter(
      (q) => (sessionAnswers[q.id] || "").trim().length > 0,
    ).length;
    const progressPct = (answeredCount / sessionQuestions.length) * 100;

    return (
      <div className="fixed inset-0 z-50 bg-background overflow-y-auto select-none">
        {!isFullscreen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-2xl border border-destructive/30 bg-card p-6 sm:p-8 shadow-xl text-center space-y-4">
              <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive mx-auto">
                <Lock className="h-7 w-7" />
              </div>
              <div className="space-y-1.5">
                <h2 className="font-display text-xl font-semibold text-foreground">
                  Exam Paused — Fullscreen Required
                </h2>
                <p className="text-sm text-muted-foreground">
                  Stay in fullscreen mode to continue your viva exam. Switching
                  tabs, minimizing, or exiting fullscreen will auto-submit after{" "}
                  <strong>{MAX_EXAM_VIOLATIONS}</strong> warnings.
                </p>
                {violations > 0 && (
                  <p className="text-xs font-semibold text-destructive pt-1">
                    Warnings used: {violations} / {MAX_EXAM_VIOLATIONS}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={enterFullscreen}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-hero-gradient text-white text-sm font-semibold h-10 px-5 shadow-sm hover:opacity-95"
                >
                  <Maximize2 className="h-4 w-4" />
                  Re-enter Fullscreen
                </button>
                <button
                  type="button"
                  onClick={exitSession}
                  className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent text-sm font-medium h-10 px-4"
                >
                  Exit Exam
                </button>
              </div>
            </div>
          </div>
        )}

      <div className="min-h-full py-8 px-4 md:px-8 max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <Mic className="h-4 w-4" />
              <span>
                Question {currentIdx + 1} of {sessionQuestions.length}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              <Lock className="h-3 w-3" /> Locked Mode
            </span>
            {violations > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-0.5 text-[11px] font-semibold text-destructive">
                <ShieldAlert className="h-3 w-3" /> Warnings: {violations}/
                {MAX_EXAM_VIOLATIONS}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {ttsSupported && (
              <button
                type="button"
                onClick={() => {
                  if (autoSpeak) stopSpeaking();
                  setAutoSpeak((prev) => !prev);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md border text-xs font-medium h-8 px-3 transition-colors ${
                  autoSpeak
                    ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15"
                    : "border-input bg-background text-muted-foreground hover:bg-accent"
                }`}
                title="Toggle auto-read questions aloud"
              >
                {autoSpeak ? (
                  <>
                    <Volume2 className="h-3.5 w-3.5" /> Auto-read On
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3.5 w-3.5" /> Auto-read Off
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={exitSession}
              className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-3"
            >
              Exit
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-hero-gradient transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {sessionQuestions.map((q, idx) => {
              const hasAnswer = (sessionAnswers[q.id] || "").trim().length > 0;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-8 w-8 rounded-lg text-xs font-bold border transition-all ${
                    idx === currentIdx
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

        <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-xs space-y-5">
          {currentQuestion.subject && (
            <span className="text-xs font-medium text-muted-foreground">
              {currentQuestion.subject}
            </span>
          )}

          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg sm:text-xl font-semibold text-foreground leading-snug">
              {currentQuestion.question}
            </h2>
            {ttsSupported && currentQuestion.question && (
              <SpeakButton
                active={speakingKey === `q-${currentQuestion.id}`}
                onClick={() =>
                  speakingKey === `q-${currentQuestion.id}`
                    ? stopSpeaking()
                    : speakText(currentQuestion.question, `q-${currentQuestion.id}`)
                }
              />
            )}
          </div>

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
              onClick={() => {
                stopSpeaking();
                exitFullscreen();
                setSessionFinished(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-hero-gradient text-white hover:opacity-95 text-sm font-semibold h-10 px-5"
            >
              <CheckCircle2 className="h-4 w-4" /> Finish Viva &amp; View Answers
            </button>
          )}
        </div>
      </div>
      </div>
    );
  }

  // Setup page
  const displayCount = Math.min(questionsPerStudent, matchingQuestions.length);

  return (
    <div className="min-h-full py-10 px-4 md:px-8 max-w-2xl mx-auto">
      <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Mock Lab Viva
          </h1>
          <p className="text-sm text-muted-foreground">
            Select your department, year, semester, and subject to start the
            viva. Answers are shown after you finish.
          </p>
        </div>

        {loadingBank ? (
          <div className="py-10 text-center space-y-2">
            <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
            <p className="text-xs text-muted-foreground">Loading viva setup...</p>
          </div>
        ) : bankQuestions.length === 0 ? (
          <div className="py-10 text-center space-y-2 rounded-xl border border-dashed border-border bg-muted/20 px-4">
            <Mic className="h-8 w-8 text-muted-foreground/70 mx-auto" />
            <p className="text-sm font-medium text-foreground">
              No viva labs available yet
            </p>
            <p className="text-xs text-muted-foreground">
              Once your admin creates a lab and uploads viva questions, its
              subject will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">
                Department
              </label>
              <select
                value={selectedBranch}
                onChange={(e) => {
                  setSelectedBranch(e.target.value);
                  setSelectedSubject("All");
                }}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {branchOptions.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground flex items-center justify-between gap-2">
                  <span>Year</span>
                  {profileYear && (
                    <span className="text-[11px] font-normal text-muted-foreground">
                      From profile
                    </span>
                  )}
                </label>
                <select
                  value={profileYear || selectedYear}
                  disabled={Boolean(profileYear)}
                  onChange={(e) => {
                    setSelectedYear(e.target.value);
                    setSelectedSubject("All");
                  }}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-75 disabled:cursor-not-allowed"
                >
                  {!profileYear && <option value="All">Select Year</option>}
                  {YEARS.map((y) => (
                    <option key={y} value={String(y)}>
                      Year {y}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Semester
                </label>
                <select
                  value={selectedSemester}
                  onChange={(e) => {
                    setSelectedSemester(e.target.value);
                    setSelectedSubject("All");
                  }}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="All">Select Semester</option>
                  {SEMESTERS.map((s) => (
                    <option key={s} value={String(s)}>
                      Semester {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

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
                    {subj === "All" ? "Select Subject" : subj}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">
                {!isSelectionComplete ? (
                  <>Select Department, Year, Semester, and Subject to start.</>
                ) : matchingQuestions.length > 0 ? (
                  <>
                    <strong className="text-foreground">{displayCount}</strong>{" "}
                    question{displayCount === 1 ? "" : "s"} per viva (
                    {matchingQuestions.length} in pool)
                  </>
                ) : profileYear ? (
                  <>No viva labs available for Year {profileYear} yet.</>
                ) : (
                  <>No matching viva questions found.</>
                )}
              </span>

              <button
                type="button"
                disabled={
                  sessionLoading ||
                  !isSelectionComplete ||
                  matchingQuestions.length === 0
                }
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
