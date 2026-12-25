import { RotateCcw } from "lucide-react";
import { formatInterviewDuration } from "@/lib/mockInterviewHistory";

export const InterviewSummaryReport = ({
  finalReport,
  roleLabel,
  interviewTypeLabel,
  durationSeconds = 0,
  qaHistory = [],
  onStartAnother,
  variant = "history", // "history" | "session"
}) => {
  const isSession = variant === "session";

  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-card p-6 shadow-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors bg-primary/15 text-primary border-primary/20">
                {finalReport.readinessLevel}
              </span>
              {finalReport.hireSignal && (
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                    finalReport.hireSignal.includes("Strong") ||
                    finalReport.hireSignal === "Hire"
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                      : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
                  }`}
                >
                  Hiring Signal: {finalReport.hireSignal}
                </span>
              )}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-foreground">
              Mock Interview Performance Report
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Role: {roleLabel} • {interviewTypeLabel} • Duration:{" "}
              {formatInterviewDuration(durationSeconds)}
            </p>
          </div>

          <div className="text-left sm:text-right">
            <div className="text-3xl font-extrabold font-display text-primary">
              {finalReport.overallScore}/100
            </div>
            <div className="text-xs text-muted-foreground">Overall Score</div>
          </div>
        </div>

        {finalReport.rubricScores && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {
                label: "Problem Solving",
                val: finalReport.rubricScores.problemSolving,
              },
              {
                label: "Coding & Technical",
                val: finalReport.rubricScores.codingAndTechnical,
              },
              {
                label: "Communication",
                val: finalReport.rubricScores.communication,
              },
              {
                label: "Leadership & Ownership",
                val: finalReport.rubricScores.leadershipAndOwnership,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border bg-muted/25 p-3 text-center space-y-1"
              >
                <div className="text-[11px] font-medium text-muted-foreground">
                  {item.label}
                </div>
                <div className="text-lg font-bold text-foreground font-display">
                  {item.val ?? "-"}/10
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs sm:text-sm text-foreground leading-relaxed bg-muted/40 rounded-lg p-4">
          {finalReport.summary}
        </p>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border p-4 space-y-2">
            <h3 className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Top Strengths
            </h3>
            <ul className="text-xs text-muted-foreground space-y-1.5">
              {finalReport.topStrengths?.map((item, idx) => (
                <li key={idx}>• {item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border p-4 space-y-2">
            <h3 className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Focus Areas
            </h3>
            <ul className="text-xs text-muted-foreground space-y-1.5">
              {finalReport.focusAreas?.map((item, idx) => (
                <li key={idx}>• {item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border p-4 space-y-2">
            <h3 className="text-xs font-semibold text-primary uppercase tracking-wider">
              {isSession ? "Recommended Next Steps" : "Next Steps"}
            </h3>
            <ul className="text-xs text-muted-foreground space-y-1.5">
              {finalReport.recommendedNextSteps?.map((item, idx) => (
                <li key={idx}>• {item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Question Breakdown */}
      {isSession ? (
        qaHistory.length > 0 && (
          <div className="rounded-xl border bg-card p-6 shadow-card space-y-4">
            <h3 className="font-display font-semibold text-base text-foreground">
              Question-by-Question Breakdown
            </h3>
            <div className="space-y-3">
              {qaHistory.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="rounded-lg border p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-primary">
                      Q{idx + 1} • {item.topic}
                    </span>
                    <span className="inline-flex items-center rounded-full border text-foreground px-2.5 py-0.5 text-xs font-semibold transition-colors">
                      Score: {item.score}/10
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-foreground">
                    {item.question}
                  </p>
                  <p className="text-xs text-muted-foreground bg-muted/30 rounded p-2.5 whitespace-pre-wrap">
                    <strong>Your Answer:</strong> {item.answer}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    <strong>Feedback:</strong> {item.feedback}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )
      ) : (
        <div className="space-y-3">
          <h3 className="font-display font-semibold text-base text-foreground">
            Question-by-Question Review
          </h3>
          {qaHistory.map((item, idx) => (
            <div
              key={item.id || idx}
              className="rounded-xl border bg-card p-4 shadow-card space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-primary">
                  Q{idx + 1} • {item.topic}
                </span>
                <span className="inline-flex items-center rounded-full border border-transparent bg-secondary text-secondary-foreground px-2.5 py-0.5 text-xs font-semibold transition-colors">
                  {item.score}/10
                </span>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-foreground">
                {item.question}
              </p>
              <p className="text-xs text-muted-foreground">
                <strong>Your Answer:</strong> {item.answer}
              </p>
              <p className="text-xs text-muted-foreground bg-muted/30 rounded p-2">
                <strong>Feedback:</strong> {item.feedback}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className={isSession ? "flex justify-center" : "flex justify-end"}>
        <button
          type="button"
          onClick={onStartAnother}
          className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs sm:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary hover:bg-primary/90 h-10 px-4 py-2 bg-hero-gradient text-white"
        >
          <RotateCcw className="h-4 w-4" /> Start Another Mock Interview
        </button>
      </div>
    </div>
  );
};
