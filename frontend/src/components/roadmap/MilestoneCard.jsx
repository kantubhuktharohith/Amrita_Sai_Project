import { useMemo } from "react";
import {
  CheckCircle2,
  Circle,
  Layers,
  Shield,
  Compass,
  Cloud,
  Calendar,
  ArrowUpRight,
} from "lucide-react";
import { LEVEL_STYLES, findMatchingCourse } from "@/lib/roadmapUtils";

const MILESTONE_ICONS = [Layers, Shield, Compass, Cloud, Calendar];

export function MilestoneCard({
  step,
  stageIndex,
  completedMap,
  onToggleTopic,
  onSelectStage,
  onOpenTopic,
  courses,
  cardRef,
}) {
  const topics = useMemo(() => step.topics || [], [step.topics]);
  const milestoneNum = String(step.stepNumber || stageIndex + 1).padStart(2, "0");
  const Icon = MILESTONE_ICONS[stageIndex % MILESTONE_ICONS.length];

  const doneInStage = topics.filter(
    (t, tIdx) => !!completedMap[`${stageIndex}-${tIdx}-${t.name}`]
  ).length;
  const stageAllDone = topics.length > 0 && doneInStage === topics.length;

  return (
    <div
      ref={cardRef}
      className={`relative rounded-2xl border bg-white dark:bg-slate-900 p-5 sm:p-6 transition-all duration-200 shadow-[0_6px_28px_-6px_rgba(15,23,42,0.08)] dark:shadow-[0_8px_28px_-6px_rgba(0,0,0,0.45)] hover:shadow-[0_12px_34px_-8px_rgba(15,23,42,0.13)] ${
        stageAllDone
          ? "border-emerald-300/90 dark:border-emerald-700/70"
          : "border-slate-200/90 dark:border-slate-800"
      }`}
    >
      {/* Header: Milestone pill + progress count */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-[0.08em] uppercase ${
            stageAllDone
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
          }`}
        >
          MILESTONE {milestoneNum}
        </span>

        {topics.length > 0 && doneInStage > 0 && (
          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {doneInStage}/{topics.length} done
          </span>
        )}
      </div>

      {/* Title & Duration */}
      <button
        type="button"
        onClick={() =>
          onSelectStage({
            name: step.title,
            description:
              step.description ||
              `Milestone ${milestoneNum} covering ${topics.length} topics.`,
            level: "core",
            isStage: true,
            milestoneNum,
            duration: step.duration,
            topics,
          })
        }
        className="w-full text-left mt-3 group focus:outline-none"
      >
        <h3 className="text-[17px] sm:text-[19px] font-bold tracking-tight text-slate-900 dark:text-white leading-snug group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
          {step.title}
        </h3>
        <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Icon className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
          <span>{step.duration || `Phase ${step.stepNumber || stageIndex + 1}`}</span>
        </div>
      </button>

      {/* Sub-topic Rows */}
      <div className="mt-4 space-y-2.5">
        {topics.map((topic, tIdx) => {
          const topicKey = `${stageIndex}-${tIdx}-${topic.name}`;
          const isDone = !!completedMap[topicKey];
          const levelStyle = LEVEL_STYLES[topic.level] || LEVEL_STYLES.core;
          const matchedCourse = findMatchingCourse(topic, courses);
          const hasDirectLink = Boolean(topic.courseUrl || topic.courseId || matchedCourse);
          const openTitle = topic.courseUrl
            ? `Open linked course for "${topic.name}"`
            : matchedCourse
              ? `Open course: ${matchedCourse.title}`
              : `Find related courses for "${topic.name}"`;

          return (
            <div
              key={topicKey}
              onClick={() => onOpenTopic(topic)}
              role="button"
              tabIndex={0}
              title={openTitle}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onOpenTopic(topic);
                }
              }}
              className={`group relative flex items-center justify-between gap-2.5 rounded-lg border pl-4 pr-2.5 py-2.5 overflow-hidden cursor-pointer transition-all ${
                isDone
                  ? "border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-900/60 dark:bg-emerald-950/20 hover:border-emerald-300"
                  : "border-slate-200/90 bg-white dark:border-slate-700/75 dark:bg-slate-800/40 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50/35 dark:hover:bg-slate-800/85"
              }`}
            >
              {/* Colored left accent bar */}
              <span
                aria-hidden="true"
                className={`absolute left-0 top-0 bottom-0 w-1 ${
                  isDone ? "bg-emerald-500" : levelStyle.barBg
                }`}
              />

              <div className="min-w-0 flex-1 flex items-center gap-1.5">
                <span
                  className={`text-[13px] font-semibold leading-snug text-left truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors ${
                    isDone
                      ? "text-slate-600 dark:text-slate-300"
                      : "text-slate-800 dark:text-slate-100"
                  }`}
                >
                  {topic.name}
                </span>
                <ArrowUpRight
                  className={`h-3.5 w-3.5 shrink-0 transition-all ${
                    hasDirectLink
                      ? "text-blue-500/70 opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      : "text-slate-400 opacity-0 group-hover:opacity-100"
                  }`}
                  aria-hidden="true"
                />
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleTopic(topicKey);
                }}
                aria-label={
                  isDone
                    ? `Mark "${topic.name}" as incomplete`
                    : `Mark "${topic.name}" as done`
                }
                title={isDone ? "Completed — click to unmark" : "Click to mark completed"}
                className="shrink-0 rounded-full p-1 transition-transform hover:scale-110 hover:bg-emerald-500/10 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              >
                {isDone ? (
                  <CheckCircle2 className="h-[18px] w-[18px] text-emerald-500" />
                ) : (
                  <Circle className="h-[18px] w-[18px] text-slate-300 dark:text-slate-600 group-hover:text-emerald-500 transition-colors" />
                )}
              </button>
            </div>
          );
        })}

        {topics.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-200 dark:border-slate-700 px-3.5 py-3 text-xs text-slate-500 dark:text-slate-400">
            No topics listed for this milestone yet.
          </div>
        )}
      </div>
    </div>
  );
}
