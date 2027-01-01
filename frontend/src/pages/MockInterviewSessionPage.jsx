import { useState, useRef, useEffect } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { api, getGenericErrorMessage } from "@/lib/api";
import { useAuth } from "@/components/AuthContext";
import {
  saveInterviewSession,
  formatInterviewDuration,
} from "@/lib/mockInterviewHistory";
import {
  loadActiveInterviewSession,
  saveActiveInterviewSession,
  clearActiveInterviewSession,
} from "@/lib/mockInterviewSessionStore";
import { recordDailyActivity } from "@/lib/dailyStreak";
import {
  Bot,
  ArrowLeft,
  RotateCcw,
  Loader2,
  Clock,
  PhoneOff,
} from "lucide-react";
import { toast } from "sonner";
import {
  isTechnicalQuestion,
  getQuestionTimeLimit,
} from "@/lib/mockInterviewUtils";
import {
  getSpeechRecognition,
  useInterviewMedia,
} from "@/hooks/useInterviewMedia";
import { InterviewVideoPanel } from "@/components/mock-interview/InterviewVideoPanel";
import { InterviewWorkspace } from "@/components/mock-interview/InterviewWorkspace";
import { InterviewSummaryReport } from "@/components/mock-interview/InterviewSummaryReport";

const DEFAULT_CODE = "// Write your solution or system design notes here...\n";
const EMPTY_HINTS = {};
const formatTime = () =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const MockInterviewSessionPage = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [session] = useState(
    () => location.state?.session || loadActiveInterviewSession(),
  );
  const candidateSummary = session?.candidateSummary || null;
  const effectiveRole = session?.effectiveRole || "Software Engineer";
  const interviewType =
    session?.interviewType || "Full Loop (Coding + Design + Behavioral)";
  const difficulty = session?.difficulty || "Intermediate";
  const resumeText = session?.resumeText || "";
  const totalTargetTopics = Number(session?.totalTargetTopics) || 5;

  const speechSupported = Boolean(getSpeechRecognition());
  const ttsSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;
  const liveCallMode = speechSupported && ttsSupported;

  const [stage, setStage] = useState("interview");
  const [providerUsed, setProviderUsed] = useState(session?.providerUsed || "");
  const [roomTab, setRoomTab] = useState("transcript");
  const [codeLanguage, setCodeLanguage] = useState("javascript");
  const [codeContent, setCodeContent] = useState(DEFAULT_CODE);
  const [answer, setAnswer] = useState("");
  const [chatMessages, setChatMessages] = useState(session?.chatMessages || []);
  const [questionsCovered, setQuestionsCovered] = useState(
    session?.questionsCovered || 1,
  );
  const [qaHistory, setQaHistory] = useState(session?.qaHistory || []);
  const [isBotTyping, setIsBotTyping] = useState(false);
  const [interviewEnded, setInterviewEnded] = useState(
    Boolean(session?.interviewEnded),
  );
  const [expandedFeedback, setExpandedFeedback] = useState({});
  const [sessionSeconds, setSessionSeconds] = useState(
    session?.sessionSeconds || 0,
  );
  const [questionSeconds, setQuestionSeconds] = useState(0);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [finalReport, setFinalReport] = useState(null);

  const chatScrollRef = useRef(null);
  const timedOutMsgIdRef = useRef(null);
  const handleSendRef = useRef(null);
  const stateRef = useRef({});
  stateRef.current = {
    answer,
    roomTab,
    isBotTyping,
    interviewEnded,
    liveCallMode,
  };

  const {
    videoRef,
    isSpeaking,
    autoSpeak,
    cameraEnabled,
    cameraError,
    isListening,
    interimTranscript,
    stopCamera,
    stopVoiceInput,
    speakQuestion,
    toggleCamera,
    toggleVoiceInput,
    toggleAutoSpeak,
  } = useInterviewMedia({
    stateRef,
    handleSendRef,
    setAnswer,
    ttsSupported,
    speechSupported,
  });

  const latestBotMsg = [...chatMessages]
    .reverse()
    .find((m) => m.role === "interviewer");
  const isLatestTechnical = isTechnicalQuestion(latestBotMsg?.category);
  const currentQuestionLimit = getQuestionTimeLimit(latestBotMsg?.category);
  const remainingQuestionSeconds = Math.max(
    0,
    currentQuestionLimit - questionSeconds,
  );
  const isQuestionTimeLow =
    !interviewEnded &&
    remainingQuestionSeconds <= 30 &&
    remainingQuestionSeconds > 0;
  const isQuestionTimeUp = !interviewEnded && remainingQuestionSeconds === 0;
  const hasCustomCode = Boolean(
    codeContent.trim() && codeContent.trim() !== DEFAULT_CODE.trim(),
  );

  useEffect(() => {
    if (session?.chatMessages?.length === 1 && autoSpeak && ttsSupported) {
      speakQuestion(session.chatMessages[0].content);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!session || stage !== "interview") return;
    saveActiveInterviewSession({
      ...session,
      chatMessages,
      questionsCovered,
      qaHistory,
      interviewEnded,
      sessionSeconds,
      providerUsed,
    });
  }, [
    session,
    stage,
    chatMessages,
    questionsCovered,
    qaHistory,
    interviewEnded,
    sessionSeconds,
    providerUsed,
  ]);

  useEffect(() => {
    if (!session || stage !== "interview") {
      stopCamera();
      return undefined;
    }
    const timer = setInterval(() => {
      setSessionSeconds((prev) => prev + 1);
      if (!stateRef.current.isBotTyping && !stateRef.current.interviewEnded) {
        setQuestionSeconds((prev) => prev + 1);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [session, stage, stopCamera]);

  useEffect(() => {
    if (
      stage !== "interview" ||
      !latestBotMsg?.id ||
      interviewEnded ||
      isBotTyping ||
      isGeneratingSummary
    )
      return;
    if (
      questionSeconds < currentQuestionLimit ||
      timedOutMsgIdRef.current === latestBotMsg.id
    )
      return;

    timedOutMsgIdRef.current = latestBotMsg.id;
    if (stateRef.current.answer.trim() || hasCustomCode) {
      toast.warning("Time's up! Submitting your answer.");
      handleSendRef.current?.({ skip: false, includeCode: hasCustomCode });
    } else {
      toast.warning("Time's up! Moving to the next question.");
      handleSendRef.current?.({ skip: true });
    }
  }, [
    stage,
    latestBotMsg?.id,
    interviewEnded,
    isBotTyping,
    isGeneratingSummary,
    questionSeconds,
    currentQuestionLimit,
    hasCustomCode,
  ]);

  useEffect(() => {
    if (stage === "interview" && chatScrollRef.current) {
      chatScrollRef.current.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [chatMessages, isBotTyping, stage]);

  const finishInterview = async (updatedHistory) => {
    setIsGeneratingSummary(true);
    try {
      const { data: report } = await api.career.mockInterview.summary({
        targetRole: effectiveRole,
        interviewType,
        qaPairs: updatedHistory,
        interviewStyle: "live",
      });
      setFinalReport(report);
      saveInterviewSession(user?.id, {
        targetRole: effectiveRole,
        interviewType,
        difficulty,
        durationSeconds: sessionSeconds,
        overallScore: report.overallScore,
        readinessLevel: report.readinessLevel,
        hireSignal: report.hireSignal,
        rubricScores: report.rubricScores,
        summary: report.summary,
        topStrengths: report.topStrengths,
        focusAreas: report.focusAreas,
        recommendedNextSteps: report.recommendedNextSteps,
        qaHistory: updatedHistory,
      });
      recordDailyActivity(user?.id, 2);
      clearActiveInterviewSession();
      if (ttsSupported) window.speechSynthesis.cancel();
      stopCamera();
      setStage("summary");
      toast.success("Interview saved to your dashboard history!");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const handleSendChatMessage = async ({
    skip = false,
    includeCode = false,
  } = {}) => {
    if (isBotTyping || isGeneratingSummary || interviewEnded) return;
    const trimmed = answer.trim();
    const attachCode = includeCode && hasCustomCode;

    if (!skip && !trimmed && !attachCode) {
      return toast.error("Please type, speak, or write code before sending.");
    }
    if (isListening) stopVoiceInput();

    const candidateText = skip
      ? "I'd like to skip this question and move to the next topic."
      : attachCode
        ? `${trimmed || "Here is my code implementation for review:"}\n\n\`\`\`${codeLanguage}\n${codeContent.trim()}\n\`\`\``
        : trimmed;

    const candidateMsgId = `msg-user-${Date.now()}`;
    const candidateMsg = {
      id: candidateMsgId,
      role: "candidate",
      content: candidateText,
      skipped: skip,
      timestamp: formatTime(),
    };
    const nextMessages = [...chatMessages, candidateMsg];

    setChatMessages(nextMessages);
    if (!skip) setAnswer("");
    if (attachCode) setRoomTab("transcript");
    setIsBotTyping(true);

    try {
      const { data } = await api.career.mockInterview.chat({
        resumeText: resumeText.trim(),
        targetRole: effectiveRole,
        interviewType,
        difficulty,
        targetQuestionCount: totalTargetTopics,
        questionsCovered,
        candidateName: candidateSummary?.name || "Candidate",
        messages: nextMessages.map(({ role, content, topic, category }) => ({
          role,
          content,
          topic,
          category,
        })),
        skipRequested: skip,
        interviewStyle: "live",
        codeSubmission: attachCode ? codeContent.trim() : "",
        codeLanguage: attachCode ? codeLanguage : "javascript",
      });

      if (data.providerUsed) setProviderUsed(data.providerUsed);
      if (data.evaluation) {
        setChatMessages((prev) =>
          prev.map((m) =>
            m.id === candidateMsgId ? { ...m, evaluation: data.evaluation } : m,
          ),
        );
        setQaHistory((prev) => [
          ...prev,
          {
            id: `qa-${prev.length + 1}`,
            category: data.evaluation.category || "Technical",
            topic: data.evaluation.topic || "Interview Discussion",
            question: data.evaluation.question,
            answer: data.evaluation.answer,
            score: data.evaluation.score,
            feedback: data.evaluation.feedback,
          },
        ]);
      }
      if (data.turnType === "next_question")
        setQuestionsCovered((prev) => prev + 1);

      const botMsg = {
        id: `msg-bot-${Date.now()}`,
        role: "interviewer",
        content: data.reply,
        category: data.category,
        topic: data.topic,
        hint: data.hint || null,
        turnType: data.turnType,
        timestamp: formatTime(),
      };
      setChatMessages((prev) => [...prev, botMsg]);
      setQuestionSeconds(0);
      if (data.shouldEnd) setInterviewEnded(true);
      if (autoSpeak && ttsSupported) speakQuestion(data.reply);
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setIsBotTyping(false);
    }
  };

  handleSendRef.current = handleSendChatMessage;

  const handleBackToSetup = () => {
    if (ttsSupported) window.speechSynthesis.cancel();
    stopCamera();
    clearActiveInterviewSession();
    navigate("/mock-interview");
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;

  if (!session || chatMessages.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-xl border bg-card p-6 shadow-card text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
            <Bot className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-semibold text-foreground">
            No Active Interview Session
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Upload your resume and configure your target role on the setup page
            to start a live mock interview.
          </p>
          <button
            type="button"
            onClick={() => navigate("/mock-interview")}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs sm:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary hover:bg-primary/90 h-10 px-4 py-2 bg-hero-gradient text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Go to Interview Setup
          </button>
        </div>
      </div>
    );
  }

  const isLatestHintOpen = latestBotMsg
    ? Boolean(EMPTY_HINTS[latestBotMsg.id])
    : false;

  return (
    <div
      className={
        stage === "interview"
          ? "min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-background"
          : "min-h-screen pb-16 bg-background"
      }
    >
      <div
        className={
          stage === "interview"
            ? "container flex-1 min-h-0 flex flex-col max-w-6xl mx-auto px-4 py-3 gap-3"
            : "container mt-6 max-w-6xl mx-auto px-4 space-y-5"
        }
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3 shrink-0">
          <h1 className="font-display text-xl md:text-2xl font-semibold text-foreground">
            {effectiveRole} • {interviewType}
          </h1>

          {stage === "summary" && (
            <div className="flex items-center gap-2 self-start sm:self-center">
              <button
                type="button"
                onClick={handleBackToSetup}
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3"
              >
                <RotateCcw className="h-3.5 w-3.5" /> New Session
              </button>
              <button
                type="button"
                onClick={() => navigate("/")}
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-foreground h-9 px-3 text-muted-foreground"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
              </button>
            </div>
          )}
        </div>

        {stage === "interview" && (
          <div className="flex-1 min-h-0 flex flex-col rounded-xl border bg-card text-foreground shadow-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b bg-muted/30">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 border border-red-500/30 px-2.5 py-0.5 font-semibold text-red-600 dark:text-red-400">
                  <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />{" "}
                  LIVE
                </span>
                <span className="font-display font-bold text-foreground">
                  {difficulty}
                </span>
                <span className="inline-flex items-center rounded-full border border-transparent bg-secondary text-secondary-foreground px-2.5 py-0.5 text-[10px] font-semibold">
                  Topic {Math.min(questionsCovered, totalTargetTopics)}/
                  {totalTargetTopics}
                </span>
                {providerUsed && (
                  <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase text-primary border-primary/30">
                    AI: {providerUsed}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full border text-xs font-semibold font-mono gap-1 py-1 px-2 ${
                    isQuestionTimeUp
                      ? "bg-destructive/15 text-destructive border-destructive/40"
                      : isQuestionTimeLow
                        ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/40 animate-pulse"
                        : "text-muted-foreground"
                  }`}
                  title={`${isLatestTechnical ? "Technical" : "Normal"} question timer (${isLatestTechnical ? "5" : "3"} min limit)`}
                >
                  Q: {formatInterviewDuration(remainingQuestionSeconds)}
                  <span className="text-[10px] font-sans font-medium opacity-75">
                    ({isLatestTechnical ? "5m" : "3m"})
                  </span>
                </span>
                <span className="inline-flex items-center rounded-full border border-transparent bg-secondary text-secondary-foreground text-xs font-semibold font-mono gap-1.5 py-1 px-2.5">
                  <Clock className="h-3 w-3 text-primary" />{" "}
                  {formatInterviewDuration(sessionSeconds)}
                </span>
                {qaHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={() => finishInterview(qaHistory)}
                    disabled={isGeneratingSummary || isBotTyping}
                    className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-destructive text-destructive-foreground hover:bg-destructive/90 px-3 h-7"
                  >
                    {isGeneratingSummary ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />{" "}
                        Scoring...
                      </>
                    ) : (
                      <>
                        <PhoneOff className="h-3.5 w-3.5" /> End Call
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 min-h-0 grid lg:grid-cols-12">
              <InterviewVideoPanel
                ttsSupported={ttsSupported}
                latestBotMsg={latestBotMsg}
                onSpeakQuestion={speakQuestion}
                isSpeaking={isSpeaking}
                isBotTyping={isBotTyping}
                isLatestHintOpen={isLatestHintOpen}
                cameraEnabled={cameraEnabled}
                videoRef={videoRef}
                isListening={isListening}
                candidateName={candidateSummary?.name}
                interimTranscript={interimTranscript}
                answer={answer}
                cameraError={cameraError}
              />

              <InterviewWorkspace
                roomTab={roomTab}
                setRoomTab={setRoomTab}
                codeLanguage={codeLanguage}
                setCodeLanguage={setCodeLanguage}
                codeContent={codeContent}
                setCodeContent={setCodeContent}
                chatScrollRef={chatScrollRef}
                chatMessages={chatMessages}
                expandedFeedback={expandedFeedback}
                setExpandedFeedback={setExpandedFeedback}
                isBotTyping={isBotTyping}
                isGeneratingSummary={isGeneratingSummary}
                interviewEnded={interviewEnded}
                qaHistory={qaHistory}
                onFinishInterview={finishInterview}
                answer={answer}
                setAnswer={setAnswer}
                onSendChatMessage={handleSendChatMessage}
                speechSupported={speechSupported}
                isListening={isListening}
                onToggleVoiceInput={toggleVoiceInput}
                cameraEnabled={cameraEnabled}
                onToggleCamera={toggleCamera}
                ttsSupported={ttsSupported}
                autoSpeak={autoSpeak}
                onToggleAutoSpeak={toggleAutoSpeak}
              />
            </div>
          </div>
        )}

        {stage === "summary" && finalReport && (
          <InterviewSummaryReport
            finalReport={finalReport}
            roleLabel={effectiveRole}
            interviewTypeLabel={interviewType}
            durationSeconds={sessionSeconds}
            qaHistory={qaHistory}
            onStartAnother={handleBackToSetup}
            variant="session"
          />
        )}
      </div>
    </div>
  );
};

export default MockInterviewSessionPage;
