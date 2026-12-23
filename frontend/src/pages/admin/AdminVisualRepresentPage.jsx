import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api, getGenericErrorMessage } from "@/lib/api";
import { AddVisualRepresentDialog } from "@/components/admin/AddVisualRepresentDialog";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

const AdminVisualRepresentPage = () => {
  const { visualRepresentList, setDeleteConfirm } = useOutletContext();
  const [isAddVisualOpen, setIsAddVisualOpen] = useState(false);
  const queryClient = useQueryClient();

  const handleDeleteVisualItem = async (itemId) => {
    try {
      await api.visualRepresent.delete(itemId);
      queryClient.invalidateQueries({ queryKey: ["visual-represent-items"] });
      toast.success("Visual representation deleted.");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            Visual Represent
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAddVisualOpen(true)}
            className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
          >
            <Plus className="h-4 w-4" /> Add Visual
          </button>
        </div>
      </div>
      <div className="rounded-xl border bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b transition-colors hover:bg-muted/50">
              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                Title
              </th>
              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                Resource URL
              </th>
              <th className="h-12 px-4 align-middle font-medium text-muted-foreground text-right">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {visualRepresentList.length === 0 ? (
              <tr className="border-b transition-colors hover:bg-muted/50">
                <td colSpan={3} className="p-4 align-middle text-center py-8 text-muted-foreground text-sm">
                  No visual representations added yet.
                </td>
              </tr>
            ) : (
              visualRepresentList.map((item) => (
                <tr key={item.id} className="border-b transition-colors hover:bg-muted/50">
                  <td className="p-4 align-middle">
                    <div className="font-medium text-sm">
                      {item.title}
                    </div>
                  </td>
                  <td className="p-4 align-middle">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline max-w-xs truncate"
                    >
                      <span className="truncate">{item.url}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </td>
                  <td className="p-4 align-middle text-right">
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteConfirm({
                          title: "Delete Visual Representation?",
                          description: `This will remove "${item.title}" from the Visual Represent page.`,
                          destructive: true,
                          onConfirm: () => handleDeleteVisualItem(item.id),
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

      <AddVisualRepresentDialog
        open={isAddVisualOpen}
        onOpenChange={setIsAddVisualOpen}
        onSuccess={() => {
          queryClient.invalidateQueries({
            queryKey: ["visual-represent-items"],
          });
        }}
      />
    </div>
  );
};

export default AdminVisualRepresentPage;
