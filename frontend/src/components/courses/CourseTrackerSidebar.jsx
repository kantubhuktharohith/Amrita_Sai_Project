import { CheckCircle2, Circle } from "lucide-react";
import { formatStudyMinutesLabel } from "@/lib/courseProgress";

export function CourseTrackerSidebar({
  course,
  topics,
  progress,
  activeTopicIndex,
  onToggleTopic,
}) {
  return (
    <aside className="w-full lg:w-80 shrink-0 bg-neutral-900 border-t lg:border-t-0 lg:border-l border-neutral-800 p-4 overflow-y-auto space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Course Progress
          </span>
          <span
            className={`inline-flex items-center rounded-full border border-transparent px-2.5 py-0.5 font-semibold transition-colors text-[10px] ${
              progress.completed
                ? "bg-emerald-600 text-white"
                : "bg-secondary text-secondary-foreground"
            }`}
          >
            {progress.progressPercent}% Complete
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-neutral-800 overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${progress.progressPercent}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-neutral-400">
          <span>
            {topics.length > 0
              ? `${progress.completedTopics.length} of ${topics.length} topics`
              : "Active course"}
          </span>
          <span>{formatStudyMinutesLabel(progress.studySeconds)}</span>
        </div>
      </div>

      {course.description && (
        <p className="text-xs text-neutral-300 leading-relaxed">
          {course.description}
        </p>
      )}

      {topics.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-neutral-200">
              Modules / Topics Checklist
            </h2>
            <span className="text-[10px] text-emerald-400/90 font-medium">
              Auto-tracking
            </span>
          </div>
          <div className="space-y-1.5">
            {topics.map((topic, idx) => {
              const done = progress.completedTopics.includes(topic);
              const isActive = !done && idx === activeTopicIndex;
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => onToggleTopic(topic)}
                  className={`w-full flex items-center justify-between gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                    done
                      ? "border-emerald-600/50 bg-emerald-950/30 text-emerald-200"
                      : isActive
                        ? "border-primary/60 bg-primary/10 text-neutral-100"
                        : "border-neutral-800 bg-neutral-950/60 text-neutral-300 hover:border-neutral-700"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? "text-primary" : "text-neutral-500"
                        }`}
                      />
                    )}
                    <span
                      className={`truncate ${done ? "line-through opacity-85" : ""}`}
                    >
                      {topic}
                    </span>
                  </div>
                  {isActive && (
                    <span className="shrink-0 rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                      Playing
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
