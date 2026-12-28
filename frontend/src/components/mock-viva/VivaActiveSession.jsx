import {
  Mic,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Volume2,
  VolumeX,
  ShieldAlert,
  Maximize2,
  Lock,
} from "lucide-react";
import SpeakButton from "./SpeakButton";

const VivaActiveSession = ({
  sessionQuestions,
  currentIdx,
  onSelectIndex,
  currentQuestion,
  sessionAnswers,
  onAnswerChange,
  isFullscreen,
  violations,
  maxViolations,
  onEnterFullscreen,
  onExitSession,
  onFinishSession,
  ttsSupported,
  autoSpeak,
  onToggleAutoSpeak,
  speakingKey,
  onSpeak,
  onStopSpeaking,
}) => {
  const answeredCount = sessionQuestions.filter(
    (q) => (sessionAnswers[q.id] || "").trim().length > 0,
  ).length;
  const progressPct = (answeredCount / sessionQuestions.length) * 100;

  return (
    <div className="fixed inset-0 z-50 bg-background overflow-y-auto select-none">
      {!isFullscreen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-destructive/30 bg-card p-6 sm:p-8 shadow-xl text-center space-y-4">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive mx-auto">
              <Lock className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-semibold text-foreground">
                Exam Paused — Fullscreen Required
              </h2>
              <p className="text-sm text-muted-foreground">
                Stay in fullscreen mode to continue your viva exam. Switching
                tabs, minimizing, or exiting fullscreen will auto-submit after{" "}
                <strong>{maxViolations}</strong> warnings.
              </p>
              {violations > 0 && (
                <p className="text-xs font-semibold text-destructive pt-1">
                  Warnings used: {violations} / {maxViolations}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={onEnterFullscreen}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-hero-gradient text-white text-sm font-semibold h-10 px-5 shadow-sm hover:opacity-95"
              >
                <Maximize2 className="h-4 w-4" />
                Re-enter Fullscreen
              </button>
              <button
                type="button"
                onClick={onExitSession}
                className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent text-sm font-medium h-10 px-4"
              >
                Exit Exam
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="min-h-full py-8 px-4 md:px-8 max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <Mic className="h-4 w-4" />
              <span>
                Question {currentIdx + 1} of {sessionQuestions.length}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              <Lock className="h-3 w-3" /> Locked Mode
            </span>
            {violations > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-0.5 text-[11px] font-semibold text-destructive">
                <ShieldAlert className="h-3 w-3" /> Warnings: {violations}/
                {maxViolations}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {ttsSupported && (
              <button
                type="button"
                onClick={onToggleAutoSpeak}
                className={`inline-flex items-center gap-1.5 rounded-md border text-xs font-medium h-8 px-3 transition-colors ${
                  autoSpeak
                    ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15"
                    : "border-input bg-background text-muted-foreground hover:bg-accent"
                }`}
                title="Toggle auto-read questions aloud"
              >
                {autoSpeak ? (
                  <>
                    <Volume2 className="h-3.5 w-3.5" /> Auto-read On
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3.5 w-3.5" /> Auto-read Off
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onExitSession}
              className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-3"
            >
              Exit
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-hero-gradient transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {sessionQuestions.map((q, idx) => {
              const hasAnswer = (sessionAnswers[q.id] || "").trim().length > 0;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSelectIndex(idx)}
                  className={`h-8 w-8 rounded-lg text-xs font-bold border transition-all ${
                    idx === currentIdx
                      ? "bg-primary text-primary-foreground border-primary shadow-sm"
                      : hasAnswer
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                        : "bg-card text-muted-foreground border-border hover:bg-accent"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-xs space-y-5">
          {currentQuestion.subject && (
            <span className="text-xs font-medium text-muted-foreground">
              {currentQuestion.subject}
            </span>
          )}

          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg sm:text-xl font-semibold text-foreground leading-snug">
              {currentQuestion.question}
            </h2>
            {ttsSupported && currentQuestion.question && (
              <SpeakButton
                active={speakingKey === `q-${currentQuestion.id}`}
                onClick={() =>
                  speakingKey === `q-${currentQuestion.id}`
                    ? onStopSpeaking()
                    : onSpeak(currentQuestion.question, `q-${currentQuestion.id}`)
                }
              />
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Your answer (optional)
            </label>
            <textarea
              rows={4}
              value={sessionAnswers[currentQuestion.id] || ""}
              onChange={(e) => onAnswerChange(currentQuestion.id, e.target.value)}
              placeholder="Write your answer here. All answers will be revealed after you finish the viva."
              className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => onSelectIndex(Math.max(0, currentIdx - 1))}
            className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background hover:bg-accent disabled:opacity-50 text-sm font-medium h-10 px-4"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>

          {currentIdx < sessionQuestions.length - 1 ? (
            <button
              type="button"
              onClick={() =>
                onSelectIndex(Math.min(sessionQuestions.length - 1, currentIdx + 1))
              }
              className="inline-flex items-center gap-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-semibold h-10 px-5"
            >
              Next Question <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onFinishSession}
              className="inline-flex items-center gap-1.5 rounded-md bg-hero-gradient text-white hover:opacity-95 text-sm font-semibold h-10 px-5"
            >
              <CheckCircle2 className="h-4 w-4" /> Finish Viva &amp; View Answers
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default VivaActiveSession;
