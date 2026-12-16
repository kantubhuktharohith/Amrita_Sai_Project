import { useState, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Download,
  Loader2,
  Pencil,
  Calendar,
  Flag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { fetchExamPaperById } from "@/lib/noteQueries";
import { EXAM_TYPES } from "@/data/academicConstants";
import { InAppDocumentReader } from "@/components/InAppDocumentReader";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { EditExamPaperModal } from "@/components/EditExamPaperModal";

const ExamPaperDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isAdmin } = useIsAdmin();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const readerRef = useRef(null);

  const { data: paper, isLoading } = useQuery({
    queryKey: ["exam-paper", id],
    queryFn: () => fetchExamPaperById(id),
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
        <p className="text-muted-foreground mb-4">Exam paper not found.</p>
        <Link to="/exam-papers">
          <Button variant="outline">Back to Exam Papers</Button>
        </Link>
      </div>
    );
  }

  const examLabel =
    EXAM_TYPES.find((t) => t.value === paper.exam_type)?.label ||
    paper.exam_type;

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
      a.download = paper.file_name || `${paper.title}.${paper.file_type || "pdf"}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
      await api.examPapers.download(paper.id).catch(() => {});
      toast.success("Downloaded successfully!");
    } catch (err) {
      console.error("Download error:", err);
      const a = document.createElement("a");
      a.href = paper.file_url;
      a.download = paper.file_name || `${paper.title}.${paper.file_type || "pdf"}`;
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
      {/* Book PDF Reader Section */}
      <div
        ref={readerRef}
        className="h-[calc(100vh-3.5rem)] md:h-[88vh] w-full flex flex-col overflow-hidden"
      >
        <InAppDocumentReader
          url={paper.file_url}
          title={paper.title}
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
              <h2 className="text-xl font-bold">{paper.title}</h2>
              <p className="text-sm text-muted-foreground">{paper.subject}</p>
            </div>
            <Badge variant="secondary" className="text-xs">
              {examLabel}
            </Badge>
          </div>

          {paper.description && (
            <p className="text-sm text-foreground/80 leading-relaxed mb-4">
              {paper.description}
            </p>
          )}

          <div className="flex flex-wrap gap-2 mb-4">
            <Badge variant="outline">{paper.department}</Badge>
            <Badge variant="outline">Semester {paper.semester}</Badge>
            {paper.year && <Badge variant="outline">Year {paper.year}</Badge>}
            {paper.exam_year && (
              <Badge variant="outline">{paper.exam_year}</Badge>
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
              {(user?.id === paper.user_id || isAdmin) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditing(true)}
                  className="gap-1.5"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
              )}
              <Button
                size="sm"
                className="bg-hero-gradient text-primary-foreground hover:opacity-90 gap-1.5"
                onClick={handleDownload}
              >
                <Download className="h-4 w-4" /> Download
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => toast.info("Report submitted.")}
              >
                <Flag className="h-3.5 w-3.5 mr-1" /> Report
              </Button>
            </div>
          </div>
        </div>
      </div>

      <EditExamPaperModal
        paper={paper}
        open={isEditing}
        onOpenChange={setIsEditing}
      />
    </div>
  );
};

export default ExamPaperDetailPage;
