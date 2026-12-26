import { useState, useEffect } from "react";
import { Calendar, CheckCircle2, Loader2, X } from "lucide-react";

function getTomorrowIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

function getMaxPickupIso() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString().slice(0, 10);
}

export const BookRequestModal = ({
  book,
  onClose,
  onSubmit,
  isSubmitting,
}) => {
  const [pickupDate, setPickupDate] = useState(getTomorrowIso);
  const [studentNote, setStudentNote] = useState("");

  useEffect(() => {
    if (book) {
      setPickupDate(getTomorrowIso());
      setStudentNote("");
    }
  }, [book]);

  if (!book) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      book_id: book.id,
      pickup_date: pickupDate,
      student_note: studentNote.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-book-title"
    >
      <div className="w-full max-w-md rounded-2xl border bg-card shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2
              id="request-book-title"
              className="text-base font-semibold text-foreground"
            >
              Request Book for Pickup
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Reserve from home and collect at the college library counter.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Book Summary */}
          <div className="rounded-xl border bg-muted/40 p-3.5 space-y-1">
            <p className="text-sm font-semibold text-foreground leading-snug">
              {book.title}
            </p>
            <p className="text-xs text-muted-foreground">
              {book.author || "Unknown Author"}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1.5 text-[11px]">
              <span className="rounded bg-background border px-2 py-0.5 font-mono text-foreground">
                Acc: {book.accession_number}
              </span>
              {book.department && (
                <span className="rounded bg-primary/10 text-primary px-2 py-0.5 font-medium">
                  {book.department}
                </span>
              )}
              <span className="rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 font-medium">
                {book.available_copies ?? 1} available
              </span>
            </div>
          </div>

          {/* Pickup Date */}
          <div className="space-y-1.5">
            <label
              htmlFor="pickup-date"
              className="text-xs font-semibold text-foreground flex items-center gap-1.5"
            >
              <Calendar className="h-3.5 w-3.5 text-primary" />
              Expected Pickup Date (Default: Tomorrow)
            </label>
            <input
              id="pickup-date"
              type="date"
              min={getTodayIso()}
              max={getMaxPickupIso()}
              value={pickupDate}
              onChange={(e) => setPickupDate(e.target.value)}
              required
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {/* Optional Note */}
          <div className="space-y-1.5">
            <label
              htmlFor="student-note"
              className="text-xs font-semibold text-foreground"
            >
              Note for Librarian (Optional)
            </label>
            <textarea
              id="student-note"
              rows={2}
              maxLength={300}
              placeholder="e.g., Will collect during lunch break around 1 PM"
              value={studentNote}
              onChange={(e) => setStudentNote(e.target.value)}
              className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-input bg-background px-4 text-xs font-medium hover:bg-accent"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Submit Request
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
