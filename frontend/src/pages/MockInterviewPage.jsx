import React, { useState, useRef, useEffect, useCallback } from "react";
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
  SelectItem,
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
  RotateCcw,
  Lightbulb,
  Mic,
  MicOff,
  Volume2,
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
  "Mixed (Resume + Technical + HR)",
  "Resume Deep Dive",
  "Technical & Coding",
  "HR & Behavioral",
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
        }
        setResumeText(text);
        setResumeFileName(file.name);
      } else if (
        file.type.startsWith("image/") ||
        /\.(png|jpe?g|webp)$/i.test(lower)
      ) {
        const base64 = await readFileAsBase64(file);
        setResumeImageBase64(base64);
        setResumeMimeType(file.type || "image/png");
        setResumeFileName(file.name);
        toast.success(`Attached resume image: ${file.name}`);
      } else if (
        file.type.startsWith("text/") ||
        /\.(txt|md)$/i.test(lower)
      ) {
        const text = await file.text();
        setResumeText(text.trim());
        setResumeFileName(file.name);
        toast.success(`Loaded resume from ${file.name}`);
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
      setStage("interview");
      toast.success("Mock interview started! Good luck!");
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

  const resetToSetup = () => {
    if (ttsSupported) window.speechSynthesis.cancel();
    stopCamera();
    setStage("setup");
    setActiveFollowUp(null);
    setCurrentEvaluation(null);
    setFinalReport(null);
    setViewingHistorySession(null);
    setQaHistory([]);
    setAnswer("");
  };

  const currentQ = questions[currentIndex];
  const displayedQuestionText = activeFollowUp || currentQ?.question || "";
  const progressPct =
    questions.length > 0
      ? Math.round(
          ((currentIndex + (currentEvaluation && !activeFollowUp ? 1 : 0)) /
            questions.length) *
            100
        )
      : 0;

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

          {stage !== "setup" && (
            <Button
              variant="outline"
              size="sm"
              onClick={resetToSetup}
              className="text-xs gap-1.5 self-start sm:self-center"
            >
              <RotateCcw className="h-3.5 w-3.5" /> New Session
            </Button>
          )}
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
                    <Label className="text-xs font-semibold">Target Role</Label>
                    <Select value={targetRole} onValueChange={setTargetRole}>
                      <SelectTrigger className="text-xs">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        {TARGET_ROLES.map((role) => (
                          <SelectItem key={role} value={role} className="text-xs">
                            {role}
                          </SelectItem>
                        ))}
                        <SelectItem
                          value="__custom__"
                          className="text-xs font-medium text-primary"
                        >
                          Custom Role...
                        </SelectItem>
                      </SelectContent>
                    </Select>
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

        {/* STAGE 2: LIVE INTERVIEW */}
        {stage === "interview" && currentQ && (
          <div className="space-y-5">
            {/* Progress, Timer & Camera Controls */}
            <div className="rounded-xl border bg-card p-4 sm:p-5 shadow-card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground">
                  <span>
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                  <Badge variant="outline" className="text-[11px]">
                    {effectiveRole}
                  </Badge>
                  {providerUsed && (
                    <Badge variant="secondary" className="text-[10px] uppercase">
                      AI: {providerUsed}
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant="secondary"
                    className="text-xs font-mono gap-1.5 py-1 px-2.5"
                    title="Total session duration"
                  >
                    <Clock className="h-3 w-3 text-primary" />
                    Session {formatInterviewDuration(sessionSeconds)}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-xs font-mono py-1 px-2.5"
                    title="Current question timer"
                  >
                    Q: {formatInterviewDuration(questionSeconds)}
                  </Badge>
                  <Button
                    type="button"
                    size="sm"
                    variant={cameraEnabled ? "default" : "outline"}
                    onClick={toggleCamera}
                    className="h-7 text-xs gap-1.5"
                  >
                    {cameraEnabled ? (
                      <>
                        <VideoOff className="h-3.5 w-3.5" /> Camera Off
                      </>
                    ) : (
                      <>
                        <Video className="h-3.5 w-3.5" /> Live Camera
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-hero-gradient transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {candidateSummary?.skills?.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-muted-foreground mr-1">
                    Resume Skills:
                  </span>
                  {candidateSummary.skills.map((skill) => (
                    <Badge
                      key={skill}
                      variant="secondary"
                      className="text-[10px] px-2 py-0"
                    >
                      {skill}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              {/* Question & Answer Card */}
              <div
                className={`${
                  cameraEnabled ? "lg:col-span-2" : "lg:col-span-3"
                } rounded-xl border bg-card p-5 sm:p-6 shadow-card space-y-4`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge
                      className={`text-xs ${
                        activeFollowUp
                          ? "bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/20"
                          : "bg-primary/15 text-primary border-primary/20"
                      }`}
                    >
                      {activeFollowUp ? "AI Follow-up" : currentQ.category}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {currentQ.topic}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2">
                    {ttsSupported && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => speakQuestion(displayedQuestionText)}
                        className="h-7 text-xs gap-1 text-muted-foreground"
                      >
                        <Volume2 className="h-3.5 w-3.5" /> Read Aloud
                      </Button>
                    )}
                    {!activeFollowUp && currentQ.hint && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowHint((prev) => !prev)}
                        className="h-7 text-xs gap-1 text-amber-600 dark:text-amber-400"
                      >
                        <Lightbulb className="h-3.5 w-3.5" />
                        {showHint ? "Hide Hint" : "Show Hint"}
                      </Button>
                    )}
                  </div>
                </div>

                <h2 className="font-display text-base sm:text-lg font-bold text-foreground leading-relaxed">
                  {displayedQuestionText}
                </h2>

                {!activeFollowUp && showHint && currentQ.hint && (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                    <strong>Interviewer Hint:</strong> {currentQ.hint}
                  </div>
                )}

                {/* Answer Input */}
                {!currentEvaluation && (
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="candidate-answer" className="text-xs font-semibold">
                        Your Answer
                      </Label>
                      {speechSupported && (
                        <Button
                          type="button"
                          variant={isListening ? "destructive" : "outline"}
                          size="sm"
                          onClick={toggleVoiceInput}
                          className="h-7 text-xs gap-1.5"
                        >
                          {isListening ? (
                            <>
                              <MicOff className="h-3.5 w-3.5" /> Stop Mic
                            </>
                          ) : (
                            <>
                              <Mic className="h-3.5 w-3.5" /> Voice Answer
                            </>
                          )}
                        </Button>
                      )}
                    </div>

                    <Textarea
                      id="candidate-answer"
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder="Type your answer here as you would speak in a real interview..."
                      rows={5}
                      disabled={isEvaluating || isGeneratingSummary}
                      className="text-xs sm:text-sm leading-relaxed"
                    />

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleSkipQuestion}
                        disabled={isEvaluating || isGeneratingSummary}
                        className="text-xs gap-1.5 text-muted-foreground"
                      >
                        <SkipForward className="h-3.5 w-3.5" /> Skip
                      </Button>

                      <Button
                        type="button"
                        onClick={handleSubmitAnswer}
                        disabled={isEvaluating || !answer.trim()}
                        className="bg-hero-gradient text-white text-xs sm:text-sm gap-1.5"
                      >
                        {isEvaluating ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" /> Evaluating...
                          </>
                        ) : (
                          <>
                            <Send className="h-3.5 w-3.5" /> Submit Answer
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}

                {/* Evaluation Feedback */}
                {currentEvaluation && (
                  <div className="space-y-4 pt-3 border-t">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-bold text-sm text-foreground">
                        AI Interviewer Feedback
                      </h3>
                      <Badge
                        className={`text-xs font-bold px-3 py-1 ${
                          currentEvaluation.score >= 8
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                            : currentEvaluation.score >= 5
                              ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
                              : "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30"
                        }`}
                      >
                        Score: {currentEvaluation.score}/10
                      </Badge>
                    </div>

                    <p className="text-xs sm:text-sm text-foreground leading-relaxed bg-muted/40 rounded-lg p-3">
                      {currentEvaluation.feedback}
                    </p>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {currentEvaluation.strengths?.length > 0 && (
                        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.04] p-3 space-y-1.5">
                          <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Strengths
                          </div>
                          <ul className="text-xs text-muted-foreground space-y-1">
                            {currentEvaluation.strengths.map((s, idx) => (
                              <li key={idx}>• {s}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {currentEvaluation.improvements?.length > 0 && (
                        <div className="rounded-lg border border-amber-500/20 bg-amber-500/[0.04] p-3 space-y-1.5">
                          <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                            <AlertCircle className="h-3.5 w-3.5" /> How to Improve
                          </div>
                          <ul className="text-xs text-muted-foreground space-y-1">
                            {currentEvaluation.improvements.map((imp, idx) => (
                              <li key={idx}>• {imp}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {currentEvaluation.sampleBetterAnswer && (
                      <div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowSampleAnswer((prev) => !prev)}
                          className="text-xs text-primary px-0 h-7"
                        >
                          {showSampleAnswer
                            ? "Hide Sample Strong Answer"
                            : "View Sample Strong Answer"}
                        </Button>
                        {showSampleAnswer && (
                          <div className="mt-1.5 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground leading-relaxed">
                            {currentEvaluation.sampleBetterAnswer}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Dynamic AI Follow-Up Prompt */}
                    {currentEvaluation.followUpQuestion && !activeFollowUp && (
                      <div className="rounded-xl border border-purple-500/30 bg-purple-500/[0.06] p-3.5 space-y-2">
                        <div className="text-xs font-semibold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                          <MessageSquarePlus className="h-3.5 w-3.5" />
                          Dynamic Follow-up Question from Interviewer
                        </div>
                        <p className="text-xs sm:text-sm text-foreground">
                          {currentEvaluation.followUpQuestion}
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={handleAnswerFollowUp}
                          className="text-xs border-purple-500/40 text-purple-700 dark:text-purple-300 hover:bg-purple-500/10"
                        >
                          Answer Follow-up
                        </Button>
                      </div>
                    )}

                    <div className="flex justify-end pt-2">
                      <Button
                        type="button"
                        onClick={handleNextQuestion}
                        disabled={isGeneratingSummary}
                        className="bg-hero-gradient text-white text-xs sm:text-sm gap-1.5"
                      >
                        {isGeneratingSummary ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" /> Generating Report...
                          </>
                        ) : currentIndex + 1 < questions.length ? (
                          <>
                            Next Question <ArrowRight className="h-4 w-4" />
                          </>
                        ) : (
                          <>
                            Finish & View Report <Award className="h-4 w-4" />
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Live Webcam Preview Column */}
              {cameraEnabled && (
                <div className="lg:col-span-1 rounded-xl border bg-card p-4 shadow-card space-y-3 h-fit">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                      Live Camera Preview
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={stopCamera}
                      className="h-6 px-2 text-[11px] text-muted-foreground"
                    >
                      Hide
                    </Button>
                  </div>
                  <div className="aspect-video w-full overflow-hidden rounded-lg bg-black border">
                    <video
                      ref={videoRef}
                      autoPlay
                      muted
                      playsInline
                      className="h-full w-full object-cover -scale-x-100"
                    />
                  </div>
                  {cameraError && (
                    <p className="text-[11px] text-destructive">{cameraError}</p>
                  )}
                  <p className="text-[11px] text-muted-foreground">
                    Practice maintaining eye contact and confident posture. Video stays local in your browser.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STAGE 3: FINAL SUMMARY REPORT */}
        {stage === "summary" && finalReport && (
          <div className="space-y-6">
            <div className="rounded-xl border bg-card p-6 shadow-card space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <Badge className="mb-2 bg-primary/15 text-primary border-primary/20 text-xs">
                    {finalReport.readinessLevel}
                  </Badge>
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
