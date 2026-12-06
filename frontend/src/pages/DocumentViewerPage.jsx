import { useState, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Download, Loader2, Maximize2, Minimize2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { fetchNoteById, fetchExamPaperById } from "@/lib/noteQueries";
import PdfViewer from "@/components/PdfViewer";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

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
          <Button variant="outline">Back to Browse</Button>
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
          <Button variant="outline">
            {isExamPaper ? "Back to Exam Papers" : "Back to Browse"}
          </Button>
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
      toast.info(isExamPaper ? "Downloading exam paper..." : "Downloading document...");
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

  const fileUrlLower = (item.file_url || "").toLowerCase();
  const isImage =
    item.file_type === "image" ||
    ["png", "jpg", "jpeg", "webp", "gif"].some((ext) =>
      fileUrlLower.includes(`.${ext}`)
    );
  const isOfficeDoc = ["doc", "docx", "ppt", "pptx", "xls", "xlsx"].some((ext) =>
    fileUrlLower.includes(`.${ext}`)
  );

  return (
    <div
      ref={viewerRef}
      className="h-screen w-full bg-neutral-950 text-white flex flex-col overflow-hidden"
    >
      {/* Dedicated Top Reader Bar */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-2 bg-neutral-900 border-b border-neutral-800 shadow-sm">
        <div className="flex items-center gap-2 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:bg-neutral-800 hover:text-white rounded-full h-9 w-9 shrink-0"
            onClick={() => navigate(-1)}
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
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
          <Badge variant="secondary" className="hidden sm:inline-flex text-[10px] uppercase">
            {isExamPaper ? "Exam Paper" : "Note"}
          </Badge>

          <Link to={`/${type}/${id}`}>
            <Button
              variant="ghost"
              size="sm"
              className="text-neutral-200 hover:bg-neutral-800 hover:text-white border border-neutral-700 h-9 gap-1.5"
            >
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Details</span>
            </Button>
          </Link>

          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:bg-neutral-800 rounded-md border border-neutral-700 h-9 w-9"
            onClick={handleDownload}
            title="Download"
          >
            <Download className="h-4 w-4" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:bg-neutral-800 rounded-md h-9 w-9"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Full-Height Document Area */}
      <div className="flex-1 min-h-0 w-full bg-neutral-900 flex justify-center overflow-auto">
        {isImage ? (
          <div className="w-full h-full flex items-center justify-center p-4 overflow-auto">
            <img
              src={item.file_url}
              alt={item.title}
              className="max-w-full max-h-full object-contain rounded-md shadow-lg"
            />
          </div>
        ) : isOfficeDoc ? (
          <iframe
            src={`https://docs.google.com/gview?url=${encodeURIComponent(item.file_url)}&embedded=true`}
            title={item.title}
            className="w-full h-full border-0 bg-neutral-900"
          />
        ) : (
          <PdfViewer
            url={item.file_url}
            title={item.title}
            className="w-full h-full"
          />
        )}
      </div>
    </div>
  );
};

export default DocumentViewerPage;
