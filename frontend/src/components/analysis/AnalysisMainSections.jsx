import { Link } from "react-router-dom";
import {
  Clock,
  BookOpen,
  Play,
  Bot,
  TrendingUp,
  BarChart3,
} from "lucide-react";
import { formatStudyHours } from "@/lib/courseProgress";

const CARD_CLS =
  "rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4";
const BTN_OUTLINE_CLS =
  "inline-flex items-center justify-center whitespace-nowrap font-medium transition-colors border border-input bg-background hover:bg-accent hover:text-accent-foreground rounded-md px-3 text-xs";

export function EnrolledCoursesCard({ enrolledCourses, onEnrollToggle }) {
  return (
    <div className={CARD_CLS}>
      <div>
        <h2 className="font-display text-lg font-semibold text-foreground">
          Courses in Progress
        </h2>
        <p className="text-xs text-muted-foreground">
          Your enrolled YouTube courses, completion status, and study hours.
        </p>
      </div>

      {enrolledCourses.length > 0 ? (
        <div className="space-y-4 divide-y divide-border/60">
          {enrolledCourses.map((c, idx) => (
            <div key={c.id} className={idx > 0 ? "pt-4" : ""}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      {c.progress.completed
                        ? "Completed"
                        : `${c.progress.progressPercent}% Complete`}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-medium inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />{" "}
                      {formatStudyHours(c.progress.studySeconds)}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-foreground truncate">
                    {c.title}
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    {c.provider || c.dept}
                  </p>
                  <div className="h-1.5 w-full max-w-md rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 transition-all duration-300"
                      style={{ width: `${c.progress.progressPercent}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link to={`/watch/${c.id}`}>
                    <button
                      type="button"
                      className={`${BTN_OUTLINE_CLS} h-8 gap-1`}
                    >
                      <Play className="h-3 w-3" />{" "}
                      {c.progress.completed ? "Rewatch" : "Continue"}
                    </button>
                  </Link>
                  <button
                    type="button"
                    onClick={() => onEnrollToggle(c)}
                    className="inline-flex items-center justify-center font-medium transition-colors hover:bg-accent rounded-md text-xs text-muted-foreground hover:text-destructive h-8 px-2"
                  >
                    Drop
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border/80 p-8 text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground">
            <BookOpen className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">
              No Courses Enrolled Yet
            </h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Enroll in any free YouTube course to start tracking your study
              hours and topic completion.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export function StudyTimeBreakdownCard({
  studyBreakdownCourses,
  totalStudySeconds,
  maxCourseStudySeconds,
}) {
  return (
    <div id="study-breakdown" className={CARD_CLS}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-purple-600 dark:text-purple-400" />{" "}
            Study Time by Course
          </h2>
          <p className="text-xs text-muted-foreground">
            Distribution of your study hours across enrolled courses.
          </p>
        </div>
        <span className="text-xs font-semibold text-muted-foreground">
          Total: {formatStudyHours(totalStudySeconds)}
        </span>
      </div>

      {studyBreakdownCourses.length > 0 ? (
        <div className="space-y-3">
          {studyBreakdownCourses.map((course) => {
            const secs = Number(course.progress.studySeconds) || 0;
            const barWidth =
              totalStudySeconds > 0
                ? Math.max(6, Math.round((secs / maxCourseStudySeconds) * 100))
                : 0;
            return (
              <div key={course.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-foreground truncate">
                    {course.title}
                  </span>
                  <span className="text-muted-foreground shrink-0">
                    {formatStudyHours(secs)} • {course.progress.completedTopics}
                    /{course.progress.totalTopics} topics
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-purple-600 dark:bg-purple-400 transition-all duration-300"
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border/80 p-6 text-center text-xs text-muted-foreground">
          Enroll and watch a course to see your study time breakdown here.
        </div>
      )}
    </div>
  );
}

export function InterviewAnalysisCard({ interviewHistory }) {
  return (
    <div className={CARD_CLS}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-amber-600 dark:text-amber-400" />{" "}
            Mock Interview Analysis
          </h2>
          <p className="text-xs text-muted-foreground">
            Recent AI mock interview scores and readiness progression.
          </p>
        </div>
        <Link to="/ai-tools?tab=mock-interview">
          <button type="button" className={`${BTN_OUTLINE_CLS} h-8 gap-1.5`}>
            <Bot className="h-3.5 w-3.5" /> Practice Interview
          </button>
        </Link>
      </div>

      {interviewHistory.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-end gap-2 h-24 rounded-xl border border-border/60 bg-muted/20 p-3">
            {interviewHistory
              .slice(0, 6)
              .reverse()
              .map((session) => {
                const score = Math.max(
                  0,
                  Math.min(100, Number(session.overallScore) || 0),
                );
                return (
                  <div
                    key={session.id}
                    className="flex-1 flex flex-col items-center justify-end gap-1 h-full"
                    title={`${session.targetRole}: ${score}/100`}
                  >
                    <span className="text-[10px] font-bold text-foreground">
                      {score}
                    </span>
                    <div className="w-full max-w-[32px] flex-1 flex items-end">
                      <div
                        className="w-full rounded-t-md bg-amber-500/80 dark:bg-amber-400/80 transition-all duration-300"
                        style={{ height: `${Math.max(12, score)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>

          <div className="divide-y divide-border/60">
            {interviewHistory.slice(0, 3).map((session, idx) => (
              <div
                key={session.id}
                className={`flex items-center justify-between gap-3 ${idx > 0 ? "pt-3" : ""} ${idx < Math.min(3, interviewHistory.length) - 1 ? "pb-3" : ""}`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-foreground truncate">
                    {session.targetRole}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {session.interviewType} • {session.difficulty} •{" "}
                    {new Date(session.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-foreground">
                    {session.overallScore}/100
                  </p>
                  <p className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
                    {session.readinessLevel}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border/80 p-6 text-center space-y-2.5">
          <p className="text-xs text-muted-foreground">
            No mock interviews completed yet. Practice coding, system design, or
            behavioral rounds to track your readiness score.
          </p>
          <Link to="/ai-tools?tab=mock-interview" className="inline-block">
            <button type="button" className={`${BTN_OUTLINE_CLS} h-9`}>
              Start Your First Mock Interview
            </button>
          </Link>
        </div>
      )}
    </div>
  );
}
