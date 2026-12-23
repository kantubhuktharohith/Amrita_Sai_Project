import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api, getGenericErrorMessage } from "@/lib/api";
import { ContentTable } from "@/components/admin/ContentTable";
import { AddExamPaperDialog } from "@/components/admin/AddExamPaperDialog";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

const AdminExamPapersPage = () => {
  const { examPapersList, papersLoading } = useOutletContext();
  const [isAddPaperOpen, setIsAddPaperOpen] = useState(false);
  const queryClient = useQueryClient();

  const handleDeletePaper = async (paperId) => {
    try {
      await api.examPapers.delete(paperId);
      queryClient.invalidateQueries({ queryKey: ["admin-all-papers"] });
      queryClient.invalidateQueries({ queryKey: ["exam-papers"] });
      toast.success("Exam paper deleted.");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">
            Resources — Exam Papers
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAddPaperOpen(true)}
            className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
          >
            <Plus className="h-4 w-4" /> Upload Exam Paper
          </button>
        </div>
      </div>
      {papersLoading ? (
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
      ) : (
        <ContentTable
          items={examPapersList}
          type="papers"
          onDelete={handleDeletePaper}
        />
      )}

      <AddExamPaperDialog
        open={isAddPaperOpen}
        onOpenChange={setIsAddPaperOpen}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["admin-all-papers"] });
          queryClient.invalidateQueries({ queryKey: ["exam-papers"] });
        }}
      />
    </div>
  );
};

export default AdminExamPapersPage;
