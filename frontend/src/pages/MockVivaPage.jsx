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
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { BRANCH_PILLS } from "@/data/academicConstants";
import { VIVA_SUBJECTS_BY_BRANCH } from "@/data/vivaData";

function flattenStaticVivaBank() {
  const flat = [];
  Object.entries(VIVA_SUBJECTS_BY_BRANCH).forEach(([branch, subjects]) => {
    (subjects || []).forEach((group) => {
      (group.questions || []).forEach((q) => {
        flat.push({ ...q, branch, subject: group.subject });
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

const STATIC_FALLBACK_QUESTIONS = flattenStaticVivaBank();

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
  const [bankQuestions, setBankQuestions] = useState([]);
  const [isAdminBank, setIsAdminBank] = useState(false);
  const [loadingBank, setLoadingBank] = useState(true);

  const [selectedBranch, setSelectedBranch] = useState("All");
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [questionsPerStudent, setQuestionsPerStudent] = useState(5);

  const [sessionActive, setSessionActive] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [sessionQuestions, setSessionQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [sessionAnswers, setSessionAnswers] = useState({});
  const [sessionFinished, setSessionFinished] = useState(false);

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

  const loadBank = useCallback(async () => {
    setLoadingBank(true);
    try {
      const res = await api.viva.list();
      const items = Array.isArray(res?.data) ? res.data : [];
      if (Number(res?.sessionSize) > 0) {
        setQuestionsPerStudent(Number(res.sessionSize));
      }
      setBankQuestions(items.length > 0 ? items : STATIC_FALLBACK_QUESTIONS);
      setIsAdminBank(items.length > 0);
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

  const subjectNames = useMemo(
    () => [
      "All",
      ...new Set(branchFiltered.map((q) => q.subject).filter(Boolean)),
    ],
    [branchFiltered],
  );

  const matchingQuestions = useMemo(
    () =>
      selectedSubject === "All"
        ? branchFiltered
        : branchFiltered.filter((item) => item.subject === selectedSubject),
    [branchFiltered, selectedSubject],
  );

  const beginSession = (picked) => {
    setSessionQuestions(picked);
    setCurrentIdx(0);
    setSessionAnswers({});
    setSessionFinished(false);
    setSessionActive(true);
  };

  const startSession = async () => {
    if (matchingQuestions.length === 0) {
      toast.error("No questions available for the selected options.");
      return;
    }

    const desiredCount = Math.min(
      Number(questionsPerStudent) || 5,
      matchingQuestions.length,
    );

    setSessionLoading(true);
    try {
      let picked = [];
      if (isAdminBank) {
        const res = await api.viva.getSession({
          branch: selectedBranch,
          subject: selectedSubject,
        });
        picked = Array.isArray(res?.data) ? res.data : [];
      }
      beginSession(picked.length > 0 ? picked : pickRandomLocal(matchingQuestions, desiredCount));
    } catch {
      beginSession(pickRandomLocal(matchingQuestions, desiredCount));
    } finally {
      setSessionLoading(false);
    }
  };

  const exitSession = () => {
    stopSpeaking();
    setSessionActive(false);
    setSessionFinished(false);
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
    const progressPct = ((currentIdx + 1) / sessionQuestions.length) * 100;

    return (
      <div className="min-h-full py-8 px-4 md:px-8 max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <Mic className="h-4 w-4" />
            <span>
              Question {currentIdx + 1} of {sessionQuestions.length}
            </span>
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
                setSessionFinished(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-hero-gradient text-white hover:opacity-95 text-sm font-semibold h-10 px-5"
            >
              <CheckCircle2 className="h-4 w-4" /> Finish Viva &amp; View Answers
            </button>
          )}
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

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">
                <strong className="text-foreground">{displayCount}</strong>{" "}
                question{displayCount === 1 ? "" : "s"} per viva
                {matchingQuestions.length > 0
                  ? ` (${matchingQuestions.length} in pool)`
                  : ""}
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
