import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { getGenericErrorMessage } from "@/lib/api";
import { ContentTable } from "@/components/admin/ContentTable";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

/**
 * Reusable admin list/upload/delete page for content resources backed by
 * outlet context and React Query.
 */
export function AdminResourcePage({
  title,
  uploadLabel,
  tableType,
  itemsKey,
  loadingKey,
  queryKeys,
  onDelete,
  deleteSuccessMessage,
  DialogComponent,
}) {
  const context = useOutletContext();
  const items = context[itemsKey];
  const loading = context[loadingKey];
  const [isAddOpen, setIsAddOpen] = useState(false);
  const queryClient = useQueryClient();

  const invalidateAll = () => {
    queryKeys.forEach((queryKey) => {
      queryClient.invalidateQueries({ queryKey });
    });
  };

  const handleDelete = async (id) => {
    try {
      await onDelete(id);
      invalidateAll();
      toast.success(deleteSuccessMessage);
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5"
          >
            <Plus className="h-4 w-4" /> {uploadLabel}
          </button>
        </div>
      </div>
      {loading ? (
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
      ) : (
        <ContentTable
          items={items}
          type={tableType}
          onDelete={handleDelete}
        />
      )}

      <DialogComponent
        open={isAddOpen}
        onOpenChange={setIsAddOpen}
        onSuccess={invalidateAll}
      />
    </div>
  );
}
