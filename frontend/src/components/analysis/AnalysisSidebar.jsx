import { Link } from "react-router-dom";
import { BookOpen, ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { formatStudyHours } from "@/lib/courseProgress";

const CARD_CLS =
  "rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4";
const BTN_OUTLINE_CLS =
  "inline-flex items-center justify-center whitespace-nowrap font-medium transition-colors border border-input bg-background hover:bg-accent hover:text-accent-foreground rounded-md px-3 text-xs";

export function AnalysisSidebar({
  recommendedCourses,
  progressMap,
  onEnrollToggle,
  checklistItems,
  checklistPercent,
  enrolledCoursesCount,
  allCoursesCount,
  completedCoursesCount,
  totalStudySeconds,
  enrollPercent,
}) {
  return (
    <div className="lg:col-span-4 space-y-6">
      <div className={CARD_CLS}>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-foreground">
              Recommended Courses
            </h3>
            <p className="text-xs text-muted-foreground">
              Popular free YouTube courses
            </p>
          </div>
          <Link to="/courses">
            <button
              type="button"
              className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold p-0 h-auto hover:bg-transparent"
            >
              View All
            </button>
          </Link>
        </div>

        <div className="space-y-3">
          {recommendedCourses.map((course) => {
            const isEnrolled = Boolean(progressMap[course.id]?.enrolled);
            return (
              <div
                key={course.id}
                className="group rounded-xl border border-border/70 p-3.5 bg-muted/20 hover:bg-muted/40 hover:border-emerald-500/30 transition-all flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      {course.level || "Free"}
                    </span>
                    {course.duration && (
                      <span className="text-[10px] text-muted-foreground font-medium">
                        {course.duration}
                      </span>
                    )}
                  </div>
                  <h4 className="text-xs font-semibold text-foreground truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    {course.title}
                  </h4>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {course.provider || course.dept}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onEnrollToggle(course)}
                  className={`inline-flex items-center justify-center rounded-md h-8 px-2.5 text-xs font-semibold shrink-0 transition-colors ${
                    isEnrolled
                      ? "border border-input bg-background hover:bg-accent"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white"
                  }`}
                >
                  {isEnrolled ? "Enrolled" : "Enroll"}
                </button>
              </div>
            );
          })}
        </div>

        <Link to="/courses" className="block pt-1">
          <button
            type="button"
            className={`${BTN_OUTLINE_CLS} h-9 w-full font-semibold gap-1.5 border-dashed border-border/80 hover:border-emerald-500/50`}
          >
            <BookOpen className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />{" "}
            Explore All Courses
          </button>
        </Link>
      </div>

      <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-foreground">
              Placement &amp; Study Readiness
            </h3>
            <p className="text-xs text-muted-foreground">
              Key milestones across courses, notes &amp; interviews
            </p>
          </div>
          <span className="text-xs font-bold text-primary">
            {checklistPercent}%
          </span>
        </div>
        <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-primary h-1.5 rounded-full transition-all duration-500"
            style={{ width: `${checklistPercent}%` }}
          />
        </div>
        <div className="space-y-2 pt-1">
          {checklistItems.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs hover:bg-muted/60 transition-colors"
            >
              <span className="flex items-center gap-2 text-foreground font-medium">
                {item.done ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
                )}
                <span
                  className={item.done ? "line-through text-muted-foreground" : ""}
                >
                  {item.label}
                </span>
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            </Link>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-emerald-200/70 dark:border-emerald-800/40 bg-emerald-50/60 dark:bg-emerald-950/20 p-5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Course Milestones
          </span>
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
            {enrolledCoursesCount} / {allCoursesCount} Enrolled
          </span>
        </div>
        <h4 className="text-sm font-semibold text-foreground">
          {enrolledCoursesCount > 0
            ? `${formatStudyHours(totalStudySeconds)} Studied`
            : "No Active Courses"}
        </h4>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {enrolledCoursesCount > 0
            ? `Enrolled in ${enrolledCoursesCount} course${enrolledCoursesCount > 1 ? "s" : ""} with ${completedCoursesCount} completed.`
            : "Enroll in courses to track your study hours and completion milestones here."}
        </p>
        <div className="w-full bg-emerald-200/50 dark:bg-emerald-900/40 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-emerald-600 h-1.5 rounded-full transition-all duration-500"
            style={{ width: `${enrollPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
