import { Eye, History, Trash2 } from "lucide-react";
import { formatInterviewDuration } from "@/lib/mockInterviewHistory";

export const InterviewHistoryCard = ({
  history,
  onViewReport,
  onDelete,
}) => {
  if (history.length === 0) return null;

  return (
    <div className="rounded-xl border bg-card p-5 shadow-card space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-semibold text-base text-foreground flex items-center gap-2">
          <History className="h-4 w-4 text-primary" /> Past Mock Interviews
        </h2>
        <span className="inline-flex items-center rounded-full border border-transparent bg-secondary text-secondary-foreground px-2.5 py-0.5 text-xs font-semibold transition-colors">
          {history.length} saved
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {history.slice(0, 6).map((item) => (
          <div
            key={item.id}
            className="rounded-lg border p-3.5 flex items-center justify-between gap-3 hover:border-primary/40 transition-colors"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-xs sm:text-sm text-foreground truncate">
                  {item.targetRole}
                </span>
                <span className="inline-flex items-center rounded-full border text-foreground px-2.5 py-0.5 text-[10px] font-semibold transition-colors">
                  {item.overallScore}/100
                </span>
              </div>
              <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-2">
                <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                <span>•</span>
                <span>{formatInterviewDuration(item.durationSeconds)}</span>
                <span>•</span>
                <span>{item.readinessLevel}</span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onViewReport(item)}
                className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-8 px-2"
                title="View Report"
              >
                <Eye className="h-3.5 w-3.5" /> View
              </button>
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                title="Delete"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
