import React, { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import * as pdfjsLib from "pdfjs-dist";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import {
  getInterviewHistory,
  saveInterviewSession,
  deleteInterviewSession,
  formatInterviewDuration,
} from "@/lib/mockInterviewHistory";
import { recordDailyActivity } from "@/lib/dailyStreak";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Bot,
  Upload,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Lightbulb,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Award,
  Loader2,
  Send,
  SkipForward,
  X,
  Clock,
  Video,
  VideoOff,
  MessageSquarePlus,
  History,
  Trash2,
  Eye,
  User,
  Code2,
  PhoneOff,
  MessageSquare,
} from "lucide-react";
import { toast } from "sonner";

if (typeof window !== "undefined") {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version || "6.3.289"}/build/pdf.worker.min.mjs`;
}

const TARGET_ROLES = [
  "Software Engineer",
  "Full Stack Developer",
  "Frontend Developer",
  "Backend Developer",
  "AI / ML Engineer",
  "Data Analyst",
  "Cloud / DevOps Engineer",
  "Embedded / Core Engineer",
];

const INTERVIEW_TYPES = [
  "Full Loop (Coding + Design + Behavioral)",
  "Coding & DSA",
  "System Design",
  "Behavioral & Leadership",
  "Mixed (Resume + Technical + HR)",
  "Resume Deep Dive",
];

const CODE_LANGUAGES = [
  { value: "javascript", label: "JavaScript" },
  { value: "python", label: "Python" },
  { value: "java", label: "Java" },
  { value: "cpp", label: "C++" },
  { value: "go", label: "Go" },
  { value: "sql", label: "SQL" },
];

const DIFFICULTIES = ["Beginner / Fresher", "Intermediate", "Advanced"];

async function extractTextFromPdf(file) {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const pagesText = [];
  const maxPages = Math.min(pdf.numPages, 8);
  for (let i = 1; i <= maxPages; i += 1) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items.map((item) => item.str || "").filter(Boolean);
    pagesText.push(strings.join(" "));
  }
  return pagesText.join("\n\n").trim();
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

const MockInterviewPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Stage: "setup" | "interview" | "summary"
  const [stage, setStage] = useState("setup");

  // Setup state
  const [resumeFileName, setResumeFileName] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [resumeImageBase64, setResumeImageBase64] = useState("");
  const [resumeMimeType, setResumeMimeType] = useState("");
  const [isParsingFile, setIsParsingFile] = useState(false);

  const [targetRole, setTargetRole] = useState("Software Engineer");
  const [customRole, setCustomRole] = useState("");
  const [suggestedRoles, setSuggestedRoles] = useState([]);
  const [isSuggestingRoles, setIsSuggestingRoles] = useState(false);
  const [interviewType, setInterviewType] = useState(INTERVIEW_TYPES[0]);
  const [difficulty, setDifficulty] = useState("Intermediate");
  const [questionCount, setQuestionCount] = useState("5");
  const [isStarting, setIsStarting] = useState(false);

  // Interview session state
  const [candidateSummary, setCandidateSummary] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeFollowUp, setActiveFollowUp] = useState(null);
  const [answer, setAnswer] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [currentEvaluation, setCurrentEvaluation] = useState(null);
  const [showSampleAnswer, setShowSampleAnswer] = useState(false);
  const [qaHistory, setQaHistory] = useState([]);
  const [providerUsed, setProviderUsed] = useState("");

  // Live interview room state
  const [roomTab, setRoomTab] = useState("transcript"); // "transcript" | "code"
  const [codeLanguage, setCodeLanguage] = useState("javascript");
  const [codeContent, setCodeContent] = useState("// Write your solution or system design notes here...\n");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [questionsCovered, setQuestionsCovered] = useState(1);
  const [isBotTyping, setIsBotTyping] = useState(false);
  const [interviewEnded, setInterviewEnded] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [showLiveCoach, setShowLiveCoach] = useState(true);
  const [expandedHints, setExpandedHints] = useState({});
  const [expandedFeedback, setExpandedFeedback] = useState({});
  const chatEndRef = useRef(null);

  // Timers
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [questionSeconds, setQuestionSeconds] = useState(0);

  // Live Webcam Preview
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Summary & History state
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [finalReport, setFinalReport] = useState(null);
  const [history, setHistory] = useState(() => getInterviewHistory(user?.id));
  const [viewingHistorySession, setViewingHistorySession] = useState(null);

  // Voice input state
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const fileInputRef = useRef(null);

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

  useEffect(() => {
    setHistory(getInterviewHistory(user?.id));
  }, [user?.id]);

  useEffect(() => {
    if (stage !== "interview") {
      stopCamera();
      return undefined;
    }

    const timer = setInterval(() => {
      setSessionSeconds((prev) => prev + 1);
      setQuestionSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [stage, stopCamera]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (ttsSupported) {
        window.speechSynthesis.cancel();
      }
      stopCamera();
    };
  }, [ttsSupported, stopCamera]);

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

  const effectiveRole =
    targetRole === "__custom__" ? customRole.trim() || "Software Engineer" : targetRole;

  const detectRolesFromResume = useCallback(
    async ({ text = "", imageBase64 = "", mimeType = "", silent = false } = {}) => {
      const cleanText = String(text || "").trim();
      if (!cleanText && !imageBase64) return;
      setIsSuggestingRoles(true);
      try {
        const res = await api.career.mockInterview.suggestRoles({
          resumeText: cleanText,
          imageBase64: imageBase64 || undefined,
          mimeType: mimeType || undefined,
        });
        const roles = res?.data?.recommendedRoles || [];
        if (roles.length > 0) {
          setSuggestedRoles(roles);
          setTargetRole(roles[0]);
          if (!silent) {
            toast.success(`Selected "${roles[0]}" based on your resume`);
          }
        }
      } catch (err) {
        if (!silent) {
          toast.error(err.message || "Could not detect target roles from resume");
        }
      } finally {
        setIsSuggestingRoles(false);
      }
    },
    []
  );

  const handleFileUpload = async (file) => {
    if (!file) return;
    setIsParsingFile(true);
    setResumeImageBase64("");
    setResumeMimeType("");
    try {
      const lower = file.name.toLowerCase();
      if (file.type === "application/pdf" || lower.endsWith(".pdf")) {
        const text = await extractTextFromPdf(file);
        if (!text || text.length < 30) {
          toast.warning(
            "Could not extract much text from this PDF (it may be scanned). You can paste your resume text below or upload an image."
          );
        } else {
          toast.success(`Extracted resume text from ${file.name}`);
          detectRolesFromResume({ text });
        }
        setResumeText(text);
        setResumeFileName(file.name);
      } else if (
        file.type.startsWith("image/") ||
        /\.(png|jpe?g|webp)$/i.test(lower)
      ) {
        const base64 = await readFileAsBase64(file);
        const detectedMime = file.type || "image/png";
        setResumeImageBase64(base64);
        setResumeMimeType(detectedMime);
        setResumeFileName(file.name);
        toast.success(`Attached resume image: ${file.name}`);
        detectRolesFromResume({ imageBase64: base64, mimeType: detectedMime });
      } else if (
        file.type.startsWith("text/") ||
        /\.(txt|md)$/i.test(lower)
      ) {
        const text = (await file.text()).trim();
        setResumeText(text);
        setResumeFileName(file.name);
        toast.success(`Loaded resume from ${file.name}`);
        if (text.length >= 30) {
          detectRolesFromResume({ text });
        }
      } else {
        toast.error("Unsupported file format. Please upload a PDF, TXT, or image.");
      }
    } catch (err) {
      console.error("Resume parse error:", err);
      toast.error("Failed to read resume file. Try pasting your resume text.");
    } finally {
      setIsParsingFile(false);
    }
  };

  const handleStartInterview = async (e) => {
    e.preventDefault();
    if (!resumeText.trim() && !resumeImageBase64) {
      toast.error("Please upload your resume or paste your resume text first.");
      return;
    }

    setIsStarting(true);
    try {
      const res = await api.career.mockInterview.start({
        resumeText: resumeText.trim(),
        imageBase64: resumeImageBase64 || undefined,
        mimeType: resumeMimeType || undefined,
        targetRole: effectiveRole,
        interviewType,
        difficulty,
        questionCount: Number(questionCount) || 5,
        interviewStyle: "live",
      });

      const payload = res.data;
      if (!payload?.questions?.length) {
        throw new Error("No questions were generated.");
      }

      setCandidateSummary(payload.candidateSummary || null);
      setQuestions(payload.questions);
      setProviderUsed(payload.providerUsed || "");
      setCurrentIndex(0);
      setActiveFollowUp(null);
      setAnswer("");
      setShowHint(false);
      setCurrentEvaluation(null);
      setShowSampleAnswer(false);
      setQaHistory([]);
      setFinalReport(null);
      setViewingHistorySession(null);
      setSessionSeconds(0);
      setQuestionSeconds(0);

      const firstQ = payload.questions[0];
      const candidateFirstName =
        payload.candidateSummary?.name &&
        payload.candidateSummary.name !== "Candidate"
          ? payload.candidateSummary.name.split(" ")[0]
          : "there";
      const topSkills = (payload.candidateSummary?.skills || []).slice(0, 3).join(", ");
      const openingText = `Hi ${candidateFirstName}! I've reviewed your resume${topSkills ? ` (notably ${topSkills})` : ""} and I'll be conducting your ${difficulty} ${interviewType} mock interview for the ${effectiveRole} role.\n\nLet's get started:\n${firstQ.question}`;

      setChatMessages([
        {
          id: "msg-init-1",
          role: "interviewer",
          content: openingText,
          category: firstQ.category,
          topic: firstQ.topic,
          hint: firstQ.hint || null,
          turnType: "next_question",
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
      setQuestionsCovered(1);
      setInterviewEnded(false);
      setExpandedHints({});
      setExpandedFeedback({});
      setRoomTab("transcript");
      setCodeContent("// Write your solution or system design notes here...\n");
      const shouldAutoSpeak = ttsSupported;
      if (ttsSupported) {
        setAutoSpeak(true);
      }
      setStage("interview");
      if ((autoSpeak || shouldAutoSpeak) && ttsSupported) {
        speakQuestion(openingText);
      }
      toast.success("Live interview room started!");
    } catch (err) {
      toast.error(err.message || "Failed to start mock interview");
    } finally {
      setIsStarting(false);
    }
  };

  const toggleVoiceInput = () => {
    if (!speechSupported) return;
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.continuous = true;

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) {
          transcript += `${event.results[i][0].transcript} `;
        }
      }
      if (transcript.trim()) {
        setAnswer((prev) =>
          prev ? `${prev.trim()} ${transcript.trim()}` : transcript.trim()
        );
      }
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const speakQuestion = (text) => {
    if (!ttsSupported || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const handleSubmitAnswer = async () => {
    const trimmed = answer.trim();
    if (!trimmed || isEvaluating) {
      toast.error("Please type or speak your answer first.");
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }

    const currentQ = questions[currentIndex];
    const isFollowUpTurn = Boolean(activeFollowUp);
    const questionText = activeFollowUp || currentQ.question;

    setIsEvaluating(true);
    try {
      const res = await api.career.mockInterview.evaluate({
        resumeText: resumeText.trim(),
        targetRole: effectiveRole,
        interviewType,
        question: questionText,
        answer: trimmed,
        isFollowUp: isFollowUpTurn,
      });
      const evaluation = res.data;
      setCurrentEvaluation(evaluation);
      setQaHistory((prev) => [
        ...prev,
        {
          id: isFollowUpTurn ? `${currentQ.id}-followup` : currentQ.id,
          category: isFollowUpTurn ? "Follow-up" : currentQ.category,
          topic: isFollowUpTurn ? `${currentQ.topic} (Follow-up)` : currentQ.topic,
          question: questionText,
          answer: trimmed,
          score: evaluation.score,
          feedback: evaluation.feedback,
        },
      ]);
    } catch (err) {
      toast.error(err.message || "Failed to evaluate answer");
    } finally {
      setIsEvaluating(false);
    }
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

      const updated = saveInterviewSession(user?.id, {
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
      setHistory(updated);
      recordDailyActivity(user?.id, 2);
      stopCamera();
      setStage("summary");
      toast.success("Interview saved to your dashboard history!");
    } catch (err) {
      toast.error(err.message || "Failed to generate summary");
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const handleSkipQuestion = async () => {
    const currentQ = questions[currentIndex];
    const questionText = activeFollowUp || currentQ.question;
    const isFollowUpTurn = Boolean(activeFollowUp);
    const skippedEntry = {
      id: isFollowUpTurn ? `${currentQ.id}-followup` : currentQ.id,
      category: isFollowUpTurn ? "Follow-up" : currentQ.category,
      topic: isFollowUpTurn ? `${currentQ.topic} (Follow-up)` : currentQ.topic,
      question: questionText,
      answer: "(Skipped)",
      score: 0,
      feedback: "Question was skipped.",
    };
    const nextHistory = [...qaHistory, skippedEntry];
    setQaHistory(nextHistory);

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setActiveFollowUp(null);
      setAnswer("");
      setShowHint(false);
      setCurrentEvaluation(null);
      setShowSampleAnswer(false);
      setQuestionSeconds(0);
    } else {
      await finishInterview(nextHistory);
    }
  };

  const handleAnswerFollowUp = () => {
    if (!currentEvaluation?.followUpQuestion) return;
    if (ttsSupported) window.speechSynthesis.cancel();
    setActiveFollowUp(currentEvaluation.followUpQuestion);
    setAnswer("");
    setShowHint(false);
    setCurrentEvaluation(null);
    setShowSampleAnswer(false);
    setQuestionSeconds(0);
  };

  const handleNextQuestion = async () => {
    if (ttsSupported) window.speechSynthesis.cancel();
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setActiveFollowUp(null);
      setAnswer("");
      setShowHint(false);
      setCurrentEvaluation(null);
      setShowSampleAnswer(false);
      setQuestionSeconds(0);
    } else {
      await finishInterview(qaHistory);
    }
  };

  const handleViewHistoryReport = (session) => {
    setViewingHistorySession(session);
    setFinalReport(session);
    setQaHistory(session.qaHistory || []);
    setStage("summary");
  };

  const handleDeleteHistory = (sessionId) => {
    const next = deleteInterviewSession(user?.id, sessionId);
    setHistory(next);
    toast.info("Removed interview from history");
  };

  useEffect(() => {
    if (stage === "interview") {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, isBotTyping, stage]);

  const handleSendChatMessage = async ({ skip = false, includeCode = false } = {}) => {
    if (isBotTyping || isGeneratingSummary || interviewEnded) return;
    const trimmed = answer.trim();
    const hasCustomCode =
      includeCode &&
      codeContent.trim() &&
      codeContent.trim() !== "// Write your solution or system design notes here...";

    if (!skip && !trimmed && !hasCustomCode) {
      toast.error("Please type, speak, or write code before sending.");
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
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
        targetQuestionCount: Number(questionCount) || 5,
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
            m.id === candidateMsgId ? { ...m, evaluation: data.evaluation } : m
          )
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
      toast.error(err.message || "Interviewer failed to respond. Please try again.");
    } finally {
      setIsBotTyping(false);
    }
  };

  const resetToSetup = () => {
    if (ttsSupported) window.speechSynthesis.cancel();
    stopCamera();
    setStage("setup");
    setActiveFollowUp(null);
    setCurrentEvaluation(null);
    setFinalReport(null);
    setViewingHistorySession(null);
    setQaHistory([]);
    setChatMessages([]);
    setQuestionsCovered(1);
    setInterviewEnded(false);
    setAnswer("");
  };

  const currentQ = questions[currentIndex];
  const totalTargetTopics = Number(questionCount) || questions.length || 5;
  const progressPct = interviewEnded
    ? 100
    : Math.min(
        100,
        Math.round((Math.min(questionsCovered, totalTargetTopics) / totalTargetTopics) * 100)
      );

  return (
    <div className="min-h-screen pb-16">
      <div className="container mt-8 max-w-5xl mx-auto px-4 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border bg-primary/10 px-3 py-1 text-xs font-semibold text-primary mb-2">
              <Bot className="h-3.5 w-3.5" /> AI Mock Interviewer
            </div>
            <h1 className="font-display text-2xl md:text-3xl font-extrabold text-foreground">
              Resume-Based AI Mock Interview
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Upload your resume, practice with live timer, webcam preview, dynamic AI follow-ups, and save reports to your dashboard.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            {stage !== "setup" && (
              <Button
                variant="outline"
                size="sm"
                onClick={resetToSetup}
                className="text-xs gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" /> New Session
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (window.opener) {
                  window.close();
                }
                navigate("/");
              }}
              className="text-xs gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {typeof window !== "undefined" && window.opener ? "Close Window" : "Back to Home"}
            </Button>
          </div>
        </div>

        {/* STAGE 1: SETUP + HISTORY */}
        {stage === "setup" && (
          <div className="space-y-8">
            <form onSubmit={handleStartInterview} className="grid gap-6 lg:grid-cols-5">
              {/* Resume Upload & Text */}
              <div className="lg:col-span-3 rounded-xl border bg-card p-5 shadow-card space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-base text-foreground flex items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" /> 1. Upload Your Resume
                  </h2>
                  {resumeFileName && (
                    <Badge variant="secondary" className="text-xs gap-1">
                      {resumeFileName}
                      <button
                        type="button"
                        onClick={() => {
                          setResumeFileName("");
                          setResumeText("");
                          setResumeImageBase64("");
                          setResumeMimeType("");
                          setSuggestedRoles([]);
                          setTargetRole("Software Engineer");
                        }}
                        className="ml-1 hover:text-destructive"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  )}
                </div>

                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleFileUpload(file);
                  }}
                  className="border-2 border-dashed rounded-xl p-6 text-center cursor-pointer hover:border-primary/60 hover:bg-primary/[0.02] transition-colors"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.txt,.md,.png,.jpg,.jpeg,.webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file);
                      e.target.value = "";
                    }}
                  />
                  {isParsingFile ? (
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <Loader2 className="h-7 w-7 animate-spin text-primary" />
                      <span className="text-xs font-medium">Reading resume...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                        <Upload className="h-5 w-5" />
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-foreground">
                        Click to upload or drag & drop your resume
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Supports PDF, TXT, MD, or Resume Screenshot (PNG/JPG)
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="resume-text" className="text-xs font-semibold">
                    Resume Content (auto-filled from PDF/TXT, or paste directly)
                  </Label>
                  <Textarea
                    id="resume-text"
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                    placeholder="Your extracted resume text will appear here. You can also paste your skills, projects, and experience directly..."
                    rows={8}
                    className="text-xs leading-relaxed"
                  />
                </div>
              </div>

              {/* Interview Settings */}
              <div className="lg:col-span-2 rounded-xl border bg-card p-5 shadow-card space-y-4 flex flex-col justify-between">
                <div className="space-y-4">
                  <h2 className="font-display font-bold text-base text-foreground flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" /> 2. Interview Settings
                  </h2>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-xs font-semibold">Target Role</Label>
                      {(resumeText.trim().length >= 30 || resumeImageBase64) && (
                        <button
                          type="button"
                          disabled={isSuggestingRoles}
                          onClick={() =>
                            detectRolesFromResume({
                              text: resumeText,
                              imageBase64: resumeImageBase64,
                              mimeType: resumeMimeType,
                            })
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline disabled:opacity-60"
                        >
                          {isSuggestingRoles ? (
                            <>
                              <Loader2 className="h-3 w-3 animate-spin" />
                              Detecting roles...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3 w-3" />
                              Detect from resume
                            </>
                          )}
                        </button>
                      )}
                    </div>
                    <Select value={targetRole} onValueChange={setTargetRole}>
                      <SelectTrigger className="text-xs">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        {suggestedRoles.length > 0 && (
                          <>
                            <SelectGroup>
                              <SelectLabel className="text-[11px] font-semibold text-primary">
                                Recommended from Resume
                              </SelectLabel>
                              {suggestedRoles.map((role) => (
                                <SelectItem key={`rec-${role}`} value={role} className="text-xs">
                                  {role}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                            <SelectSeparator />
                          </>
                        )}
                        <SelectGroup>
                          {suggestedRoles.length > 0 && (
                            <SelectLabel className="text-[11px] font-semibold text-muted-foreground">
                              Standard Roles
                            </SelectLabel>
                          )}
                          {TARGET_ROLES.filter((role) => !suggestedRoles.includes(role)).map((role) => (
                            <SelectItem key={role} value={role} className="text-xs">
                              {role}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                        <SelectItem
                          value="__custom__"
                          className="text-xs font-medium text-primary"
                        >
                          Custom Role...
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    {suggestedRoles.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] font-medium text-muted-foreground">
                          Resume matches:
                        </span>
                        {suggestedRoles.map((role) => {
                          const isSelected = targetRole === role;
                          return (
                            <button
                              key={`chip-${role}`}
                              type="button"
                              onClick={() => setTargetRole(role)}
                              className={`rounded-full px-2 py-0.5 text-[10px] font-medium border transition-colors ${
                                isSelected
                                  ? "bg-primary text-primary-foreground border-primary"
                                  : "bg-muted/50 text-muted-foreground border-border hover:border-primary/50 hover:text-foreground"
                              }`}
                            >
                              {role}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {targetRole === "__custom__" && (
                      <Input
                        value={customRole}
                        onChange={(e) => setCustomRole(e.target.value)}
                        placeholder="e.g. React Native Developer"
                        className="text-xs mt-1.5"
                      />
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Interview Focus</Label>
                    <Select value={interviewType} onValueChange={setInterviewType}>
                      <SelectTrigger className="text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {INTERVIEW_TYPES.map((type) => (
                          <SelectItem key={type} value={type} className="text-xs">
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Difficulty</Label>
                      <Select value={difficulty} onValueChange={setDifficulty}>
                        <SelectTrigger className="text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {DIFFICULTIES.map((lvl) => (
                            <SelectItem key={lvl} value={lvl} className="text-xs">
                              {lvl}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Questions</Label>
                      <Select value={questionCount} onValueChange={setQuestionCount}>
                        <SelectTrigger className="text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="3" className="text-xs">3 Questions</SelectItem>
                          <SelectItem value="5" className="text-xs">5 Questions</SelectItem>
                          <SelectItem value="8" className="text-xs">8 Questions</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={
                    isStarting ||
                    isParsingFile ||
                    (!resumeText.trim() && !resumeImageBase64)
                  }
                  className="w-full bg-hero-gradient text-white text-xs sm:text-sm h-10 gap-2 mt-4"
                >
                  {isStarting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Analyzing Resume & Preparing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Start AI Mock Interview
                    </>
                  )}
                </Button>
              </div>
            </form>

            {/* Saved Interview History */}
            {history.length > 0 && (
              <div className="rounded-xl border bg-card p-5 shadow-card space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-base text-foreground flex items-center gap-2">
                    <History className="h-4 w-4 text-primary" /> Past Mock Interviews
                  </h2>
                  <Badge variant="secondary" className="text-xs">
                    {history.length} saved
                  </Badge>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {history.slice(0, 6).map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border p-3.5 flex items-center justify-between gap-3 hover:border-primary/40 transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-xs sm:text-sm text-foreground truncate">
                            {item.targetRole}
                          </span>
                          <Badge variant="outline" className="text-[10px]">
                            {item.overallScore}/100
                          </Badge>
                        </div>
                        <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-2">
                          <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                          <span>•</span>
                          <span>{formatInterviewDuration(item.durationSeconds)}</span>
                          <span>•</span>
                          <span>{item.readinessLevel}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewHistoryReport(item)}
                          className="h-8 px-2 text-xs gap-1"
                          title="View Report"
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteHistory(item.id)}
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STAGE 2: LIVE INTERVIEW ROOM */}
        {stage === "interview" && chatMessages.length > 0 && (() => {
          const latestBotMsg = [...chatMessages].reverse().find((m) => m.role === "interviewer");
          const isLatestHintOpen = latestBotMsg ? Boolean(expandedHints[latestBotMsg.id]) : false;

          return (
            <div className="rounded-xl border bg-card text-foreground shadow-card overflow-hidden">
              {/* Top Room Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b bg-muted/30">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/10 border border-red-500/30 px-2.5 py-0.5 font-semibold text-red-600 dark:text-red-400">
                    <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                    LIVE
                  </span>
                  <span className="font-display font-bold text-foreground">
                    {effectiveRole}
                  </span>
                  <span className="text-muted-foreground">•</span>
                  <span className="text-muted-foreground">{interviewType}</span>
                  <Badge variant="secondary" className="text-[10px]">
                    Topic {Math.min(questionsCovered, totalTargetTopics)}/{totalTargetTopics}
                  </Badge>
                  {providerUsed && (
                    <Badge variant="outline" className="text-[10px] uppercase text-primary border-primary/30">
                      AI: {providerUsed}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs font-mono gap-1.5 py-1 px-2.5">
                    <Clock className="h-3 w-3 text-primary" />
                    {formatInterviewDuration(sessionSeconds)}
                  </Badge>
                  {qaHistory.length > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() => finishInterview(qaHistory)}
                      disabled={isGeneratingSummary || isBotTyping}
                      className="h-7 text-xs gap-1.5"
                    >
                      {isGeneratingSummary ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Scoring...
                        </>
                      ) : (
                        <>
                          <PhoneOff className="h-3.5 w-3.5" /> End Call
                        </>
                      )}
                    </Button>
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

              {/* Main Split Stage: Video Tiles (Left) + Transcript/Code Pad (Right) */}
              <div className="grid lg:grid-cols-12 min-h-[540px]">
                {/* Left: Live Video Call Tiles */}
                <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r p-4 flex flex-col gap-3 bg-muted/15">
                  {/* AI Interviewer Tile */}
                  <div className="relative flex-1 min-h-[240px] rounded-xl border bg-card shadow-sm overflow-hidden flex flex-col items-center justify-center p-4">
                    <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                      <Badge variant="secondary" className="text-[10px] font-semibold">
                        Senior Technical Interviewer
                      </Badge>
                      {latestBotMsg?.topic && (
                        <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px]">
                          {latestBotMsg.topic}
                        </Badge>
                      )}
                    </div>

                    <div className="absolute top-3 right-3 flex items-center gap-1">
                      {ttsSupported && latestBotMsg && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => speakQuestion(latestBotMsg.content)}
                          className="h-6 px-2 text-[10px] gap-1"
                          title="Replay interviewer voice"
                        >
                          <Volume2 className="h-3 w-3" /> Speak
                        </Button>
                      )}
                      {latestBotMsg?.hint && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setExpandedHints((prev) => ({
                              ...prev,
                              [latestBotMsg.id]: !prev[latestBotMsg.id],
                            }))
                          }
                          className="h-6 px-2 text-[10px] gap-1 border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
                        >
                          <Lightbulb className="h-3 w-3" /> Hint
                        </Button>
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
                        <span className="text-[11px]">Camera is off (click Camera below to enable)</span>
                      </div>
                    )}
                    <div className="absolute bottom-2 left-2.5 flex items-center gap-1.5 rounded-md bg-card/90 backdrop-blur-sm px-2 py-0.5 text-[11px] text-foreground border shadow-sm">
                      {isListening ? (
                        <Mic className="h-3 w-3 text-emerald-500 animate-pulse" />
                      ) : (
                        <MicOff className="h-3 w-3 text-muted-foreground" />
                      )}
                      <span className="font-medium">{candidateSummary?.name || "You"}</span>
                    </div>
                  </div>
                </div>

                {/* Right: Tabbed Workspace (Live Transcript & Code Editor) */}
                <div className="lg:col-span-7 flex flex-col bg-card">
                  {/* Workspace Tabs */}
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

                  {/* Tab Body */}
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
                                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                                    {msg.turnType === "follow_up" ? "Follow-up" : msg.category}
                                  </Badge>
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

                              {!isBot && showLiveCoach && msg.evaluation && !msg.skipped && (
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
                                      Score: {msg.evaluation.score}/10 • {isFeedbackOpen ? "Hide" : "Coach Tips"}
                                    </button>
                                  </div>
                                  {isFeedbackOpen && (
                                    <div className="rounded-lg border bg-card p-2.5 text-[11px] text-muted-foreground space-y-1.5 shadow-sm">
                                      <p className="text-foreground">{msg.evaluation.feedback}</p>
                                      {msg.evaluation.improvements?.length > 0 && (
                                        <p className="text-amber-600 dark:text-amber-400">
                                          Improve: {msg.evaluation.improvements.join(" • ")}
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
                      <Textarea
                        value={codeContent}
                        onChange={(e) => setCodeContent(e.target.value)}
                        rows={14}
                        spellCheck={false}
                        placeholder="// Write your algorithm, SQL query, or system design notes here..."
                        className="flex-1 font-mono text-xs bg-background border text-foreground leading-relaxed resize-none"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-muted-foreground">
                          Tip: Explain your time & space complexity in the reply box below, then click Submit Code.
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleSendChatMessage({ skip: false, includeCode: true })}
                          disabled={isBotTyping || isGeneratingSummary || interviewEnded}
                          className="bg-hero-gradient text-white text-xs gap-1.5"
                        >
                          <Code2 className="h-3.5 w-3.5" /> Submit Code & Explain
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Bottom Composer & Control Dock */}
                  <div className="border-t bg-muted/20 p-3 space-y-2.5">
                    {interviewEnded ? (
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3">
                        <span className="text-xs sm:text-sm text-foreground font-medium">
                          Live interview round complete! View your Hiring Rubric & Scorecard.
                        </span>
                        <Button
                          type="button"
                          onClick={() => finishInterview(qaHistory)}
                          disabled={isGeneratingSummary}
                          className="bg-hero-gradient text-white text-xs gap-1.5 shrink-0"
                        >
                          {isGeneratingSummary ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Generating...
                            </>
                          ) : (
                            <>
                              <Award className="h-3.5 w-3.5" /> View Hiring Scorecard
                            </>
                          )}
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="flex gap-2">
                          <Input
                            id="candidate-answer"
                            value={answer}
                            onChange={(e) => setAnswer(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                if (answer.trim() && !isBotTyping && !isGeneratingSummary) {
                                  handleSendChatMessage({ skip: false });
                                }
                              }
                            }}
                            placeholder="Speak with Mic or type your explanation / clarifying question..."
                            disabled={isBotTyping || isGeneratingSummary}
                            className="bg-background text-xs sm:text-sm"
                          />
                          <Button
                            type="button"
                            onClick={() => handleSendChatMessage({ skip: false })}
                            disabled={isBotTyping || isGeneratingSummary || !answer.trim()}
                            className="bg-hero-gradient text-white text-xs px-4 gap-1.5 shrink-0"
                          >
                            <Send className="h-3.5 w-3.5" /> Send
                          </Button>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {speechSupported && (
                              <Button
                                type="button"
                                size="sm"
                                variant={isListening ? "destructive" : "outline"}
                                onClick={toggleVoiceInput}
                                className="h-8 rounded-full text-xs gap-1.5"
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
                              </Button>
                            )}

                            <Button
                              type="button"
                              size="sm"
                              variant={cameraEnabled ? "default" : "outline"}
                              onClick={toggleCamera}
                              className="h-8 rounded-full text-xs gap-1.5"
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
                            </Button>

                            {ttsSupported && (
                              <Button
                                type="button"
                                size="sm"
                                variant={autoSpeak ? "default" : "outline"}
                                onClick={() => {
                                  const next = !autoSpeak;
                                  setAutoSpeak(next);
                                  if (!next) {
                                    window.speechSynthesis.cancel();
                                    setIsSpeaking(false);
                                  }
                                }}
                                className="h-8 rounded-full text-xs gap-1.5"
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
                              </Button>
                            )}

                            <Button
                              type="button"
                              size="sm"
                              variant={showLiveCoach ? "default" : "outline"}
                              onClick={() => setShowLiveCoach((prev) => !prev)}
                              className="h-8 rounded-full text-xs gap-1.5"
                            >
                              <Sparkles className="h-3.5 w-3.5" /> Coach
                            </Button>
                          </div>

                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => handleSendChatMessage({ skip: true })}
                            disabled={isBotTyping || isGeneratingSummary}
                            className="h-8 text-xs text-muted-foreground hover:text-foreground gap-1"
                          >
                            <SkipForward className="h-3.5 w-3.5" /> Skip Question
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}


        {/* STAGE 3: FINAL SUMMARY REPORT */}
        {stage === "summary" && finalReport && (
          <div className="space-y-6">
            <div className="rounded-xl border bg-card p-6 shadow-card space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <Badge className="bg-primary/15 text-primary border-primary/20 text-xs">
                      {finalReport.readinessLevel}
                    </Badge>
                    {finalReport.hireSignal && (
                      <Badge
                        className={`text-xs font-semibold ${
                          finalReport.hireSignal.includes("Strong") ||
                          finalReport.hireSignal === "Hire"
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                            : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
                        }`}
                      >
                        Hiring Signal: {finalReport.hireSignal}
                      </Badge>
                    )}
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-foreground">
                    Mock Interview Performance Report
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Role: {viewingHistorySession?.targetRole || effectiveRole} •{" "}
                    {viewingHistorySession?.interviewType || interviewType} • Duration:{" "}
                    {formatInterviewDuration(
                      viewingHistorySession?.durationSeconds ?? sessionSeconds
                    )}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-3xl font-extrabold font-display text-primary">
                    {finalReport.overallScore}/100
                  </div>
                  <div className="text-xs text-muted-foreground">Overall Score</div>
                </div>
              </div>

              {finalReport.rubricScores && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: "Problem Solving", val: finalReport.rubricScores.problemSolving },
                    { label: "Coding & Technical", val: finalReport.rubricScores.codingAndTechnical },
                    { label: "Communication", val: finalReport.rubricScores.communication },
                    { label: "Leadership & Ownership", val: finalReport.rubricScores.leadershipAndOwnership },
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
                    Next Steps
                  </h3>
                  <ul className="text-xs text-muted-foreground space-y-1.5">
                    {finalReport.recommendedNextSteps?.map((item, idx) => (
                      <li key={idx}>• {item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Question Breakdown */}
            <div className="space-y-3">
              <h3 className="font-display font-bold text-base text-foreground">
                Question-by-Question Review
              </h3>
              {qaHistory.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="rounded-xl border bg-card p-4 shadow-card space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-primary">
                      Q{idx + 1} • {item.topic}
                    </span>
                    <Badge variant="secondary" className="text-xs">
                      {item.score}/10
                    </Badge>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-foreground">
                    {item.question}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    <strong>Your Answer:</strong> {item.answer}
                  </p>
                  <p className="text-xs text-muted-foreground bg-muted/30 rounded p-2">
                    <strong>Feedback:</strong> {item.feedback}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <Button
                onClick={resetToSetup}
                className="bg-hero-gradient text-white text-xs sm:text-sm gap-1.5"
              >
                <RotateCcw className="h-4 w-4" /> Start Another Mock Interview
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MockInterviewPage;
