import { X, Loader2 } from "lucide-react";
import { BOOK_FIELDS } from "@/lib/libraryAdminConfig";

const INPUT_CLS =
  "mt-1 flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm";

export function RejectRequestModal({
  target,
  rejectNote,
  setRejectNote,
  updatingId,
  onClose,
  onConfirm,
}) {
  if (!target) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm rounded-2xl border bg-card p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Reject Request</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 hover:bg-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          Rejecting <strong>{target.book_title}</strong> ({target.pickup_code})
          for <strong>{target.student_name}</strong>.
        </p>
        <textarea
          rows={3}
          placeholder="Optional reason (e.g. Book under binding/repair)"
          value={rejectNote}
          onChange={(e) => setRejectNote(e.target.value)}
          className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border px-3 text-xs font-medium hover:bg-accent"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={updatingId === target.id}
            onClick={onConfirm}
            className="h-9 rounded-lg bg-destructive px-3 text-xs font-semibold text-destructive-foreground hover:bg-destructive/90"
          >
            Confirm Reject
          </button>
        </div>
      </div>
    </div>
  );
}

export function AddBookModal({
  open,
  newBook,
  setNewBook,
  isSavingBook,
  onClose,
  onSubmit,
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border bg-card p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Add New Book</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 hover:bg-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={onSubmit} className="space-y-3">
          {BOOK_FIELDS.map(({ key, label, placeholder, required }) => (
            <div key={key}>
              <label className="text-xs font-semibold">{label}</label>
              <input
                required={required}
                value={newBook[key]}
                onChange={(e) =>
                  setNewBook({ ...newBook, [key]: e.target.value })
                }
                placeholder={placeholder}
                className={INPUT_CLS}
              />
            </div>
          ))}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold">Department</label>
              <input
                value={newBook.department}
                onChange={(e) =>
                  setNewBook({ ...newBook, department: e.target.value })
                }
                placeholder="e.g. CSE"
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="text-xs font-semibold">Total Copies</label>
              <input
                type="number"
                min={1}
                max={500}
                value={newBook.total_copies}
                onChange={(e) =>
                  setNewBook({ ...newBook, total_copies: e.target.value })
                }
                className={INPUT_CLS}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border px-3 text-xs font-medium hover:bg-accent"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingBook}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {isSavingBook && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}{" "}
              Save Book
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
