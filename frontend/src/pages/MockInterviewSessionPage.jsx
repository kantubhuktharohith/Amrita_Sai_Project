import React, { useState, useRef, useEffect, useCallback } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { saveInterviewSession, formatInterviewDuration } from "@/lib/mockInterviewHistory";
import { loadActiveInterviewSession, saveActiveInterviewSession, clearActiveInterviewSession } from "@/lib/mockInterviewSessionStore";
import { recordDailyActivity } from "@/lib/dailyStreak";
import { Bot, Sparkles, ArrowLeft, RotateCcw, Lightbulb, Mic, MicOff, Volume2, VolumeX, Award, Loader2, Send, SkipForward, Clock, Video, VideoOff, User, Code2, PhoneOff, MessageSquare, Radio } from "lucide-react";
import { toast } from "sonner";

const CODE_LANGUAGES = [
  { value: "javascript", label: "JavaScript" },
  { value: "python", label: "Python" },
  { value: "java", label: "Java" },
  { value: "cpp", label: "C++" },
  { value: "go", label: "Go" },
  { value: "sql", label: "SQL" },
];

const MockInterviewSessionPage = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [session] = useState(
    () => location.state?.session || loadActiveInterviewSession(),
  );

  // Stage: "interview" | "summary"
  const [stage, setStage] = useState("interview");

  const [candidateSummary] = useState(session?.candidateSummary || null);
  const [effectiveRole] = useState(
    session?.effectiveRole || "Software Engineer",
  );
  const [interviewType] = useState(
    session?.interviewType || "Full Loop (Coding + Design + Behavioral)",
  );
  const [difficulty] = useState(session?.difficulty || "Intermediate");
  const [resumeText] = useState(session?.resumeText || "");
  const [totalTargetTopics] = useState(Number(session?.totalTargetTopics) || 5);
  const [providerUsed, setProviderUsed] = useState(session?.providerUsed || "");

  // Live room state
  const [roomTab, setRoomTab] = useState("transcript");
  const [codeLanguage, setCodeLanguage] = useState("javascript");
  const [codeContent, setCodeContent] = useState(
    "// Write your solution or system design notes here...\n",
  );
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
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(
    () => typeof window !== "undefined" && "speechSynthesis" in window,
  );
  const [showLiveCoach, setShowLiveCoach] = useState(true);
  const [expandedHints, setExpandedHints] = useState({});
  const [expandedFeedback, setExpandedFeedback] = useState({});
  const chatEndRef = useRef(null);

  // Timers
  const [sessionSeconds, setSessionSeconds] = useState(
    session?.sessionSeconds || 0,
  );
  const [questionSeconds, setQuestionSeconds] = useState(0);

  // Camera
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Voice STT & Hands-Free Real-Time Call Mode
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [liveCallMode, setLiveCallMode] = useState(
    () =>
      typeof window !== "undefined" &&
      Boolean(window.SpeechRecognition || window.webkitSpeechRecognition) &&
      "speechSynthesis" in window,
  );
  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const answerRef = useRef("");
  const liveCallModeRef = useRef(liveCallMode);
  const roomTabRef = useRef(roomTab);
  const isBotTypingRef = useRef(isBotTyping);
  const interviewEndedRef = useRef(interviewEnded);
  const handleSendRef = useRef(null);

  useEffect(() => {
    answerRef.current = answer;
  }, [answer]);
  useEffect(() => {
    liveCallModeRef.current = liveCallMode;
  }, [liveCallMode]);
  useEffect(() => {
    roomTabRef.current = roomTab;
  }, [roomTab]);
  useEffect(() => {
    isBotTypingRef.current = isBotTyping;
  }, [isBotTyping]);
  useEffect(() => {
    interviewEndedRef.current = interviewEnded;
  }, [interviewEnded]);

  // Summary
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [finalReport, setFinalReport] = useState(null);

  const speechSupported =
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const ttsSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraEnabled(false);
  }, []);

  const stopVoiceInput = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript("");
  }, []);

  const startVoiceInput = useCallback(() => {
    if (!speechSupported || isBotTypingRef.current || interviewEndedRef.current) return;
    if (recognitionRef.current) return;

    if (ttsSupported) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = true;

    const scheduleAutoSend = () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      if (!liveCallModeRef.current || roomTabRef.current === "code") return;
      silenceTimerRef.current = setTimeout(() => {
        const text = answerRef.current.trim();
        if (
          text &&
          text.split(/\s+/).length >= 2 &&
          !isBotTypingRef.current &&
          !interviewEndedRef.current
        ) {
          stopVoiceInput();
          handleSendRef.current?.({ skip: false });
        }
      }, 2200);
    };

    recognition.onresult = (event) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const piece = event.results[i][0]?.transcript || "";
        if (event.results[i].isFinal) {
          finalChunk += `${piece} `;
        } else {
          interimChunk += piece;
        }
      }

      setInterimTranscript(interimChunk.trim());

      if (finalChunk.trim()) {
        setAnswer((prev) => {
          const updated = prev ? `${prev.trim()} ${finalChunk.trim()}` : finalChunk.trim();
          answerRef.current = updated;
          return updated;
        });
        scheduleAutoSend();
      } else if (interimChunk.trim() && silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
    };

    recognition.onerror = () => {
      recognitionRef.current = null;
      setIsListening(false);
      setInterimTranscript("");
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setIsListening(false);
      setInterimTranscript("");
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
    }
  }, [speechSupported, ttsSupported, stopVoiceInput]);

  const speakQuestion = useCallback(
    (text) => {
      if (!ttsSupported || !text) return;
      stopVoiceInput();
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices?.() || [];
      const preferredVoice =
        voices.find((v) => /en/i.test(v.lang) && /(natural|google|samantha|daniel|aria|jenny)/i.test(v.name)) ||
        voices.find((v) => /en/i.test(v.lang));
      if (preferredVoice) utterance.voice = preferredVoice;
      utterance.rate = 1.02;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => {
        setIsSpeaking(false);
        if (
          liveCallModeRef.current &&
          speechSupported &&
          !isBotTypingRef.current &&
          !interviewEndedRef.current
        ) {
          setTimeout(() => startVoiceInput(), 250);
        }
      };
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [ttsSupported, speechSupported, stopVoiceInput, startVoiceInput],
  );

  // Speak opening message once on mount if autoSpeak is on
  useEffect(() => {
    if (session?.chatMessages?.length === 1 && autoSpeak && ttsSupported) {
      speakQuestion(session.chatMessages[0].content);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist active session progress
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

  // Session timer
  useEffect(() => {
    if (!session || stage !== "interview") {
      stopCamera();
      return undefined;
    }
    const timer = setInterval(() => {
      setSessionSeconds((prev) => prev + 1);
      setQuestionSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [session, stage, stopCamera]);

  // Cleanup media & speech on unmount
  useEffect(() => {
    return () => {
      stopVoiceInput();
      if (ttsSupported) {
        window.speechSynthesis.cancel();
      }
      stopCamera();
    };
  }, [ttsSupported, stopCamera, stopVoiceInput]);

  // Auto-scroll transcript
  useEffect(() => {
    if (stage === "interview") {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, isBotTyping, stage]);

  const toggleCamera = async () => {
    if (cameraEnabled) {
      stopCamera();
      return;
    }
    if (!navigator?.mediaDevices?.getUserMedia) {
      toast.error("Camera preview is not supported in this browser.");
      return;
    }

    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraEnabled(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch (err) {
      const msg =
        err.name === "NotAllowedError"
          ? "Camera permission denied. Allow camera access in your browser."
          : "Could not access webcam.";
      setCameraError(msg);
      toast.error(msg);
    }
  };

  const toggleVoiceInput = () => {
    if (!speechSupported) return;
    if (isListening) {
      stopVoiceInput();
      return;
    }
    startVoiceInput();
  };

  const finishInterview = async (updatedHistory) => {
    setIsGeneratingSummary(true);
    try {
      const res = await api.career.mockInterview.summary({
        targetRole: effectiveRole,
        interviewType,
        qaPairs: updatedHistory,
        interviewStyle: "live",
      });
      const report = res.data;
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
      toast.error(err.message || "Failed to generate summary");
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
    const hasCustomCode =
      includeCode &&
      codeContent.trim() &&
      codeContent.trim() !==
        "// Write your solution or system design notes here...";

    if (!skip && !trimmed && !hasCustomCode) {
      toast.error("Please type, speak, or write code before sending.");
      return;
    }

    if (isListening) {
      stopVoiceInput();
    }

    const candidateText = skip
      ? "I'd like to skip this question and move to the next topic."
      : hasCustomCode
        ? `${trimmed || "Here is my code implementation for review:"}\n\n\`\`\`${codeLanguage}\n${codeContent.trim()}\n\`\`\``
        : trimmed;

    const candidateMsgId = `msg-user-${Date.now()}`;
    const candidateMsg = {
      id: candidateMsgId,
      role: "candidate",
      content: candidateText,
      skipped: skip,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const nextMessages = [...chatMessages, candidateMsg];
    setChatMessages(nextMessages);
    if (!skip) setAnswer("");
    if (hasCustomCode) setRoomTab("transcript");
    setIsBotTyping(true);

    try {
      const res = await api.career.mockInterview.chat({
        resumeText: resumeText.trim(),
        targetRole: effectiveRole,
        interviewType,
        difficulty,
        targetQuestionCount: totalTargetTopics,
        questionsCovered,
        candidateName: candidateSummary?.name || "Candidate",
        messages: nextMessages.map((m) => ({
          role: m.role,
          content: m.content,
          topic: m.topic,
          category: m.category,
        })),
        skipRequested: skip,
        interviewStyle: "live",
        codeSubmission: hasCustomCode ? codeContent.trim() : "",
        codeLanguage: hasCustomCode ? codeLanguage : "javascript",
      });

      const data = res.data;
      if (data.providerUsed) {
        setProviderUsed(data.providerUsed);
      }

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

      if (data.turnType === "next_question") {
        setQuestionsCovered((prev) => prev + 1);
      }

      const botMsg = {
        id: `msg-bot-${Date.now()}`,
        role: "interviewer",
        content: data.reply,
        category: data.category,
        topic: data.topic,
        hint: data.hint || null,
        turnType: data.turnType,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setChatMessages((prev) => [...prev, botMsg]);
      setQuestionSeconds(0);

      if (data.shouldEnd) {
        setInterviewEnded(true);
      }
      if (autoSpeak && ttsSupported) {
        speakQuestion(data.reply);
      }
    } catch (err) {
      toast.error(
        err.message || "Interviewer failed to respond. Please try again.",
      );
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

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!session || chatMessages.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-xl border bg-card p-6 shadow-card text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
            <Bot className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-bold text-foreground">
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

  const progressPct = interviewEnded
    ? 100
    : Math.min(
        100,
        Math.round(
          (Math.min(questionsCovered, totalTargetTopics) / totalTargetTopics) *
            100,
        ),
      );

  const latestBotMsg = [...chatMessages]
    .reverse()
    .find((m) => m.role === "interviewer");
  const isLatestHintOpen = latestBotMsg
    ? Boolean(expandedHints[latestBotMsg.id])
    : false;

  return (
    <div className="min-h-screen pb-16">
      <div className="container mt-6 max-w-6xl mx-auto px-4 space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border bg-primary/10 px-3 py-1 text-xs font-semibold text-primary mb-1.5">
              <Bot className="h-3.5 w-3.5" /> Live AI Interview Room
            </div>
            <h1 className="font-display text-xl md:text-2xl font-extrabold text-foreground">
              {effectiveRole} • {interviewType}
            </h1>
          </div>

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
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </button>
          </div>
        </div>

        {/* LIVE INTERVIEW ROOM */}
        {stage === "interview" && (
          <div className="rounded-xl border bg-card text-foreground shadow-card overflow-hidden">
            {/* Top Room Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b bg-muted/30">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 border border-red-500/30 px-2.5 py-0.5 font-semibold text-red-600 dark:text-red-400">
                  <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                  LIVE
                </span>
                <span className="font-display font-bold text-foreground">
                  {difficulty}
                </span>
                <span className="inline-flex items-center rounded-full border border-transparent bg-secondary text-secondary-foreground px-2.5 py-0.5 text-[10px] font-semibold transition-colors">
                  Topic {Math.min(questionsCovered, totalTargetTopics)}/
                  {totalTargetTopics}
                </span>
                {providerUsed && (
                  <span
                    className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition-colors uppercase text-primary border-primary/30"
                  >
                    AI: {providerUsed}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span
                  className="inline-flex items-center rounded-full border text-xs font-semibold transition-colors font-mono gap-1 py-1 px-2 text-muted-foreground"
                  title="Time on current question"
                >
                  Q: {formatInterviewDuration(questionSeconds)}
                </span>
                <span
                  className="inline-flex items-center rounded-full border border-transparent bg-secondary text-secondary-foreground text-xs font-semibold transition-colors font-mono gap-1.5 py-1 px-2.5"
                >
                  <Clock className="h-3 w-3 text-primary" />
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

            {/* Progress Bar */}
            <div className="h-1.5 w-full bg-muted overflow-hidden">
              <div
                className="h-full bg-hero-gradient transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Main Split Stage */}
            <div className="grid lg:grid-cols-12 min-h-[540px]">
              {/* Left: Live Video Call Tiles */}
              <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r p-4 flex flex-col gap-3 bg-muted/15">
                {/* AI Interviewer Tile */}
                <div className="relative flex-1 min-h-[240px] rounded-xl border bg-card shadow-sm overflow-hidden flex flex-col items-center justify-center p-4">
                  <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center rounded-full border border-transparent bg-secondary text-secondary-foreground px-2.5 py-0.5 text-[10px] font-semibold transition-colors">
                      Senior Technical Interviewer
                    </span>
                    {latestBotMsg?.topic && (
                      <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold transition-colors bg-primary/10 text-primary border-primary/20 text-[10px]">
                        {latestBotMsg.topic}
                      </span>
                    )}
                  </div>

                  <div className="absolute top-3 right-3 flex items-center gap-1">
                    {ttsSupported && latestBotMsg && (
                      <button
                        type="button"
                        onClick={() => speakQuestion(latestBotMsg.content)}
                        className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-6 px-2 text-[10px]"
                        title="Replay interviewer voice"
                      >
                        <Volume2 className="h-3 w-3" /> Speak
                      </button>
                    )}
                    {latestBotMsg?.hint && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedHints((prev) => ({
                            ...prev,
                            [latestBotMsg.id]: !prev[latestBotMsg.id],
                          }))
                        }
                        className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border bg-background h-6 px-2 text-[10px] border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
                      >
                        <Lightbulb className="h-3 w-3" /> Hint
                      </button>
                    )}
                  </div>

                  {/* Animated Interviewer Avatar */}
                  <div className="relative flex items-center justify-center my-4">
                    {(isSpeaking || isBotTyping) && (
                      <>
                        <span className="absolute h-24 w-24 rounded-full bg-primary/20 animate-ping" />
                        <span className="absolute h-20 w-20 rounded-full border-2 border-primary/50 animate-pulse" />
                      </>
                    )}
                    <div className="relative h-16 w-16 rounded-full bg-hero-gradient p-[2px] shadow-md">
                      <div className="h-full w-full rounded-full bg-card flex items-center justify-center">
                        <Bot className="h-7 w-7 text-primary" />
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] font-medium text-muted-foreground mb-2">
                    {isBotTyping
                      ? "Interviewer is reviewing your response..."
                      : isSpeaking
                        ? "Speaking..."
                        : "Listening to you"}
                  </div>

                  {/* Live Captions Overlay */}
                  {latestBotMsg && (
                    <div className="w-full mt-auto rounded-lg bg-muted/40 border px-3 py-2 text-xs text-foreground max-h-24 overflow-y-auto leading-relaxed">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-primary mr-1.5">
                        Live Caption:
                      </span>
                      {latestBotMsg.content}
                    </div>
                  )}

                  {isLatestHintOpen && latestBotMsg?.hint && (
                    <div className="w-full mt-2 rounded-lg bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                      <strong>Hint:</strong> {latestBotMsg.hint}
                    </div>
                  )}
                </div>

                {/* Candidate Self-View Tile */}
                <div className="relative h-44 rounded-xl border bg-card overflow-hidden flex items-center justify-center">
                  {cameraEnabled ? (
                    <video
                      ref={videoRef}
                      autoPlay
                      muted
                      playsInline
                      className="h-full w-full object-cover -scale-x-100"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <div className="h-12 w-12 rounded-full bg-muted border flex items-center justify-center">
                        <User className="h-6 w-6 text-foreground" />
                      </div>
                      <span className="text-[11px]">
                        Camera is off (click Camera below to enable)
                      </span>
                    </div>
                  )}
                  <div className="absolute bottom-2 left-2.5 flex items-center gap-1.5 rounded-md bg-card/90 backdrop-blur-sm px-2 py-0.5 text-[11px] text-foreground border shadow-sm">
                    {isListening ? (
                      <Mic className="h-3 w-3 text-emerald-500 animate-pulse" />
                    ) : (
                      <MicOff className="h-3 w-3 text-muted-foreground" />
                    )}
                    <span className="font-medium">
                      {candidateSummary?.name || "You"}
                    </span>
                  </div>
                  {isListening && (interimTranscript || answer.trim()) && (
                    <div className="absolute bottom-9 left-2.5 right-2.5 rounded-lg bg-black/75 backdrop-blur-sm px-2.5 py-1.5 text-[11px] text-white line-clamp-2">
                      {interimTranscript || answer.trim()}
                    </div>
                  )}
                </div>
                {cameraError && (
                  <p className="text-[11px] text-destructive">{cameraError}</p>
                )}
              </div>

              {/* Right: Tabbed Workspace */}
              <div className="lg:col-span-7 flex flex-col bg-card">
                <div className="flex items-center justify-between px-4 py-2.5 border-b bg-muted/20">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRoomTab("transcript")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                        roomTab === "transcript"
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> Live Transcript
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoomTab("code")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                        roomTab === "code"
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <Code2 className="h-3.5 w-3.5" /> Live Code Pad
                    </button>
                  </div>

                  {roomTab === "code" && (
                    <select
                      value={codeLanguage}
                      onChange={(e) => setCodeLanguage(e.target.value)}
                      className="rounded-md border bg-background px-2 py-1 text-xs text-foreground"
                    >
                      {CODE_LANGUAGES.map((lang) => (
                        <option key={lang.value} value={lang.value}>
                          {lang.label}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {roomTab === "transcript" ? (
                  <div className="flex-1 h-[380px] overflow-y-auto p-4 space-y-3.5 bg-muted/10">
                    {chatMessages.map((msg) => {
                      const isBot = msg.role === "interviewer";
                      const isFeedbackOpen = Boolean(expandedFeedback[msg.id]);

                      return (
                        <div
                          key={msg.id}
                          className={`flex gap-2.5 ${isBot ? "justify-start" : "justify-end"}`}
                        >
                          <div
                            className={`max-w-[85%] space-y-1.5 ${
                              isBot ? "items-start" : "items-end flex flex-col"
                            }`}
                          >
                            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                              <span className="font-semibold text-foreground">
                                {isBot ? "AI Interviewer" : "You"}
                              </span>
                              {isBot && msg.category && (
                                <span className="inline-flex items-center rounded-full border border-transparent bg-secondary text-secondary-foreground font-semibold transition-colors text-[10px] px-1.5 py-0">
                                  {msg.turnType === "follow_up"
                                    ? "Follow-up"
                                    : msg.category}
                                </span>
                              )}
                              <span>{msg.timestamp}</span>
                            </div>

                            <div
                              className={`rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap shadow-sm ${
                                isBot
                                  ? "bg-card border text-foreground rounded-tl-sm"
                                  : msg.skipped
                                    ? "bg-muted text-muted-foreground italic rounded-tr-sm"
                                    : "bg-primary text-primary-foreground rounded-tr-sm"
                              }`}
                            >
                              {msg.content}
                            </div>

                            {!isBot &&
                              showLiveCoach &&
                              msg.evaluation &&
                              !msg.skipped && (
                                <div className="space-y-1.5 w-full">
                                  <div className="flex justify-end">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedFeedback((prev) => ({
                                          ...prev,
                                          [msg.id]: !prev[msg.id],
                                        }))
                                      }
                                      className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400"
                                    >
                                      <Sparkles className="h-3 w-3" />
                                      Score: {msg.evaluation.score}/10 •{" "}
                                      {isFeedbackOpen ? "Hide" : "Coach Tips"}
                                    </button>
                                  </div>
                                  {isFeedbackOpen && (
                                    <div className="rounded-lg border bg-card p-2.5 text-[11px] text-muted-foreground space-y-1.5 shadow-sm">
                                      <p className="text-foreground">
                                        {msg.evaluation.feedback}
                                      </p>
                                      {msg.evaluation.improvements?.length >
                                        0 && (
                                        <p className="text-amber-600 dark:text-amber-400">
                                          Improve:{" "}
                                          {msg.evaluation.improvements.join(
                                            " • ",
                                          )}
                                        </p>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}
                          </div>
                        </div>
                      );
                    })}
                    {isBotTyping && (
                      <div className="text-xs text-muted-foreground flex items-center gap-2">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                        Interviewer is thinking...
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col p-4 gap-3 bg-muted/10">
                    <textarea
                      value={codeContent}
                      onChange={(e) => setCodeContent(e.target.value)}
                      rows={14}
                      spellCheck={false}
                      placeholder="// Write your algorithm, SQL query, or system design notes here..."
                      className="flex min-h-[80px] w-full rounded-md px-3 py-2 placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 flex-1 font-mono text-xs bg-background border border-input text-foreground leading-relaxed resize-none"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-muted-foreground">
                        Tip: Explain your time & space complexity in the reply
                        box below, then click Submit Code.
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleSendChatMessage({
                            skip: false,
                            includeCode: true,
                          })
                        }
                        disabled={
                          isBotTyping || isGeneratingSummary || interviewEnded
                        }
                        className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary hover:bg-primary/90 h-9 px-3 bg-hero-gradient text-white"
                      >
                        <Code2 className="h-3.5 w-3.5" /> Submit Code & Explain
                      </button>
                    </div>
                  </div>
                )}

                {/* Bottom Composer & Control Dock */}
                <div className="border-t bg-muted/20 p-3 space-y-2.5">
                  {interviewEnded ? (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3">
                      <span className="text-xs sm:text-sm text-foreground font-medium">
                        Live interview round complete! View your Hiring Rubric &
                        Scorecard.
                      </span>
                      <button
                        type="button"
                        onClick={() => finishInterview(qaHistory)}
                        disabled={isGeneratingSummary}
                        className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary hover:bg-primary/90 h-10 px-4 py-2 bg-hero-gradient text-white shrink-0"
                      >
                        {isGeneratingSummary ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />{" "}
                            Generating...
                          </>
                        ) : (
                          <>
                            <Award className="h-3.5 w-3.5" /> View Hiring
                            Scorecard
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex gap-2">
                        <input
                          id="candidate-answer"
                          value={answer}
                          onChange={(e) => setAnswer(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              if (
                                answer.trim() &&
                                !isBotTyping &&
                                !isGeneratingSummary
                              ) {
                                handleSendChatMessage({ skip: false });
                              }
                            }
                          }}
                          placeholder="Speak with Mic or type your explanation / clarifying question..."
                          disabled={isBotTyping || isGeneratingSummary}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs sm:text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                        />
                        <button
                          type="button"
                          onClick={() => handleSendChatMessage({ skip: false })}
                          disabled={
                            isBotTyping || isGeneratingSummary || !answer.trim()
                          }
                          className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary hover:bg-primary/90 h-10 py-2 bg-hero-gradient text-white px-4 shrink-0"
                        >
                          <Send className="h-3.5 w-3.5" /> Send
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {speechSupported && ttsSupported && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = !liveCallMode;
                                setLiveCallMode(next);
                                if (!next && isListening) stopVoiceInput();
                              }}
                              className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 px-3 h-8 rounded-full ${
                                liveCallMode
                                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                                  : "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
                              }`}
                              title="Hands-free real-time voice-to-voice interview loop"
                            >
                              <Radio
                                className={`h-3.5 w-3.5 ${liveCallMode ? "animate-pulse" : ""}`}
                              />
                              {liveCallMode ? "Live Call: ON" : "Live Call: OFF"}
                            </button>
                          )}

                          {speechSupported && (
                            <button
                              type="button"
                              onClick={toggleVoiceInput}
                              className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 px-3 h-8 rounded-full ${
                                isListening
                                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  : "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
                              }`}
                            >
                              {isListening ? (
                                <>
                                  <MicOff className="h-3.5 w-3.5" /> Mute Mic
                                </>
                              ) : (
                                <>
                                  <Mic className="h-3.5 w-3.5" /> Speak
                                </>
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={toggleCamera}
                            className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 px-3 h-8 rounded-full ${
                              cameraEnabled
                                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                                : "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
                            }`}
                          >
                            {cameraEnabled ? (
                              <>
                                <VideoOff className="h-3.5 w-3.5" /> Cam Off
                              </>
                            ) : (
                              <>
                                <Video className="h-3.5 w-3.5" /> Camera
                              </>
                            )}
                          </button>

                          {ttsSupported && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = !autoSpeak;
                                setAutoSpeak(next);
                                if (!next) {
                                  window.speechSynthesis.cancel();
                                  setIsSpeaking(false);
                                }
                              }}
                              className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 px-3 h-8 rounded-full ${
                                autoSpeak
                                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                                  : "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
                              }`}
                            >
                              {autoSpeak ? (
                                <>
                                  <Volume2 className="h-3.5 w-3.5" /> Voice On
                                </>
                              ) : (
                                <>
                                  <VolumeX className="h-3.5 w-3.5" /> Voice Off
                                </>
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setShowLiveCoach((prev) => !prev)}
                            className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 px-3 h-8 rounded-full ${
                              showLiveCoach
                                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                                : "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
                            }`}
                          >
                            <Sparkles className="h-3.5 w-3.5" /> Coach
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSendChatMessage({ skip: true })}
                          disabled={isBotTyping || isGeneratingSummary}
                          className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent px-3 h-8 text-muted-foreground hover:text-foreground"
                        >
                          <SkipForward className="h-3.5 w-3.5" /> Skip Question
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* FINAL SUMMARY REPORT */}
        {stage === "summary" && finalReport && (
          <div className="space-y-6">
            <div className="rounded-xl border bg-card p-6 shadow-card space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors bg-primary/15 text-primary border-primary/20">
                      {finalReport.readinessLevel}
                    </span>
                    {finalReport.hireSignal && (
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                          finalReport.hireSignal.includes("Strong") ||
                          finalReport.hireSignal === "Hire"
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                            : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
                        }`}
                      >
                        Hiring Signal: {finalReport.hireSignal}
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-foreground">
                    Mock Interview Performance Report
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Role: {effectiveRole} • {interviewType} • Duration:{" "}
                    {formatInterviewDuration(sessionSeconds)}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-3xl font-extrabold font-display text-primary">
                    {finalReport.overallScore}/100
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Overall Score
                  </div>
                </div>
              </div>

              {finalReport.rubricScores && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    {
                      label: "Problem Solving",
                      val: finalReport.rubricScores.problemSolving,
                    },
                    {
                      label: "Coding & Technical",
                      val: finalReport.rubricScores.codingAndTechnical,
                    },
                    {
                      label: "Communication",
                      val: finalReport.rubricScores.communication,
                    },
                    {
                      label: "Leadership & Ownership",
                      val: finalReport.rubricScores.leadershipAndOwnership,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-lg border bg-muted/25 p-3 text-center space-y-1"
                    >
                      <div className="text-[11px] font-medium text-muted-foreground">
                        {item.label}
                      </div>
                      <div className="text-lg font-bold text-foreground font-display">
                        {item.val ?? "-"}/10
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-xs sm:text-sm text-foreground leading-relaxed bg-muted/40 rounded-lg p-4">
                {finalReport.summary}
              </p>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-lg border p-4 space-y-2">
                  <h3 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                    Top Strengths
                  </h3>
                  <ul className="text-xs text-muted-foreground space-y-1.5">
                    {finalReport.topStrengths?.map((item, idx) => (
                      <li key={idx}>• {item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border p-4 space-y-2">
                  <h3 className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                    Focus Areas
                  </h3>
                  <ul className="text-xs text-muted-foreground space-y-1.5">
                    {finalReport.focusAreas?.map((item, idx) => (
                      <li key={idx}>• {item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border p-4 space-y-2">
                  <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                    Recommended Next Steps
                  </h3>
                  <ul className="text-xs text-muted-foreground space-y-1.5">
                    {finalReport.recommendedNextSteps?.map((item, idx) => (
                      <li key={idx}>• {item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {qaHistory.length > 0 && (
              <div className="rounded-xl border bg-card p-6 shadow-card space-y-4">
                <h3 className="font-display font-bold text-base text-foreground">
                  Question-by-Question Breakdown
                </h3>
                <div className="space-y-3">
                  {qaHistory.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="rounded-lg border p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-primary">
                          Q{idx + 1} • {item.topic}
                        </span>
                        <span className="inline-flex items-center rounded-full border text-foreground px-2.5 py-0.5 text-xs font-semibold transition-colors">
                          Score: {item.score}/10
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-foreground">
                        {item.question}
                      </p>
                      <p className="text-xs text-muted-foreground bg-muted/30 rounded p-2.5 whitespace-pre-wrap">
                        <strong>Your Answer:</strong> {item.answer}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        <strong>Feedback:</strong> {item.feedback}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleBackToSetup}
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs sm:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary hover:bg-primary/90 h-10 px-4 py-2 bg-hero-gradient text-white"
              >
                <RotateCcw className="h-4 w-4" /> Start Another Mock Interview
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MockInterviewSessionPage;
