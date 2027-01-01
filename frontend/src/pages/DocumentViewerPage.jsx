import { useState, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Download,
  Loader2,
  Maximize2,
  Minimize2,
  FileText,
} from "lucide-react";
import { api } from "@/lib/api";
import { fetchNoteById, fetchExamPaperById } from "@/lib/noteQueries";
import { InAppDocumentReader } from "@/components/InAppDocumentReader";
import { toast } from "sonner";
import { useAuth } from "@/components/AuthContext";

const DocumentViewerPage = () => {
  const { type, id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const viewerRef = useRef(null);

  const isExamPaper = type === "exam-paper";
  const isValidType = type === "note" || isExamPaper;

  const { data: item, isLoading } = useQuery({
    queryKey: [isExamPaper ? "exam-paper" : "note", id],
    queryFn: () => (isExamPaper ? fetchExamPaperById(id) : fetchNoteById(id)),
    enabled: !!id && isValidType,
  });

  if (!isValidType) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-6 text-center">
        <p className="text-muted-foreground mb-4">Invalid document type.</p>
        <Link to="/browse">
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
          >
            Back to Browse
          </button>
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-950 text-white">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-6 text-center">
        <p className="text-muted-foreground mb-4">
          {isExamPaper ? "Exam paper not found." : "Note not found."}
        </p>
        <Link to={isExamPaper ? "/exam-papers" : "/browse"}>
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
          >
            {isExamPaper ? "Back to Exam Papers" : "Back to Browse"}
          </button>
        </Link>
      </div>
    );
  }

  const handleDownload = async () => {
    if (!user) {
      toast.warning("Please log in to download files.");
      navigate("/login");
      return;
    }
    try {
      toast.info(
        isExamPaper ? "Downloading exam paper..." : "Downloading document...",
      );
      const response = await fetch(item.file_url);
      if (!response.ok) throw new Error("Download failed");
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = item.file_name || `${item.title}.${item.file_type || "pdf"}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
      if (isExamPaper) {
        await api.examPapers.download(item.id).catch(() => {});
      } else {
        await api.notes.download(item.id).catch(() => {});
      }
      toast.success("Downloaded successfully!");
    } catch {
      const a = document.createElement("a");
      a.href = item.file_url;
      a.download = item.file_name || `${item.title}.${item.file_type || "pdf"}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      viewerRef.current?.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div
      ref={viewerRef}
      className="h-dvh w-full bg-neutral-950 text-white flex flex-col overflow-hidden"
    >
      {/* Dedicated Top Reader Bar */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-2 bg-neutral-900 border-b border-neutral-800 shadow-sm">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 text-white hover:bg-neutral-800 hover:text-white rounded-full h-9 w-9 shrink-0"
            onClick={() => navigate(-1)}
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-neutral-100 truncate">
              {item.title}
            </h1>
            <p className="text-[11px] text-neutral-400 truncate">
              {item.subject}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className="hidden sm:inline-flex items-center rounded-full border border-transparent bg-secondary text-secondary-foreground px-2.5 py-0.5 font-semibold transition-colors text-[10px] uppercase"
          >
            {isExamPaper ? "Exam Paper" : "Note"}
          </span>

          <Link to={`/${type}/${id}`}>
            <button
              type="button"
              className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 px-3 text-neutral-200 hover:bg-neutral-800 hover:text-white border border-neutral-700 h-9 gap-1.5"
            >
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Details</span>
            </button>
          </Link>

          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 text-white hover:bg-neutral-800 rounded-md border border-neutral-700 h-9 w-9"
            onClick={handleDownload}
            title="Download"
          >
            <Download className="h-4 w-4" />
          </button>

          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 text-white hover:bg-neutral-800 rounded-md h-9 w-9"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Full-Height Document Area */}
      <InAppDocumentReader
        url={item.file_url}
        title={item.title}
        fileName={item.file_name}
        fileType={item.file_type}
        onDownload={handleDownload}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        fullHeight
      />
    </div>
  );
};

export default DocumentViewerPage;
