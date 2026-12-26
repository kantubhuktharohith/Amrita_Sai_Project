import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  BookCheck,
  RotateCcw,
  Ban,
  Ticket,
  BookOpen,
} from "lucide-react";

const STATUS_CONFIG = {
  pending: {
    label: "Pending Approval",
    icon: Clock,
    className:
      "bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-300",
  },
  ready: {
    label: "Ready for Pickup",
    icon: CheckCircle2,
    className:
      "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-300",
  },
  collected: {
    label: "Collected (Issued)",
    icon: BookCheck,
    className:
      "bg-blue-500/10 text-blue-700 border-blue-500/30 dark:text-blue-300",
  },
  returned: {
    label: "Returned",
    icon: RotateCcw,
    className: "bg-muted text-muted-foreground border-border",
  },
  rejected: {
    label: "Rejected",
    icon: XCircle,
    className:
      "bg-destructive/10 text-destructive border-destructive/30",
  },
  cancelled: {
    label: "Cancelled",
    icon: Ban,
    className: "bg-muted text-muted-foreground border-border",
  },
};

function formatDate(dateStr) {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export const MyBookRequestsTab = ({
  requests,
  isLoading,
  onCancel,
  cancellingId,
  onBrowseBooks,
}) => {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {["rq-1", "rq-2", "rq-3"].map((k) => (
          <div key={k} className="h-28 w-full animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
    );
  }

  if (!requests.length) {
    return (
      <div className="text-center py-16 px-4 border rounded-3xl bg-card/40">
        <BookOpen className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
        <h3 className="text-base font-semibold text-foreground">
          No book requests yet
        </h3>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
          Search the Amrita Sai Library catalog and request any available book to
          collect it at the college library counter the next day.
        </p>
        <button
          type="button"
          onClick={onBrowseBooks}
          className="mt-4 inline-flex h-9 items-center justify-center rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Browse Books
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {requests.map((req) => {
        const cfg = STATUS_CONFIG[req.status] || STATUS_CONFIG.pending;
        const StatusIcon = cfg.icon;
        const canCancel = req.status === "pending" || req.status === "ready";

        return (
          <div
            key={req.id}
            className="rounded-2xl border bg-card p-4 sm:p-5 transition-shadow hover:shadow-sm"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cfg.className}`}
                  >
                    <StatusIcon className="h-3 w-3" />
                    {cfg.label}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 font-mono text-xs font-bold text-primary">
                    <Ticket className="h-3 w-3" />
                    {req.pickup_code}
                  </span>
                </div>

                <h3 className="text-sm sm:text-base font-semibold text-foreground leading-snug">
                  {req.book_title}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {req.book_author || "Unknown Author"} • Acc:{" "}
                  <span className="font-mono text-foreground">
                    {req.accession_number}
                  </span>
                  {req.book_department ? ` • ${req.book_department}` : ""}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-primary" />
                    Pickup: <strong className="text-foreground">{formatDate(req.pickup_date)}</strong>
                  </span>
                  {req.due_date && (
                    <span>
                      Due: <strong className="text-foreground">{formatDate(req.due_date)}</strong>
                    </span>
                  )}
                  <span>Requested: {formatDate(req.requested_at)}</span>
                </div>

                {req.status === "ready" && (
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 rounded-lg px-3 py-1.5 inline-block mt-1">
                    Show pickup code <strong>{req.pickup_code}</strong> at the
                    library counter to collect your book.
                  </p>
                )}

                {req.admin_note && (
                  <p className="text-xs text-muted-foreground bg-muted/60 rounded-lg px-3 py-1.5 mt-1">
                    <strong className="text-foreground">Librarian Note:</strong>{" "}
                    {req.admin_note}
                  </p>
                )}
              </div>

              {canCancel && (
                <button
                  type="button"
                  disabled={cancellingId === req.id}
                  onClick={() => onCancel(req.id)}
                  className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-destructive/30 px-3 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50"
                >
                  {cancellingId === req.id ? "Cancelling..." : "Cancel Request"}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
