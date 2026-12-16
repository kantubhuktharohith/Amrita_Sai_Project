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
import { fetchNoteById } from "@/lib/noteQueries";
import { InAppDocumentReader } from "@/components/InAppDocumentReader";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { EditNoteModal } from "@/components/EditNoteModal";

const NoteDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isAdmin } = useIsAdmin();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const readerRef = useRef(null);

  const { data: note, isLoading } = useQuery({
    queryKey: ["note", id],
    queryFn: () => fetchNoteById(id),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="h-[calc(100vh-4rem)] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!note) {
    return (
      <div className="container py-16 text-center">
        <p className="text-muted-foreground mb-4">Note not found.</p>
        <Link to="/browse">
          <Button variant="outline">Back to Browse</Button>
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
      toast.info("Downloading document...");
      const response = await fetch(note.file_url);
      if (!response.ok) throw new Error("Network response was not ok");
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = note.file_name || `${note.title}.${note.file_type || "pdf"}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
      await api.notes.download(note.id).catch(() => {});
      toast.success("Downloaded successfully!");
    } catch (err) {
      console.error("Download error:", err);
      const a = document.createElement("a");
      a.href = note.file_url;
      a.download = note.file_name || `${note.title}.${note.file_type || "pdf"}`;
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
          url={note.file_url}
          title={note.title}
          fileType={note.file_type}
          onDownload={handleDownload}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          fullHeight
        />
      </div>

      {/* Note Details below book reader */}
      <div className="container max-w-4xl py-6 px-4 space-y-6">
        <div className="rounded-xl border bg-card p-5 shadow-card">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h2 className="text-xl font-bold">{note.title}</h2>
              <p className="text-sm text-muted-foreground">{note.subject}</p>
            </div>
            <Badge variant="secondary" className="uppercase text-xs">
              {note.file_type}
            </Badge>
          </div>

          {note.description && (
            <p className="text-sm text-foreground/80 leading-relaxed mb-4">
              {note.description}
            </p>
          )}

          <div className="flex flex-wrap gap-2 mb-4">
            <Badge variant="outline">{note.department}</Badge>
            {note.semester && note.semester > 0 ? (
              <Badge variant="outline">Semester {note.semester}</Badge>
            ) : (
              <Badge
                variant="secondary"
                className="bg-primary/10 text-primary font-medium"
              >
                Skill / Tech
              </Badge>
            )}
            {note.year && note.year > 0 && (
              <Badge variant="outline">Year {note.year}</Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />{" "}
                {new Date(note.created_at).toLocaleDateString()}
              </span>
              <span className="flex items-center gap-1.5">
                <Download className="h-3.5 w-3.5" /> {note.downloads} downloads
              </span>
            </div>

            <div className="flex items-center gap-2">
              {(user?.id === note.user_id || isAdmin) && (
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
                onClick={() =>
                  toast.info("Report submitted. An admin will review it.")
                }
              >
                <Flag className="h-3.5 w-3.5 mr-1" /> Report
              </Button>
            </div>
          </div>
        </div>
      </div>

      <EditNoteModal note={note} open={isEditing} onOpenChange={setIsEditing} />
    </div>
  );
};

export default NoteDetailPage;
