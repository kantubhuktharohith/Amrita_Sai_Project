import { useState } from "react";
import { Navigate, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import NoteCard from "@/components/NoteCard";
import ExamPaperCard from "@/components/ExamPaperCard";
import { useAuth } from "@/contexts/AuthContext";
import { fetchNotesWithProfiles, fetchExamPapersWithProfiles, } from "@/lib/noteQueries";
import { api } from "@/lib/api";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
const MyUploadsPage = () => {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState("notes");
    const [deleteTarget, setDeleteTarget] = useState(null);
    const { data: notes = [], isLoading: notesLoading } = useQuery({
        queryKey: ["my-notes", user?.id],
        queryFn: () => fetchNotesWithProfiles({ userId: user?.id }),
        enabled: !!user,
    });
    const { data: examPapers = [], isLoading: papersLoading } = useQuery({
        queryKey: ["my-exam-papers", user?.id],
        queryFn: () => fetchExamPapersWithProfiles({ userId: user?.id }),
        enabled: !!user,
    });
    if (!user)
        return <Navigate to="/login" replace/>;
    const handleDeleteNote = async (noteId) => {
        try {
            await api.notes.delete(noteId);
            queryClient.invalidateQueries({ queryKey: ["my-notes"] });
            queryClient.invalidateQueries({ queryKey: ["notes"] });
            queryClient.invalidateQueries({ queryKey: ["top-notes"] });
            toast.success("Note deleted successfully.");
        }
        catch (err) {
            const error = err;
            toast.error(error.message || "Failed to delete.");
        }
    };
    const handleDeletePaper = async (paperId) => {
        try {
            await api.examPapers.delete(paperId);
            queryClient.invalidateQueries({ queryKey: ["my-exam-papers"] });
            queryClient.invalidateQueries({ queryKey: ["exam-papers"] });
            toast.success("Exam paper deleted successfully.");
        }
        catch (err) {
            const error = err;
            toast.error(error.message || "Failed to delete.");
        }
    };
    return (<div className="container py-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold mb-1">My Uploads</h1>
          <p className="text-sm text-muted-foreground">
            Manage and edit your uploaded notes and exam papers
          </p>
        </div>
      </div>

      <div>
        <div className="inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground mb-6">
          <button
            type="button"
            onClick={() => setActiveTab("notes")}
            className={`inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all ${
              activeTab === "notes"
                ? "bg-background text-foreground shadow-sm"
                : "hover:text-foreground"
            }`}
          >
            Notes ({notes.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("exam-papers")}
            className={`inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all ${
              activeTab === "exam-papers"
                ? "bg-background text-foreground shadow-sm"
                : "hover:text-foreground"
            }`}
          >
            Exam Papers ({examPapers.length})
          </button>
        </div>

        {activeTab === "notes" && (
          <div>
            {notesLoading ? (<div className="py-16 flex justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary"/>
              </div>) : notes.length === 0 ? (<div className="py-16 text-center">
                <p className="text-muted-foreground mb-4">
                  No notes uploaded yet.
                </p>
                <Link
                  to="/upload"
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
                >
                  Upload notes
                </Link>
              </div>) : (<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {notes.map((note) => (<div key={note.id} className="relative group">
                    <NoteCard note={note}/>
                    {note.status === "pending" && (<span className="inline-flex items-center rounded-full border border-transparent px-2.5 py-0.5 font-semibold transition-colors absolute top-2 right-2 bg-warning text-warning-foreground text-[10px]">
                        Pending
                      </span>)}

                    <div className="absolute bottom-2 right-2 flex items-center gap-1.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity z-10">
                      <button
                        type="button"
                        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-destructive text-destructive-foreground hover:bg-destructive/90 h-8 w-8 shadow-sm"
                        title="Delete note"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget({ type: "note", item: note });
                        }}
                      >
                        <Trash2 className="h-4 w-4"/>
                      </button>
                    </div>
                  </div>))}
              </div>)}
          </div>
        )}

        {activeTab === "exam-papers" && (
          <div>
            {papersLoading ? (<div className="py-16 flex justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary"/>
              </div>) : examPapers.length === 0 ? (<div className="py-16 text-center">
                <p className="text-muted-foreground mb-4">
                  No exam papers uploaded yet.
                </p>
                <Link
                  to="/upload-exam-paper"
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
                >
                  Upload exam paper
                </Link>
              </div>) : (<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {examPapers.map((paper) => (<div key={paper.id} className="relative group">
                    <ExamPaperCard paper={paper}/>
                    {paper.status === "pending" && (<span className="inline-flex items-center rounded-full border border-transparent px-2.5 py-0.5 font-semibold transition-colors absolute top-2 right-2 bg-warning text-warning-foreground text-[10px]">
                        Pending
                      </span>)}

                    <div className="absolute bottom-2 right-2 flex items-center gap-1.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity z-10">
                      <button
                        type="button"
                        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-destructive text-destructive-foreground hover:bg-destructive/90 h-8 w-8 shadow-sm"
                        title="Delete exam paper"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget({ type: "paper", item: paper });
                        }}
                      >
                        <Trash2 className="h-4 w-4"/>
                      </button>
                    </div>
                  </div>))}
              </div>)}
          </div>
        )}
      </div>

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border bg-card p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col space-y-2 text-center sm:text-left">
              <h2 className="text-lg font-semibold">
                {deleteTarget.type === "note"
                  ? "Delete this note?"
                  : "Delete this exam paper?"}
              </h2>
              <p className="text-sm text-muted-foreground">
                This will permanently delete "{deleteTarget.item.title}". This
                cannot be undone.
              </p>
            </div>
            <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2">
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2 mt-2 sm:mt-0"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
                onClick={() => {
                  const target = deleteTarget;
                  setDeleteTarget(null);
                  if (target.type === "note") {
                    handleDeleteNote(target.item.id, target.item.file_url);
                  } else {
                    handleDeletePaper(target.item.id, target.item.file_url);
                  }
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>);
};
export default MyUploadsPage;
