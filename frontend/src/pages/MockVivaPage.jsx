import { useState, useMemo, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/components/AuthContext";
import { getUserProfile } from "@/lib/profileService";
import { BRANCH_PILLS } from "@/data/academicConstants";
import { useVivaSpeech } from "@/hooks/useVivaSpeech";
import {
  MAX_EXAM_VIOLATIONS,
  useVivaProctoring,
} from "@/hooks/useVivaProctoring";
import VivaSetupCard from "@/components/mock-viva/VivaSetupCard";
import VivaActiveSession from "@/components/mock-viva/VivaActiveSession";
import VivaResultsView from "@/components/mock-viva/VivaResultsView";

function pickRandomLocal(items, count) {
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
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

  const currentQuestion =
    sessionActive && !sessionFinished ? sessionQuestions[currentIdx] : null;
  const isExamLocked = sessionActive && !sessionFinished;

  const {
    ttsSupported,
    autoSpeak,
    setAutoSpeak,
    speakingKey,
    speakText,
    stopSpeaking,
  } = useVivaSpeech(currentQuestion);

  const handleAutoSubmit = useCallback(() => setSessionFinished(true), []);
  const {
    violations,
    autoSubmitted,
    setAutoSubmitted,
    isFullscreen,
    enterFullscreen,
    exitFullscreen,
    resetProctoring,
  } = useVivaProctoring({
    isExamLocked,
    stopSpeaking,
    onAutoSubmit: handleAutoSubmit,
  });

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
              q.branch === selectedBranch ||
              q.branch === "General / All Branches",
          ),
    [bankQuestions, selectedBranch],
  );

  const academicFiltered = useMemo(
    () =>
      branchFiltered.filter((q) => {
        const qYear = String(q.year || "All").trim();
        const qSem = String(q.semester || "All").trim();
        if (
          selectedYear !== "All" &&
          qYear !== "All" &&
          qYear !== selectedYear
        ) {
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
    resetProctoring();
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
      return toast.error(
        "Please select Department, Year, Semester, and Subject first.",
      );
    }
    if (matchingQuestions.length === 0) {
      return toast.error("No questions available for the selected options.");
    }

    const desiredCount = Math.min(
      Number(questionsPerStudent) || 5,
      matchingQuestions.length,
    );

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
      beginSession(
        picked.length > 0
          ? picked
          : pickRandomLocal(matchingQuestions, desiredCount),
      );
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
