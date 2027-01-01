import {
  Search,
  CheckCircle2,
  BookCheck,
  AlertTriangle,
  RotateCcw,
  XCircle,
  ClipboardList,
  Ticket,
} from "lucide-react";
import {
  STATUS_FILTERS,
  STATUS_LABELS,
  STATUS_BADGE,
  formatDate,
} from "@/lib/libraryAdminConfig";

export function LibraryRequestsTab({
  requests,
  isRequestsLoading,
  statusFilter,
  setStatusFilter,
  requestSearch,
  setRequestSearch,
  updatingId,
  todayIso,
  onStatusAction,
  onOpenReject,
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === f.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={requestSearch}
            onChange={(e) => setRequestSearch(e.target.value)}
            placeholder="Search pickup code, student, book..."
            className="flex h-9 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </div>

      {isRequestsLoading ? (
        <div className="space-y-3">
          {["a", "b", "c"].map((k) => (
            <div
              key={k}
              className="h-24 w-full animate-pulse rounded-xl bg-muted"
            />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-2xl border bg-card/40 py-14 text-center">
          <ClipboardList className="mx-auto h-10 w-10 text-muted-foreground/40 mb-2" />
          <p className="text-sm font-medium text-foreground">
            No requests found
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Try switching status filters or clearing your search.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => {
            const isOverdue =
              r.status === "collected" && r.due_date && r.due_date < todayIso;
            const busy = updatingId === r.id;
            return (
              <div
                key={r.id}
                className="rounded-2xl border bg-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${STATUS_BADGE[r.status] || STATUS_BADGE.pending}`}
                    >
                      {STATUS_LABELS[r.status] || r.status}
                    </span>
                    {isOverdue && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-destructive text-destructive-foreground px-2 py-0.5 text-[10px] font-semibold">
                        <AlertTriangle className="h-3 w-3" /> Overdue
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 font-mono text-xs font-bold text-primary">
                      <Ticket className="h-3 w-3" /> {r.pickup_code}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">
                    {r.book_title}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Acc:{" "}
                    <span className="font-mono text-foreground">
                      {r.accession_number}
                    </span>
                    {r.book_author && ` • ${r.book_author}`}
                    {r.book_department && ` • ${r.book_department}`}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Student:{" "}
                    <strong className="text-foreground">
                      {r.student_name || "Student"}
                    </strong>
                    {r.roll_number && ` (${r.roll_number})`}
                    {r.student_email && ` • ${r.student_email}`}
                    {r.student_department && ` • ${r.student_department}`}
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                    <span>
                      Pickup:{" "}
                      <strong className="text-foreground">
                        {formatDate(r.pickup_date)}
                      </strong>
                    </span>
                    {r.due_date && (
                      <span>
                        Due:{" "}
                        <strong
                          className={
                            isOverdue ? "text-destructive" : "text-foreground"
                          }
                        >
                          {formatDate(r.due_date)}
                        </strong>
                      </span>
                    )}
                    <span>Requested: {formatDate(r.requested_at)}</span>
                  </div>
                  {r.student_note && (
                    <p className="text-xs bg-muted/60 rounded-lg px-2.5 py-1 text-muted-foreground inline-block">
                      Student note: {r.student_note}
                    </p>
                  )}
                  {r.admin_note && (
                    <p className="text-xs bg-primary/5 border border-primary/20 rounded-lg px-2.5 py-1 text-muted-foreground inline-block ml-1">
                      Librarian note: {r.admin_note}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {r.status === "pending" && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onStatusAction(r.id, "ready")}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Ready for
                        Pickup
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onOpenReject(r)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-destructive/30 px-3 text-xs font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </>
                  )}
                  {r.status === "ready" && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onStatusAction(r.id, "collected")}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        <BookCheck className="h-3.5 w-3.5" /> Mark Collected
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onStatusAction(r.id, "cancelled")}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-input px-3 text-xs font-medium hover:bg-accent disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                  {r.status === "collected" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onStatusAction(r.id, "returned")}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Mark Returned
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
