import { Lightbulb, CheckCircle2, Shuffle, ShieldAlert } from "lucide-react";
import SpeakButton from "./SpeakButton";

const VivaResultsView = ({
  sessionQuestions,
  sessionAnswers,
  autoSubmitted,
  violations,
  maxViolations,
  onRestart,
  onChangeSettings,
  ttsSupported,
  speakingKey,
  onSpeak,
  onStopSpeaking,
}) => {
  const answeredCount = sessionQuestions.filter(
    (q) => (sessionAnswers[q.id] || "").trim().length > 0,
  ).length;

  return (
    <div className="min-h-full py-8 px-4 md:px-8 max-w-4xl mx-auto space-y-6">
      <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-xs text-center space-y-4">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mx-auto">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground">
            Viva Complete
          </h1>
          {autoSubmitted && (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive mt-2">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              Auto-submitted after {violations}/{maxViolations} window or tab
              violations.
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            You answered {answeredCount} of {sessionQuestions.length} question
            {sessionQuestions.length === 1 ? "" : "s"}. Review all questions and
            their answers below.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-hero-gradient text-white text-sm font-semibold h-10 px-5 shadow-sm hover:opacity-95 transition-opacity"
          >
            <Shuffle className="h-4 w-4" />
            Start New Viva
          </button>
          <button
            type="button"
            onClick={onChangeSettings}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-input bg-background hover:bg-accent text-sm font-medium h-10 px-5"
          >
            Change Department / Settings
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold">
          Questions &amp; Answers
        </h2>
        {sessionQuestions.map((item, idx) => (
          <div
            key={item.id}
            className="rounded-xl border border-border/80 bg-card p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono font-bold text-muted-foreground">
                Q{idx + 1}
              </span>
              {item.subject && (
                <span className="text-xs text-muted-foreground">
                  {item.subject}
                </span>
              )}
            </div>

            <h3 className="text-sm sm:text-base font-semibold text-foreground leading-snug">
              {item.question}
            </h3>

            {(sessionAnswers[item.id] || "").trim() && (
              <div className="rounded-lg bg-muted/60 px-3.5 py-2.5 text-xs sm:text-sm text-muted-foreground">
                <strong className="text-foreground">Your Answer:</strong>{" "}
                {sessionAnswers[item.id]}
              </div>
            )}

            <div className="pt-2 border-t border-border/60 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed">
                  <strong>Answer:</strong> {item.answer}
                </p>
                {ttsSupported && item.answer && (
                  <SpeakButton
                    size="sm"
                    label="Read"
                    active={speakingKey === `a-${item.id}`}
                    onClick={() =>
                      speakingKey === `a-${item.id}`
                        ? onStopSpeaking()
                        : onSpeak(item.answer, `a-${item.id}`)
                    }
                  />
                )}
              </div>
              {item.tip && (
                <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 border border-amber-500/20 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                  <Lightbulb className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>Tip:</strong> {item.tip}
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default VivaResultsView;
