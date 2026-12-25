import { useState, useRef, useEffect, useCallback } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { api, getGenericErrorMessage } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { getInterviewHistory, deleteInterviewSession } from "@/lib/mockInterviewHistory";
import { saveActiveInterviewSession } from "@/lib/mockInterviewSessionStore";
import { Upload, ArrowLeft, Loader2, X, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
  TARGET_ROLES,
  INTERVIEW_TYPES,
  DIFFICULTIES,
  extractTextFromPdf,
  readFileAsBase64,
} from "@/components/mock-interview/mockInterviewUtils";
import { InterviewHistoryCard } from "@/components/mock-interview/InterviewHistoryCard";
import { InterviewSummaryReport } from "@/components/mock-interview/InterviewSummaryReport";

const MockInterviewPage = () => {
  const { user, loading: authLoading } = useAuth();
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
  const [usage, setUsage] = useState(null);

  // Summary & History state
  const [qaHistory, setQaHistory] = useState([]);
  const [finalReport, setFinalReport] = useState(null);
  const [history, setHistory] = useState(() => getInterviewHistory(user?.id));
  const [viewingHistorySession, setViewingHistorySession] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setHistory(getInterviewHistory(user?.id));
    if (!user?.id) return;
    api.career.mockInterview
      .getUsage()
      .then((res) => {
        if (res?.data) setUsage(res.data);
      })
      .catch(() => {});
  }, [user?.id]);

  const effectiveRole =
    targetRole === "__custom__"
      ? customRole.trim() || "Software Engineer"
      : targetRole;

  const detectRolesFromResume = useCallback(
    async ({
      text = "",
      imageBase64 = "",
      mimeType = "",
      silent = false,
    } = {}) => {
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
          toast.error(getGenericErrorMessage(err));
        }
      } finally {
        setIsSuggestingRoles(false);
      }
    },
    [],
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
            "Could not extract much text from this PDF (it may be scanned). Please try uploading a clear PDF or image.",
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
      } else if (file.type.startsWith("text/") || /\.(txt|md)$/i.test(lower)) {
        const text = (await file.text()).trim();
        setResumeText(text);
        setResumeFileName(file.name);
        toast.success(`Loaded resume from ${file.name}`);
        if (text.length >= 30) {
          detectRolesFromResume({ text });
        }
      } else {
        toast.error(
          "Unsupported file format. Please upload a PDF, TXT, or image.",
        );
      }
    } catch (err) {
      console.error("Resume parse error:", err);
      toast.error("Failed to read resume file. Please try uploading another PDF or image.");
    } finally {
      setIsParsingFile(false);
    }
  };

  const handleStartInterview = async (e) => {
    e.preventDefault();
    if (usage && usage.remainingSessions <= 0) {
      toast.error(
        `Weekly limit reached (${usage.sessionsLimit} mock interviews per week). Please try again next week.`
      );
      return;
    }
    if (!resumeText.trim() && !resumeImageBase64) {
      toast.error("Please upload your resume first.");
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

      const firstQ = payload.questions[0];
      const candidateFirstName =
        payload.candidateSummary?.name &&
        payload.candidateSummary.name !== "Candidate"
          ? payload.candidateSummary.name.split(" ")[0]
          : "there";
      const topSkills = (payload.candidateSummary?.skills || [])
        .slice(0, 3)
        .join(", ");
      const openingText = `Hi ${candidateFirstName}! I've reviewed your resume${topSkills ? ` (notably ${topSkills})` : ""} and I'll be conducting your ${difficulty} ${interviewType} mock interview for the ${effectiveRole} role.\n\nLet's get started:\n${firstQ.question}`;

      const initialMessages = [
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
      ];

      const sessionPayload = {
        candidateSummary: payload.candidateSummary || null,
        effectiveRole,
        interviewType,
        difficulty,
        resumeText: resumeText.trim(),
        totalTargetTopics: Number(questionCount) || 5,
        providerUsed: payload.providerUsed || "",
        chatMessages: initialMessages,
        questionsCovered: 1,
        qaHistory: [],
        interviewEnded: false,
        sessionSeconds: 0,
      };

      saveActiveInterviewSession(sessionPayload);
      toast.success("Live interview room started!");
      navigate("/mock-interview/session", {
        state: { session: sessionPayload },
      });
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setIsStarting(false);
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
    setStage("setup");
    setFinalReport(null);
    setViewingHistorySession(null);
    setQaHistory([]);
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

  return (
    <div className="min-h-screen pb-16">
      <div className="container mt-8 max-w-5xl mx-auto px-4 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground">
              Resume-Based AI Mock Interview
            </h1>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            {usage && (
              <span
                className={`inline-flex items-center rounded-full border border-transparent px-2.5 py-0.5 text-xs font-medium transition-colors ${
                  usage.remainingSessions > 0
                    ? "bg-secondary text-secondary-foreground"
                    : "bg-destructive text-destructive-foreground"
                }`}
              >
                Weekly Limit: {usage.remainingSessions}/{usage.sessionsLimit} left
              </span>
            )}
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

        {/* STAGE 1: SETUP + HISTORY */}
        {stage === "setup" && (
          <div className="space-y-8">
            <form
              onSubmit={handleStartInterview}
              className="grid gap-6 lg:grid-cols-5"
            >
              {/* Resume Upload */}
              <div className="lg:col-span-3 rounded-xl border bg-card p-5 shadow-card flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-semibold text-base text-foreground flex items-center gap-2">
                    1. Upload Your Resume
                  </h2>
                  {resumeFileName && (
                    <span className="inline-flex items-center rounded-full border border-transparent bg-secondary text-secondary-foreground px-2.5 py-0.5 text-xs font-semibold transition-colors gap-1">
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
                    </span>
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
                  className={`flex-1 min-h-[200px] border-2 border-dashed rounded-xl p-6 text-center cursor-pointer flex flex-col items-center justify-center transition-colors ${
                    resumeFileName
                      ? "border-emerald-500/50 bg-emerald-500/[0.03] hover:border-emerald-500/70"
                      : "hover:border-primary/60 hover:bg-primary/[0.02]"
                  }`}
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
                      <span className="text-xs font-medium">
                        Reading resume...
                      </span>
                    </div>
                  ) : resumeFileName ? (
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-10 w-10 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                        <CheckCircle2 className="h-5 w-5" />
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-foreground">
                        Resume Uploaded
                      </p>
                      <p className="text-xs text-muted-foreground max-w-full truncate px-2">
                        {resumeFileName}
                      </p>
                      
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setResumeFileName("");
                          setResumeText("");
                          setResumeImageBase64("");
                          setResumeMimeType("");
                          setSuggestedRoles([]);
                          setTargetRole("Software Engineer");
                        }}
                        className="mt-1 inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-destructive hover:border-destructive/50 transition-colors"
                      >
                        <X className="h-3 w-3" />
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                        <Upload className="h-5 w-5" />
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-foreground">
                        Upload Your Resume
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Interview Settings */}
              <div className="lg:col-span-2 rounded-xl border bg-card p-5 shadow-card space-y-4 flex flex-col justify-between">
                <div className="space-y-4">
                  <h2 className="font-display font-semibold text-base text-foreground flex items-center gap-2">
                    2. Interview Settings
                  </h2>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold leading-none">
                        Target Role
                      </label>
                      {(resumeText.trim().length >= 30 ||
                        resumeImageBase64) && (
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
                            "Detect from resume"
                          )}
                        </button>
                      )}
                    </div>
                    <select
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {suggestedRoles.length > 0 && (
                        <optgroup label="Recommended from Resume">
                          {suggestedRoles.map((role) => (
                            <option key={`rec-${role}`} value={role}>
                              {role}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {suggestedRoles.length > 0 ? (
                        <optgroup label="Standard Roles">
                          {TARGET_ROLES.filter(
                            (role) => !suggestedRoles.includes(role),
                          ).map((role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          ))}
                        </optgroup>
                      ) : (
                        TARGET_ROLES.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))
                      )}
                      <option value="__custom__">Custom Role...</option>
                    </select>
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
                      <input
                        value={customRole}
                        onChange={(e) => setCustomRole(e.target.value)}
                        placeholder="e.g. React Native Developer"
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs mt-1.5 placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      />
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold leading-none">
                      Interview Focus
                    </label>
                    <select
                      value={interviewType}
                      onChange={(e) => setInterviewType(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {INTERVIEW_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold leading-none">
                        Difficulty
                      </label>
                      <select
                        value={difficulty}
                        onChange={(e) => setDifficulty(e.target.value)}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {DIFFICULTIES.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold leading-none">Questions</label>
                      <select
                        value={questionCount}
                        onChange={(e) => setQuestionCount(e.target.value)}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <option value="3">3 Questions</option>
                        <option value="5">5 Questions</option>
                        <option value="8">8 Questions</option>
                      </select>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={
                    isStarting ||
                    isParsingFile ||
                    (!resumeText.trim() && !resumeImageBase64)
                  }
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-xs sm:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary hover:bg-primary/90 px-4 py-2 w-full bg-hero-gradient text-white h-10 mt-4"
                >
                  {isStarting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Analyzing Resume & Preparing...
                    </>
                  ) : (
                    "Start AI Mock Interview"
                  )}
                </button>
              </div>
            </form>

            {/* Saved Interview History */}
            <InterviewHistoryCard
              history={history}
              onViewReport={handleViewHistoryReport}
              onDelete={handleDeleteHistory}
            />
          </div>
        )}

        {/* STAGE 3: FINAL SUMMARY REPORT */}
        {stage === "summary" && finalReport && (
          <InterviewSummaryReport
            finalReport={finalReport}
            roleLabel={viewingHistorySession?.targetRole || effectiveRole}
            interviewTypeLabel={viewingHistorySession?.interviewType || interviewType}
            durationSeconds={viewingHistorySession?.durationSeconds ?? 0}
            qaHistory={qaHistory}
            onStartAnother={resetToSetup}
            variant="history"
          />
        )}
      </div>
    </div>
  );
};

export default MockInterviewPage;
