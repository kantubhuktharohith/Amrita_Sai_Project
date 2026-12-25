import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ExternalLink,
  Layers,
  X,
} from "lucide-react";
import { LEVEL_STYLES } from "./roadmapUtils";

export function TopicDetailModal({
  selectedTopic,
  careerTitle,
  onClose,
  onOpenTopic,
  onToggleTopic,
}) {
  if (!selectedTopic) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border bg-card p-6 shadow-xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col space-y-1.5 text-left pr-6">
          <div className="flex items-center gap-2 mb-1">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] uppercase font-bold tracking-wider ${
                selectedTopic.isStage
                  ? "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  : (LEVEL_STYLES[selectedTopic.level]?.badgeClass ||
                    LEVEL_STYLES.core.badgeClass)
              }`}
            >
              {selectedTopic.isStage
                ? `MILESTONE ${selectedTopic.milestoneNum || ""}${
                    selectedTopic.duration ? ` • ${selectedTopic.duration}` : ""
                  }`
                : LEVEL_STYLES[selectedTopic.level]?.label || "Core Concept"}
            </span>
          </div>
          <h3 className="text-lg font-bold leading-snug tracking-tight">
            {selectedTopic.name}
          </h3>
          <p className="text-muted-foreground text-xs sm:text-sm pt-1 leading-relaxed">
            {selectedTopic.description ||
              `Learn and practice ${selectedTopic.name} as part of the ${careerTitle} roadmap.`}
          </p>
        </div>

        {selectedTopic.isStage && Array.isArray(selectedTopic.topics) && (
          <div className="space-y-2 max-h-48 overflow-y-auto pt-1">
            <div className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5" /> Topics in this milestone (click to open course):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selectedTopic.topics.map((t, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTopic(t);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-transparent bg-secondary hover:bg-primary hover:text-primary-foreground text-secondary-foreground px-2.5 py-0.5 font-semibold text-xs transition-colors"
                >
                  {t.name}
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t">
          <Link
            to={`/courses?search=${encodeURIComponent(selectedTopic.name)}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Find Free Courses for "{selectedTopic.name}"
            <ExternalLink className="h-3 w-3" />
          </Link>

          {!selectedTopic.isStage && selectedTopic.topicKey && (
            <button
              type="button"
              onClick={() => onToggleTopic(selectedTopic.topicKey)}
              className={`inline-flex items-center justify-center whitespace-nowrap rounded-lg font-medium transition-colors h-9 px-3 text-xs gap-1.5 ${
                selectedTopic.isDone
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-primary text-primary-foreground hover:bg-primary/90"
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              {selectedTopic.isDone ? "Completed" : "Mark as Done"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
