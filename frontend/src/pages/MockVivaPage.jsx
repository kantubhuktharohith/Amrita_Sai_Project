import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { getUserProfile } from "@/lib/profileService";
import { BRANCH_PILLS } from "@/data/academicConstants";
import VivaSetupCard from "@/components/mock-viva/VivaSetupCard";
import VivaActiveSession from "@/components/mock-viva/VivaActiveSession";
import VivaResultsView from "@/components/mock-viva/VivaResultsView";

const MAX_EXAM_VIOLATIONS = 3;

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
      if (
        typeof navigator !== "undefined" &&
        navigator.userActivation &&
        !navigator.userActivation.hasBeenActive
      ) {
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

  const currentQuestion =
    sessionActive && !sessionFinished ? sessionQuestions[currentIdx] : null;

  useEffect(() => {
    if (!ttsSupported || !autoSpeak || !currentQuestion?.question) return;
    speakText(currentQuestion.question, `q-${currentQuestion.id}`);
  }, [ttsSupported, autoSpeak, currentQuestion?.id, currentQuestion?.question, speakText]);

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
      if (document.hidden) recordViolation("Switched tab or minimized browser");
    };
    const handleWindowBlur = () => recordViolation("Left the exam window");
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const preventAction = (e) => e.preventDefault();
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;
      const blockedShortcut =
        key === "f12" ||
        (ctrlOrMeta && e.shiftKey && ["i", "j", "c"].includes(key)) ||
        (ctrlOrMeta && ["u", "p", "s", "c", "v", "x"].includes(key));
      if (blockedShortcut) e.preventDefault();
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

  const finishSession = () => {
    stopSpeaking();
    exitFullscreen();
    setSessionFinished(true);
  };

  if (sessionActive && sessionFinished && sessionQuestions.length > 0) {
    return (
      <VivaResultsView
        sessionQuestions={sessionQuestions}
        sessionAnswers={sessionAnswers}
        autoSubmitted={autoSubmitted}
        violations={violations}
        maxViolations={MAX_EXAM_VIOLATIONS}
        onRestart={startSession}
        onChangeSettings={exitSession}
        ttsSupported={ttsSupported}
        speakingKey={speakingKey}
        onSpeak={speakText}
        onStopSpeaking={stopSpeaking}
      />
    );
  }

  if (sessionActive && currentQuestion) {
    return (
      <VivaActiveSession
        sessionQuestions={sessionQuestions}
        currentIdx={currentIdx}
        onSelectIndex={setCurrentIdx}
        currentQuestion={currentQuestion}
        sessionAnswers={sessionAnswers}
        onAnswerChange={(id, value) =>
          setSessionAnswers((prev) => ({ ...prev, [id]: value }))
        }
        isFullscreen={isFullscreen}
        violations={violations}
        maxViolations={MAX_EXAM_VIOLATIONS}
        onEnterFullscreen={enterFullscreen}
        onExitSession={exitSession}
        onFinishSession={finishSession}
        ttsSupported={ttsSupported}
        autoSpeak={autoSpeak}
        onToggleAutoSpeak={() => {
          if (autoSpeak) stopSpeaking();
          setAutoSpeak((prev) => !prev);
        }}
        speakingKey={speakingKey}
        onSpeak={speakText}
        onStopSpeaking={stopSpeaking}
      />
    );
  }

  return (
    <VivaSetupCard
      loadingBank={loadingBank}
      bankCount={bankQuestions.length}
      branchOptions={branchOptions}
      selectedBranch={selectedBranch}
      onBranchChange={(value) => {
        setSelectedBranch(value);
        setSelectedSubject("All");
      }}
      profileYear={profileYear}
      selectedYear={selectedYear}
      onYearChange={(value) => {
        setSelectedYear(value);
        setSelectedSubject("All");
      }}
      selectedSemester={selectedSemester}
      onSemesterChange={(value) => {
        setSelectedSemester(value);
        setSelectedSubject("All");
      }}
      subjectNames={subjectNames}
      selectedSubject={selectedSubject}
      onSubjectChange={setSelectedSubject}
      isSelectionComplete={isSelectionComplete}
      matchingCount={matchingQuestions.length}
      displayCount={Math.min(questionsPerStudent, matchingQuestions.length)}
      sessionLoading={sessionLoading}
      onStartSession={startSession}
    />
  );
};

export default MockVivaPage;
