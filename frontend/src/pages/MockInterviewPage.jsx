import { useState, useRef, useEffect } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { api, getGenericErrorMessage } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import {
  getInterviewHistory,
  deleteInterviewSession,
} from "@/lib/mockInterviewHistory";
import { saveActiveInterviewSession } from "@/lib/mockInterviewSessionStore";
import { Upload, ArrowLeft, Loader2, X, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
  TARGET_ROLES,
  INTERVIEW_TYPES,
  DIFFICULTIES,
  readFileAsBase64,
} from "@/components/mock-interview/mockInterviewUtils";
import { extractLinesFromPdf, validateResumeContent } from "@/lib/resumeParser";
import { InterviewHistoryCard } from "@/components/mock-interview/InterviewHistoryCard";
import { InterviewSummaryReport } from "@/components/mock-interview/InterviewSummaryReport";

const SELECT_CLS =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";
const EMPTY_RESUME = { fileName: "", text: "", imageBase64: "", mimeType: "" };
const INITIAL_CONFIG = {
  targetRole: "Software Engineer",
  customRole: "",
  suggestedRoles: [],
  isSuggestingRoles: false,
  interviewType: INTERVIEW_TYPES[0],
  difficulty: "Intermediate",
  questionCount: "5",
};
const EMPTY_REPORT_VIEW = {
  qaHistory: [],
  finalReport: null,
  viewingHistorySession: null,
};

const MockInterviewPage = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  // Stage: "setup" | "summary"
  const [stage, setStage] = useState("setup");
  const [resume, setResume] = useState(EMPTY_RESUME);
  const [isParsingFile, setIsParsingFile] = useState(false);

  const [config, setConfig] = useState(INITIAL_CONFIG);
  const updateConfig = (patch) => setConfig((prev) => ({ ...prev, ...patch }));
  const {
    targetRole,
    customRole,
    suggestedRoles,
    isSuggestingRoles,
    interviewType,
    difficulty,
    questionCount,
  } = config;

  const [isStarting, setIsStarting] = useState(false);
  const [usage, setUsage] = useState(null);

  const [reportView, setReportView] = useState(EMPTY_REPORT_VIEW);
  const { qaHistory, finalReport, viewingHistorySession } = reportView;
  const [history, setHistory] = useState(() => getInterviewHistory(user?.id));

  useEffect(() => {
    setHistory(getInterviewHistory(user?.id));
    if (!user?.id) return;
    api.career.mockInterview
      .getUsage()
      .then((res) => res?.data && setUsage(res.data))
      .catch(() => {});
  }, [user?.id]);

  const effectiveRole =
    targetRole === "__custom__"
      ? customRole.trim() || "Software Engineer"
      : targetRole;

  const clearResume = (e) => {
    e?.stopPropagation();
    setResume(EMPTY_RESUME);
    updateConfig({ suggestedRoles: [], targetRole: "Software Engineer" });
  };

  const detectRolesFromResume = async ({
    text = "",
    imageBase64 = "",
    mimeType = "",
    silent = false,
  } = {}) => {
    const cleanText = String(text || "").trim();
    if (!cleanText && !imageBase64) return;
    updateConfig({ isSuggestingRoles: true });
    try {
      const res = await api.career.mockInterview.suggestRoles({
        resumeText: cleanText,
        imageBase64: imageBase64 || undefined,
        mimeType: mimeType || undefined,
      });
      const roles = res?.data?.recommendedRoles || [];
      if (roles.length > 0) {
        updateConfig({ suggestedRoles: roles, targetRole: roles[0] });
        if (!silent)
          toast.success(`Selected "${roles[0]}" based on your resume`);
      }
    } catch (err) {
      if (!silent) toast.error(getGenericErrorMessage(err));
    } finally {
      updateConfig({ isSuggestingRoles: false });
    }
  };

  const handleFileUpload = async (file) => {
    if (!file) return;
    setIsParsingFile(true);
    try {
      const lower = file.name.toLowerCase();
      if (file.type === "application/pdf" || lower.endsWith(".pdf")) {
        const lines = await extractLinesFromPdf(file, { maxAllowedPages: 5 });
        const validation = validateResumeContent(lines);
        if (!validation.valid) {
          toast.error(validation.reason);
          return;
        }
        const text = lines.join("\n").trim();
        setResume({ ...EMPTY_RESUME, fileName: file.name, text });
        toast.success(`Extracted resume text from ${file.name}`);
        detectRolesFromResume({ text });
      } else if (
        file.type.startsWith("image/") ||
        /\.(png|jpe?g|webp)$/i.test(lower)
      ) {
        const imageBase64 = await readFileAsBase64(file);
        const mimeType = file.type || "image/png";
        setResume({
          ...EMPTY_RESUME,
          fileName: file.name,
          imageBase64,
          mimeType,
        });
        toast.success(`Attached resume image: ${file.name}`);
        detectRolesFromResume({ imageBase64, mimeType });
      } else if (file.type.startsWith("text/") || /\.(txt|md)$/i.test(lower)) {
        const text = (await file.text()).trim();
        const lines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        const validation = validateResumeContent(lines);
        if (!validation.valid) {
          toast.error(validation.reason);
          return;
        }
        setResume({ ...EMPTY_RESUME, fileName: file.name, text });
        toast.success(`Loaded resume from ${file.name}`);
        detectRolesFromResume({ text });
      } else {
        toast.error(
          "Unsupported file format. Please upload a PDF, TXT, or image.",
        );
      }
    } catch (err) {
      console.error("Resume parse error:", err);
      toast.error(
        err?.message ||
          "Failed to read resume file. Please try uploading another PDF or image.",
      );
    } finally {
      setIsParsingFile(false);
    }
  };

  const handleStartInterview = async (e) => {
    e.preventDefault();
    if (usage && usage.remainingSessions <= 0) {
      return toast.error(
        `Yearly limit reached (${usage.sessionsLimit} mock interviews per year). Please try again next year.`,
      );
    }
    if (!resume.text.trim() && !resume.imageBase64) {
      return toast.error("Please upload your resume first.");
    }

    setIsStarting(true);
    try {
      const { data: payload } = await api.career.mockInterview.start({
        resumeText: resume.text.trim(),
        imageBase64: resume.imageBase64 || undefined,
        mimeType: resume.mimeType || undefined,
        targetRole: effectiveRole,
        interviewType,
        difficulty,
        questionCount: Number(questionCount) || 5,
        interviewStyle: "live",
      });
      if (!payload?.questions?.length)
        throw new Error("No questions were generated.");

      const firstQ = payload.questions[0];
      const name = payload.candidateSummary?.name;
      const firstName =
        name && name !== "Candidate" ? name.split(" ")[0] : "there";
      const topSkills = (payload.candidateSummary?.skills || [])
        .slice(0, 3)
        .join(", ");
      const openingText = `Hi ${firstName}! I've reviewed your resume${topSkills ? ` (notably ${topSkills})` : ""} and I'll be conducting your ${difficulty} ${interviewType} mock interview for the ${effectiveRole} role.\n\nLet's get started:\n${firstQ.question}`;

      const sessionPayload = {
        candidateSummary: payload.candidateSummary || null,
        effectiveRole,
        interviewType,
        difficulty,
        resumeText: resume.text.trim(),
        totalTargetTopics: Number(questionCount) || 5,
        providerUsed: payload.providerUsed || "",
        chatMessages: [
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
        ],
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
    setReportView({
      viewingHistorySession: session,
      finalReport: session,
      qaHistory: session.qaHistory || [],
    });
    setStage("summary");
  };

  const handleDeleteHistory = (sessionId) => {
    setHistory(deleteInterviewSession(user?.id, sessionId));
    toast.info("Removed interview from history");
  };

  const resetToSetup = () => {
    setStage("setup");
    setReportView(EMPTY_REPORT_VIEW);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;

  const hasResume = Boolean(resume.text.trim() || resume.imageBase64);

  return (
    <div className="min-h-screen pb-16">
      <div className="container mt-8 max-w-5xl mx-auto px-4 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground">
            Resume-Based AI Mock Interview
          </h1>
          <div className="flex items-center gap-2 self-start sm:self-center">
            {usage && (
              <span
                className={`inline-flex items-center rounded-full border border-transparent px-2.5 py-0.5 text-xs font-medium ${
                  usage.remainingSessions > 0
                    ? "bg-secondary text-secondary-foreground"
                    : "bg-destructive text-destructive-foreground"
                }`}
              >
                Yearly Limit: {usage.remainingSessions}/{usage.sessionsLimit}{" "}
                left
              </span>
            )}
            <button
              type="button"
              onClick={() => navigate("/")}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors hover:bg-accent hover:text-foreground h-9 px-3 text-muted-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
            </button>
          </div>
        </div>

        {/* SETUP + HISTORY */}
        {stage === "setup" && (
          <div className="space-y-8">
            <form
              onSubmit={handleStartInterview}
              className="grid gap-6 lg:grid-cols-5"
            >
              {/* Resume Upload */}
              <div className="lg:col-span-3 rounded-xl border bg-card p-5 shadow-card flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-semibold text-base text-foreground">
                    1. Upload Your Resume
                  </h2>
                  {resume.fileName && (
                    <span className="inline-flex items-center rounded-full bg-secondary text-secondary-foreground px-2.5 py-0.5 text-xs font-semibold gap-1">
                      {resume.fileName}
                      <button
                        type="button"
                        onClick={clearResume}
                        aria-label="Remove uploaded resume"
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
                    resume.fileName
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
                  ) : resume.fileName ? (
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-10 w-10 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                        <CheckCircle2 className="h-5 w-5" />
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-foreground">
                        Resume Uploaded
                      </p>
                      <p className="text-xs text-muted-foreground max-w-full truncate px-2">
                        {resume.fileName}
                      </p>
                      <button
                        type="button"
                        onClick={clearResume}
                        className="mt-1 inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-destructive hover:border-destructive/50 transition-colors"
                      >
                        <X className="h-3 w-3" /> Remove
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
                  <h2 className="font-display font-semibold text-base text-foreground">
                    2. Interview Settings
                  </h2>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold leading-none">
                        Target Role
                      </label>
                      {(resume.text.trim().length >= 30 ||
                        resume.imageBase64) && (
                        <button
                          type="button"
                          disabled={isSuggestingRoles}
                          onClick={() => detectRolesFromResume(resume)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline disabled:opacity-60"
                        >
                          {isSuggestingRoles ? (
                            <>
                              <Loader2 className="h-3 w-3 animate-spin" />{" "}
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
                      onChange={(e) =>
                        updateConfig({ targetRole: e.target.value })
                      }
                      className={SELECT_CLS}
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
                        {suggestedRoles.map((role) => (
                          <button
                            key={`chip-${role}`}
                            type="button"
                            onClick={() => updateConfig({ targetRole: role })}
                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium border transition-colors ${
                              targetRole === role
                                ? "bg-primary text-primary-foreground border-primary"
                                : "bg-muted/50 text-muted-foreground border-border hover:border-primary/50 hover:text-foreground"
                            }`}
                          >
                            {role}
                          </button>
                        ))}
                      </div>
                    )}
                    {targetRole === "__custom__" && (
                      <input
                        value={customRole}
                        onChange={(e) =>
                          updateConfig({ customRole: e.target.value })
                        }
                        placeholder="e.g. React Native Developer"
                        className={`${SELECT_CLS} mt-1.5 placeholder:text-muted-foreground`}
                      />
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold leading-none">
                      Interview Focus
                    </label>
                    <select
                      value={interviewType}
                      onChange={(e) =>
                        updateConfig({ interviewType: e.target.value })
                      }
                      className={SELECT_CLS}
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
                        onChange={(e) =>
                          updateConfig({ difficulty: e.target.value })
                        }
                        className={SELECT_CLS}
                      >
                        {DIFFICULTIES.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold leading-none">
                        Questions
                      </label>
                      <select
                        value={questionCount}
                        onChange={(e) =>
                          updateConfig({ questionCount: e.target.value })
                        }
                        className={SELECT_CLS}
                      >
                        {["3", "5", "8"].map((n) => (
                          <option key={n} value={n}>
                            {n} Questions
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isStarting || isParsingFile || !hasResume}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-xs sm:text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 bg-primary hover:bg-primary/90 px-4 py-2 w-full bg-hero-gradient text-white h-10 mt-4"
                >
                  {isStarting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Analyzing
                      Resume & Preparing...
                    </>
                  ) : (
                    "Start AI Mock Interview"
                  )}
                </button>
              </div>
            </form>

            <InterviewHistoryCard
              history={history}
              onViewReport={handleViewHistoryReport}
              onDelete={handleDeleteHistory}
            />
          </div>
        )}

        {/* FINAL SUMMARY REPORT */}
        {stage === "summary" && finalReport && (
          <InterviewSummaryReport
            finalReport={finalReport}
            roleLabel={viewingHistorySession?.targetRole || effectiveRole}
            interviewTypeLabel={
              viewingHistorySession?.interviewType || interviewType
            }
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
