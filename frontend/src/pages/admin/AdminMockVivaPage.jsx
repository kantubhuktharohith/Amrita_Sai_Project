import { useState, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api, getGenericErrorMessage } from "@/lib/api";
import { AddVivaDumpDialog } from "@/components/admin/AddVivaDumpDialog";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

function normalizeAcad(value) {
  const s = String(value ?? "").trim();
  if (!s || /^all/i.test(s)) return "All";
  const m = s.match(/\d+/);
  return m ? m[0] : s;
}

function labKeyOf(branch, subject, year = "All", semester = "All") {
  const b = String(branch || "General / All Branches").trim().toLowerCase();
  const s = String(subject || "General Lab Viva").trim().toLowerCase();
  const y = normalizeAcad(year);
  const sem = normalizeAcad(semester);
  if (y === "All" && sem === "All") return `${b}::${s}`;
  return `${b}::${s}::y${y.toLowerCase()}::s${sem.toLowerCase()}`;
}

function formatYearSem(year, semester) {
  const y = normalizeAcad(year);
  const s = normalizeAcad(semester);
  if (y === "All" && s === "All") return "All";
  const parts = [];
  if (y !== "All") parts.push(`Y${y}`);
  if (s !== "All") parts.push(`S${s}`);
  return parts.join(" • ");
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
      const year = normalizeAcad(q.year);
      const semester = normalizeAcad(q.semester);
      const key = labKeyOf(q.branch, q.subject, year, semester);
      if (!map.has(key)) {
        map.set(key, {
          key,
          branch: q.branch,
          subject: q.subject,
          year,
          semester,
          count: 0,
        });
      }
      map.get(key).count += 1;
    }
    return [...map.values()].sort(
      (a, b) =>
        a.branch.localeCompare(b.branch) ||
        a.year.localeCompare(b.year) ||
        a.semester.localeCompare(b.semester) ||
        a.subject.localeCompare(b.subject),
    );
  }, [vivaQuestionsList]);

  const filteredQuestions = useMemo(() => {
    if (selectedLabKey === "all") return vivaQuestionsList;
    return vivaQuestionsList.filter(
      (q) => labKeyOf(q.branch, q.subject, q.year, q.semester) === selectedLabKey,
    );
  }, [vivaQuestionsList, selectedLabKey]);

  const selectedLab = useMemo(
    () => labSummaries.find((l) => l.key === selectedLabKey) || null,
    [labSummaries, selectedLabKey],
  );

  const handleDeleteVivaQuestion = async (id) => {
    try {
      await api.viva.delete(id);
      queryClient.invalidateQueries({ queryKey: ["viva-questions-bank"] });
      toast.success("Viva question deleted.");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    }
  };

  const handleDeleteAllVivaQuestions = async () => {
    try {
      const res = selectedLab
        ? await api.viva.deleteAll({
            branch: selectedLab.branch,
            subject: selectedLab.subject,
            year: selectedLab.year,
            semester: selectedLab.semester,
          })
        : await api.viva.deleteAll();
      if (selectedLab) setSelectedLabKey("all");
      queryClient.invalidateQueries({ queryKey: ["viva-questions-bank"] });
      toast.success(res?.message || "Viva questions deleted.");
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
          {filteredQuestions.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setDeleteConfirm({
                  title: selectedLab
                    ? "Delete All Questions in This Lab?"
                    : "Delete All Viva Questions?",
                  description: selectedLab
                    ? `This will permanently remove all ${selectedLab.count} question${selectedLab.count === 1 ? "" : "s"} for "${selectedLab.branch} • ${selectedLab.subject}".`
                    : `This will permanently remove all ${vivaQuestionsList.length} question${vivaQuestionsList.length === 1 ? "" : "s"} from the Mock Viva bank across all labs.`,
                  destructive: true,
                  onConfirm: handleDeleteAllVivaQuestions,
                })
              }
              className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground h-9 rounded-md px-3 gap-1.5"
            >
              <Trash2 className="h-4 w-4" />
              {selectedLab
                ? `Delete Lab (${selectedLab.count})`
                : `Delete All (${vivaQuestionsList.length})`}
            </button>
          )}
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
              <span className="max-w-[260px] truncate">
                {lab.branch} • {lab.subject}
                {formatYearSem(lab.year, lab.semester) !== "All"
                  ? ` (${formatYearSem(lab.year, lab.semester)})`
                  : ""}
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
              <th className="h-11 px-4 text-left align-middle font-medium text-muted-foreground">
                Year / Sem
              </th>
              <th className="h-11 px-4 align-middle font-medium text-muted-foreground text-right">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredQuestions.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-muted-foreground text-sm">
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
                  <td className="p-4 align-middle text-xs text-muted-foreground whitespace-nowrap">
                    {formatYearSem(item.year, item.semester)}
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
