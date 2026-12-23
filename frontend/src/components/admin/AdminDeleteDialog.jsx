export const AdminDeleteDialog = ({ deleteConfirm, onClose }) => {
  if (!deleteConfirm) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur p-4" onClick={onClose}>
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border bg-card p-6 shadow-xl space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-foreground">
            {deleteConfirm.title}
          </h3>
          <p className="text-sm text-muted-foreground">
            {deleteConfirm.description}
          </p>
        </div>
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 gap-2 sm:gap-0">
          <button type="button" onClick={onClose} className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const confirmFn = deleteConfirm.onConfirm;
              onClose();
              confirmFn();
            }}
            className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 ${
              deleteConfirm.destructive
                ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                : "bg-primary text-primary-foreground hover:bg-primary/90"
            }`}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};
