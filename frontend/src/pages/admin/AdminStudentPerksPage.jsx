import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { getGenericErrorMessage } from "@/lib/api";
import { studentPerksStore } from "@/lib/studentPerksStore";
import { AddStudentPerkDialog } from "@/components/admin/AddStudentPerkDialog";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

const AdminStudentPerksPage = () => {
  const { perksList, setPerksList, setDeleteConfirm } = useOutletContext();
  const [isAddPerkOpen, setIsAddPerkOpen] = useState(false);
  const queryClient = useQueryClient();

  const handleDeleteStudentPerk = async (perkId) => {
    try {
      await studentPerksStore.deleteStudentPerk(perkId);
      setPerksList((prev) => prev.filter((p) => p.id !== perkId));
      const updated = await studentPerksStore.fetchStudentPerks();
      setPerksList(updated);
      queryClient.invalidateQueries({ queryKey: ["student-perks"] });
      toast.success("Student perk deleted successfully.");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Student Perks</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAddPerkOpen(true)}
            className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
          >
            <Plus className="h-4 w-4" /> Add Student Perk
          </button>
        </div>
      </div>
      <div className="rounded-xl border bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b transition-colors hover:bg-muted/50">
              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                Tool / Offer
              </th>
              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                Category
              </th>
              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                Badge
              </th>
              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                URL
              </th>
              <th className="h-12 px-4 align-middle font-medium text-muted-foreground text-right">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {perksList.length === 0 ? (
              <tr className="border-b transition-colors hover:bg-muted/50">
                <td colSpan={5} className="p-4 align-middle text-center py-8 text-muted-foreground text-sm">
                  No student perks in database yet.
                </td>
              </tr>
            ) : (
              perksList.map((perk) => (
                <tr key={perk.id} className="border-b transition-colors hover:bg-muted/50">
                  <td className="p-4 align-middle">
                    <div className="font-medium text-sm">{perk.name}</div>
                    {perk.provider && (
                      <div className="text-xs text-muted-foreground">
                        {perk.provider}
                      </div>
                    )}
                  </td>
                  <td className="p-4 align-middle">
                    <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium uppercase">
                      {perk.category || "ai"}
                    </span>
                  </td>
                  <td className="p-4 align-middle text-xs text-muted-foreground">
                    {perk.badge || "Free for Students"}
                  </td>
                  <td className="p-4 align-middle">
                    <a
                      href={perk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      <span>Open</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                  <td className="p-4 align-middle text-right">
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteConfirm({
                          title: "Delete Student Perk?",
                          description: `This will remove "${perk.name}" from the Student Email Perks page.`,
                          destructive: true,
                          onConfirm: () => handleDeleteStudentPerk(perk.id),
                        })
                      }
                      className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-8 w-8 text-destructive hover:text-destructive"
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

      <AddStudentPerkDialog
        open={isAddPerkOpen}
        onOpenChange={setIsAddPerkOpen}
        onSuccess={async () => {
          const updated = await studentPerksStore.fetchStudentPerks();
          setPerksList(updated);
          queryClient.invalidateQueries({ queryKey: ["student-perks"] });
        }}
      />
    </div>
  );
};

export default AdminStudentPerksPage;
