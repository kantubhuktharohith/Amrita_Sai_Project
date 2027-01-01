import { useState, useRef } from "react";
import { useParams, useNavigate, useSearchParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Download, Loader2, Calendar, Flag } from "lucide-react";
import { api } from "@/lib/api";
import { fetchExamPaperById } from "@/lib/noteQueries";
import { EXAM_TYPES } from "@/data/academicConstants";
import { InAppDocumentReader } from "@/components/InAppDocumentReader";
import { toast } from "sonner";
import { useAuth } from "@/components/AuthContext";

const ExamPaperDetailPage = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const readerRef = useRef(null);
  const isQuestionBankHint = searchParams.get("type") === "question-bank";

  const { data: paper, isLoading } = useQuery({
    queryKey: [isQuestionBankHint ? "question-bank" : "exam-paper", id],
    queryFn: async ({ signal }) => {
      if (isQuestionBankHint) {
        try {
          const res = await api.questionBanks.get(id, { signal });
          return res?.data ? { ...res.data, _isQuestionBank: true } : null;
        } catch {
          return null;
        }
      }
      const examPaper = await fetchExamPaperById(id, { signal });
      if (examPaper) return examPaper;
      try {
        const res = await api.questionBanks.get(id, { signal });
        return res?.data ? { ...res.data, _isQuestionBank: true } : null;
      } catch {
        return null;
      }
    },
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="h-[calc(100vh-4rem)] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!paper) {
    return (
      <div className="container py-16 text-center">
        <p className="text-muted-foreground mb-4">
          {isQuestionBankHint ? "Question bank not found." : "Exam paper not found."}
        </p>
        <Link to={isQuestionBankHint ? "/resources?tab=question-bank" : "/exam-papers"}>
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
          >
            {isQuestionBankHint ? "Back to Question Banks" : "Back to Exam Papers"}
          </button>
        </Link>
      </div>
    );
  }

  const examLabel = paper._isQuestionBank
    ? "Question Bank"
    : EXAM_TYPES.find((t) => t.value === paper.exam_type)?.label ||
      paper.exam_type ||
      "Question Bank";

  const handleDownload = async () => {
    if (!user) {
      toast.warning("Please log in to download exam papers.");
      navigate("/login");
      return;
    }
    try {
      toast.info("Downloading exam paper...");
      const response = await fetch(paper.file_url);
      if (!response.ok) throw new Error("Network response was not ok");
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download =
        paper.file_name || `${paper.title}.${paper.file_type || "pdf"}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
      await (paper._isQuestionBank
        ? api.questionBanks.download(paper.id)
        : api.examPapers.download(paper.id)
      ).catch(() => {});
      toast.success("Downloaded successfully!");
    } catch (err) {
      console.error("Download error:", err);
      const a = document.createElement("a");
      a.href = paper.file_url;
      a.download =
        paper.file_name || `${paper.title}.${paper.file_type || "pdf"}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      readerRef.current?.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Back Bar */}
      <div className="border-b border-border bg-card/50 px-4 py-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring hover:bg-accent hover:text-accent-foreground h-9 px-3 text-muted-foreground -ml-2"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>
      </div>

      {/* Book PDF Reader Section */}
      <div
        ref={readerRef}
        className="h-[calc(100vh-3.5rem)] md:h-[88vh] w-full flex flex-col overflow-hidden"
      >
        <InAppDocumentReader
          url={paper.file_url}
          title={paper.title}
          fileName={paper.file_name}
          fileType={paper.file_type}
          onDownload={handleDownload}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          fullHeight
        />
      </div>

      {/* Exam Paper Details below book reader */}
      <div className="container max-w-4xl py-6 px-4 space-y-6">
        <div className="rounded-xl border bg-card p-5 shadow-card">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h2 className="text-xl font-semibold">{paper.title}</h2>
              <p className="text-sm text-muted-foreground">{paper.subject}</p>
            </div>
            <span className="inline-flex items-center rounded-full border border-transparent bg-secondary text-secondary-foreground px-2.5 py-0.5 font-semibold transition-colors text-xs">
              {examLabel}
            </span>
          </div>

          {paper.description && (
            <p className="text-sm text-foreground/80 leading-relaxed mb-4">
              {paper.description}
            </p>
          )}

          <div className="flex flex-wrap gap-2 mb-4">
            <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors text-foreground">{paper.department}</span>
            <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors text-foreground">Semester {paper.semester}</span>
            {paper.year && <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors text-foreground">Year {paper.year}</span>}
            {paper.exam_year && (
              <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors text-foreground">{paper.exam_year}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />{" "}
                {new Date(paper.created_at).toLocaleDateString()}
              </span>
              <span className="flex items-center gap-1.5">
                <Download className="h-3.5 w-3.5" /> {paper.downloads} downloads
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-9 px-3 bg-hero-gradient text-primary-foreground hover:opacity-90 gap-1.5"
                onClick={handleDownload}
              >
                <Download className="h-4 w-4" /> Download
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 px-3"
                onClick={() => toast.info("Report submitted.")}
              >
                <Flag className="h-3.5 w-3.5 mr-1" /> Report
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExamPaperDetailPage;
