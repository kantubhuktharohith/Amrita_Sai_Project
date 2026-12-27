import { api } from "@/lib/api";
import { AdminResourcePage } from "@/components/admin/AdminResourcePage";
import { AddNoteDialog } from "@/components/admin/AddNoteDialog";

const QUERY_KEYS = [["admin-all-notes"], ["notes"], ["top-notes"]];

const AdminNotesPage = () => (
  <AdminResourcePage
    title="Academics — Notes"
    uploadLabel="Upload Note"
    tableType="notes"
    itemsKey="allNotes"
    loadingKey="notesLoading"
    queryKeys={QUERY_KEYS}
    onDelete={(noteId) => api.notes.delete(noteId)}
    deleteSuccessMessage="Note deleted."
    DialogComponent={AddNoteDialog}
  />
);

export default AdminNotesPage;
