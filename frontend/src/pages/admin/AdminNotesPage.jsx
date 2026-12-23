import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api, getGenericErrorMessage } from "@/lib/api";
import { ContentTable } from "@/components/admin/ContentTable";
import { AddNoteDialog } from "@/components/admin/AddNoteDialog";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

const AdminNotesPage = () => {
  const { allNotes, notesLoading } = useOutletContext();
  const [isAddNoteOpen, setIsAddNoteOpen] = useState(false);
  const queryClient = useQueryClient();

  const handleDeleteNote = async (noteId) => {
    try {
      await api.notes.delete(noteId);
      queryClient.invalidateQueries({ queryKey: ["admin-all-notes"] });
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      queryClient.invalidateQueries({ queryKey: ["top-notes"] });
      toast.success("Note deleted.");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Academics — Notes</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAddNoteOpen(true)}
            className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
          >
            <Plus className="h-4 w-4" /> Upload Note
          </button>
        </div>
      </div>
      {notesLoading ? (
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
      ) : (
        <ContentTable
          items={allNotes}
          type="notes"
          onDelete={handleDeleteNote}
        />
      )}

      <AddNoteDialog
        open={isAddNoteOpen}
        onOpenChange={setIsAddNoteOpen}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["admin-all-notes"] });
          queryClient.invalidateQueries({ queryKey: ["notes"] });
          queryClient.invalidateQueries({ queryKey: ["top-notes"] });
        }}
      />
    </div>
  );
};

export default AdminNotesPage;
