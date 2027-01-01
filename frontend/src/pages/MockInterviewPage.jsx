import { useState, useRef, useEffect } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { api, getGenericErrorMessage } from "@/lib/api";
import { useAuth } from "@/components/AuthContext";
import {
  getInterviewHistory,
  deleteInterviewSession,
} from "@/lib/mockInterviewHistory";
import { saveActiveInterviewSession } from "@/lib/mockInterviewSessionStore";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  INTERVIEW_TYPES,
  readFileAsBase64,
} from "@/lib/mockInterviewUtils";
import { extractLinesFromPdf, validateResumeContent } from "@/lib/resumeParser";
import { ResumeUploadCard } from "@/components/mock-interview/ResumeUploadCard";
import { InterviewSettingsCard } from "@/components/mock-interview/InterviewSettingsCard";
import { InterviewHistoryCard } from "@/components/mock-interview/InterviewHistoryCard";
import { InterviewSummaryReport } from "@/components/mock-interview/InterviewSummaryReport";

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

  const [stage, setStage] = useState("setup");
  const [resume, setResume] = useState(EMPTY_RESUME);
  const [isParsingFile, setIsParsingFile] = useState(false);

  const [config, setConfig] = useState(INITIAL_CONFIG);
  const updateConfig = (patch) => setConfig((prev) => ({ ...prev, ...patch }));
  const { targetRole, customRole, interviewType, difficulty, questionCount } =
    config;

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

        {stage === "setup" && (
          <div className="space-y-8">
            <form
              onSubmit={handleStartInterview}
              className="grid gap-6 lg:grid-cols-5"
            >
              <ResumeUploadCard
                resume={resume}
                fileInputRef={fileInputRef}
                isParsingFile={isParsingFile}
                onFileUpload={handleFileUpload}
                onClearResume={clearResume}
              />

              <InterviewSettingsCard
                resume={resume}
                config={config}
                updateConfig={updateConfig}
                onDetectRoles={() => detectRolesFromResume(resume)}
                isStarting={isStarting}
                isParsingFile={isParsingFile}
                hasResume={hasResume}
              />
            </form>

            <InterviewHistoryCard
              history={history}
              onViewReport={handleViewHistoryReport}
              onDelete={handleDeleteHistory}
            />
          </div>
        )}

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
