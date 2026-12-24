import { useState, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api, getGenericErrorMessage } from "@/lib/api";
import { AddVivaDumpDialog } from "@/components/admin/AddVivaDumpDialog";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

function labKeyOf(branch, subject) {
  return `${String(branch || "General / All Branches").trim().toLowerCase()}::${String(subject || "General Lab Viva").trim().toLowerCase()}`;
}

const AdminMockVivaPage = () => {
  const {
    vivaQuestionsList,
    vivaMaxCapacity,
    vivaSessionSize = 5,
    setDeleteConfirm,
  } = useOutletContext();
  const [isAddVivaOpen, setIsAddVivaOpen] = useState(false);
  const [selectedLabKey, setSelectedLabKey] = useState("all");
  const queryClient = useQueryClient();

  const labSummaries = useMemo(() => {
    const map = new Map();
    for (const q of vivaQuestionsList) {
      const key = labKeyOf(q.branch, q.subject);
      if (!map.has(key)) {
        map.set(key, {
          key,
          branch: q.branch,
          subject: q.subject,
          count: 0,
        });
      }
      map.get(key).count += 1;
    }
    return [...map.values()].sort(
      (a, b) =>
        a.branch.localeCompare(b.branch) || a.subject.localeCompare(b.subject),
    );
  }, [vivaQuestionsList]);

  const filteredQuestions = useMemo(() => {
    if (selectedLabKey === "all") return vivaQuestionsList;
    return vivaQuestionsList.filter(
      (q) => labKeyOf(q.branch, q.subject) === selectedLabKey,
    );
  }, [vivaQuestionsList, selectedLabKey]);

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
            AI Tools — Mock Viva ({vivaQuestionsList.length} total •{" "}
            {vivaMaxCapacity} per lab)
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

      {labSummaries.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedLabKey("all")}
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              selectedLabKey === "all"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground hover:bg-accent"
            }`}
          >
            All Labs ({vivaQuestionsList.length})
          </button>
          {labSummaries.map((lab) => (
            <button
              key={lab.key}
              type="button"
              onClick={() => setSelectedLabKey(lab.key)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                selectedLabKey === lab.key
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-foreground hover:bg-accent"
              }`}
            >
              <span className="max-w-[200px] truncate">
                {lab.branch} • {lab.subject}
              </span>
              <span className="opacity-75">
                {lab.count}/{vivaMaxCapacity}
              </span>
            </button>
          ))}
        </div>
      )}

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
              <th className="h-11 px-4 align-middle font-medium text-muted-foreground text-right">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredQuestions.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-muted-foreground text-sm">
                  No admin viva questions dumped yet. Click{" "}
                  <strong>Dump / Add Questions</strong> to upload up to{" "}
                  {vivaMaxCapacity} questions per department &amp; lab.
                </td>
              </tr>
            ) : (
              filteredQuestions.map((item, idx) => (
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
        existingQuestions={vivaQuestionsList}
        maxCapacity={vivaMaxCapacity}
        defaultSessionSize={vivaSessionSize}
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
