import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api, getGenericErrorMessage } from "@/lib/api";
import { AddVivaDumpDialog } from "@/components/admin/AddVivaDumpDialog";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

const AdminMockVivaPage = () => {
  const { vivaQuestionsList, vivaMaxCapacity, setDeleteConfirm } =
    useOutletContext();
  const [isAddVivaOpen, setIsAddVivaOpen] = useState(false);
  const queryClient = useQueryClient();

  const handleDeleteVivaQuestion = async (id) => {
    try {
      await api.viva.delete(id);
      queryClient.invalidateQueries({ queryKey: ["viva-questions-bank"] });
      toast.success("Viva question deleted.");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            AI Tools — Mock Viva ({vivaQuestionsList.length}/{vivaMaxCapacity})
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAddVivaOpen(true)}
            className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
          >
            <Plus className="h-4 w-4" /> Dump / Add Questions
          </button>
        </div>
      </div>
      <div className="rounded-xl border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b transition-colors hover:bg-muted/50">
              <th className="h-11 px-4 text-left align-middle font-medium text-muted-foreground">
                #
              </th>
              <th className="h-11 px-4 text-left align-middle font-medium text-muted-foreground">
                Question
              </th>
              <th className="h-11 px-4 text-left align-middle font-medium text-muted-foreground">
                Subject
              </th>
              <th className="h-11 px-4 text-left align-middle font-medium text-muted-foreground">
                Branch
              </th>
              <th className="h-11 px-4 text-left align-middle font-medium text-muted-foreground">
                Difficulty
              </th>
              <th className="h-11 px-4 align-middle font-medium text-muted-foreground text-right">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {vivaQuestionsList.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-muted-foreground text-sm">
                  No admin viva questions dumped yet. Click{" "}
                  <strong>Dump / Add Questions</strong> to upload up to{" "}
                  {vivaMaxCapacity} questions.
                </td>
              </tr>
            ) : (
              vivaQuestionsList.map((item, idx) => (
                <tr key={item.id} className="border-b transition-colors hover:bg-muted/50">
                  <td className="p-4 align-middle font-mono text-xs text-muted-foreground">
                    {idx + 1}
                  </td>
                  <td className="p-4 align-middle max-w-md">
                    <div className="font-medium text-xs sm:text-sm line-clamp-2">
                      {item.question}
                    </div>
                  </td>
                  <td className="p-4 align-middle text-xs whitespace-nowrap">
                    {item.subject}
                  </td>
                  <td className="p-4 align-middle text-xs text-muted-foreground whitespace-nowrap">
                    {item.branch}
                  </td>
                  <td className="p-4 align-middle">
                    <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold">
                      {item.difficulty}
                    </span>
                  </td>
                  <td className="p-4 align-middle text-right">
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteConfirm({
                          title: "Delete Viva Question?",
                          description: `This will remove "${item.question.slice(0, 80)}" from the Mock Viva bank.`,
                          destructive: true,
                          onConfirm: () => handleDeleteVivaQuestion(item.id),
                        })
                      }
                      className="inline-flex items-center justify-center rounded-md text-sm font-medium hover:bg-accent h-8 w-8 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <AddVivaDumpDialog
        open={isAddVivaOpen}
        onOpenChange={setIsAddVivaOpen}
        currentCount={vivaQuestionsList.length}
        maxCapacity={vivaMaxCapacity}
        onSuccess={() => {
          queryClient.invalidateQueries({
            queryKey: ["viva-questions-bank"],
          });
        }}
      />
    </div>
  );
};

export default AdminMockVivaPage;
