import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api, getGenericErrorMessage } from "@/lib/api";
import { ContentTable } from "@/components/admin/ContentTable";
import { AddQuestionBankDialog } from "@/components/admin/AddQuestionBankDialog";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

const AdminQuestionBankPage = () => {
  const { questionBanksList, questionBanksLoading } = useOutletContext();
  const [isAddQuestionBankOpen, setIsAddQuestionBankOpen] = useState(false);
  const queryClient = useQueryClient();

  const handleDeleteQuestionBank = async (id) => {
    try {
      await api.questionBanks.delete(id);
      queryClient.invalidateQueries({ queryKey: ["question-banks"] });
      toast.success("Question bank deleted.");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            Question Bank
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAddQuestionBankOpen(true)}
            className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
          >
            <Plus className="h-4 w-4" /> Upload Question Bank
          </button>
        </div>
      </div>
      {questionBanksLoading ? (
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
      ) : (
        <ContentTable
          items={questionBanksList}
          type="papers"
          onDelete={handleDeleteQuestionBank}
        />
      )}

      <AddQuestionBankDialog
        open={isAddQuestionBankOpen}
        onOpenChange={setIsAddQuestionBankOpen}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["question-banks"] });
        }}
      />
    </div>
  );
};

export default AdminQuestionBankPage;
