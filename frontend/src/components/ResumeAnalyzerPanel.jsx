import React, { useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  FileSearch,
  Upload,
  TrendingUp,
  Loader2,
  FileText,
  Lock,
} from "lucide-react";

const ResumeAnalyzerPanel = ({
  fileName = "",
  analysis = null,
  usage = null,
  isLoadingUsage = false,
  isImporting = false,
  isAnalyzing = false,
  error = "",
  canRetry = false,
  onRetry,
  onTriggerUpload,
  onFileDrop,
}) => {
  const [isDragging, setIsDragging] = useState(false);

  const isBusy = isImporting || isAnalyzing;
  const limitReached = usage ? usage.remaining <= 0 : false;
  const uploadDisabled = isBusy || isLoadingUsage || limitReached;

  const resetDateLabel = usage?.resetsAt
    ? new Date(usage.resetsAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!uploadDisabled && !isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    if (isDragging) setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (uploadDisabled) return;
    const file = e.dataTransfer?.files?.[0];
    if (file && onFileDrop) {
      onFileDrop(file);
    } else if (onTriggerUpload) {
      onTriggerUpload();
    }
  };

  const scoreColor =
    analysis?.totalScore >= 80
      ? "text-emerald-600 dark:text-emerald-400"
      : analysis?.totalScore >= 55
        ? "text-amber-600 dark:text-amber-400"
        : "text-rose-600 dark:text-rose-400";

  const scoreBadgeClass =
    analysis?.totalScore >= 80
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
      : analysis?.totalScore >= 55
        ? "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
        : "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400";

  return (
    <div className="space-y-6">
      {/* Upload Your Resume Card */}
      <div className="rounded-3xl border bg-card p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
            Upload Your Resume
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {fileName && (
              <span className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground">
                <FileText className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="max-w-[180px] truncate">{fileName}</span>
              </span>
            )}
            {usage && (
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${
                  limitReached
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {limitReached
                  ? `Weekly limit used (${usage.used}/${usage.limit})`
                  : `${usage.remaining} upload left this week`}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onTriggerUpload}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          disabled={uploadDisabled}
          className={`group flex w-full min-h-[260px] sm:min-h-[320px] flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed p-8 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
            limitReached
              ? "cursor-not-allowed border-muted-foreground/25 bg-muted/20"
              : isBusy
                ? "cursor-wait border-emerald-500/40 bg-emerald-50/30 dark:bg-emerald-950/10"
                : isDragging
                  ? "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/20"
                  : "border-emerald-500/25 bg-background hover:border-emerald-500/50 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/10"
          }`}
        >
          <span
            className={`flex h-14 w-14 items-center justify-center rounded-full transition-transform duration-200 ${
              limitReached
                ? "bg-muted text-muted-foreground"
                : "bg-emerald-50 text-emerald-600 group-hover:scale-105 dark:bg-emerald-500/15 dark:text-emerald-400"
            }`}
          >
            {isBusy ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : limitReached ? (
              <Lock className="h-6 w-6" />
            ) : (
              <Upload className="h-6 w-6" />
            )}
          </span>

          <div className="space-y-1">
            <div className="text-base sm:text-lg font-semibold text-foreground">
              {isImporting
                ? "Reading Your Resume..."
                : isAnalyzing
                  ? "Analyzing Your Resume with Gemini AI..."
                  : limitReached
                    ? "Weekly Upload Limit Reached"
                    : "Upload Your Resume"}
            </div>
            {limitReached && resetDateLabel && (
              <p className="text-xs text-muted-foreground">
                You can upload a new resume after {resetDateLabel}. Your latest report is shown below.
              </p>
            )}
          </div>
        </button>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          {canRetry && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              disabled={isBusy}
              className="shrink-0 rounded-md border border-rose-500/30 bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-accent"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Results Grid */}
      {analysis && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Overall Score Card */}
          <div className="lg:col-span-4 rounded-2xl border bg-card p-6 shadow-card flex flex-col justify-between space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                <FileSearch className="h-4 w-4 text-primary" />
                <span>Resume Health Score</span>
              </div>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 transition-colors text-xs font-semibold ${scoreBadgeClass}`}
              >
                {analysis.grade}
              </span>
            </div>

            <div className="flex items-center gap-5">
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-4 border-primary/20 bg-primary/5">
                <div className="text-center">
                  <div className={`text-3xl font-extrabold leading-none ${scoreColor}`}>
                    {analysis.totalScore}
                  </div>
                  <div className="text-[10px] font-medium text-muted-foreground mt-0.5">
                    / 100
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs flex-1">
                <div>
                  <div className="text-muted-foreground">Words</div>
                  <div className="font-bold text-foreground">{analysis.wordCount}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Bullets</div>
                  <div className="font-bold text-foreground">{analysis.bulletCount}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Action Verbs</div>
                  <div className="font-bold text-foreground">
                    {analysis.verbBulletCount}/{analysis.bulletCount}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Quantified</div>
                  <div className="font-bold text-foreground">
                    {analysis.quantifiedCount}/{analysis.bulletCount}
                  </div>
                </div>
              </div>
            </div>

            {analysis.summaryFeedback && (
              <p className="rounded-xl border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">
                {analysis.summaryFeedback}
              </p>
            )}
          </div>

          {/* Category Breakdown */}
          <div className="lg:col-span-8 rounded-2xl border bg-card p-6 shadow-card space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              <TrendingUp className="h-4 w-4 text-primary" />
              <span>Section & Quality Breakdown</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {analysis.categories.map((cat) => {
                const pct = cat.max ? Math.round((cat.score / cat.max) * 100) : 0;
                return (
                  <div key={cat.label} className="rounded-xl border bg-muted/20 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground">{cat.label}</span>
                      <span className="font-bold text-primary">
                        {cat.score} / {cat.max}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          pct >= 75
                            ? "bg-emerald-500"
                            : pct >= 45
                              ? "bg-amber-500"
                              : "bg-rose-500"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Recommendations */}
            <div className="space-y-2 pt-2">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Actionable Improvements ({analysis.recommendations.length})
              </div>
              {analysis.recommendations.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    Great job! Your resume looks strong across all Gemini AI checks.
                  </span>
                </div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {analysis.recommendations.map((rec, index) => (
                    <div
                      key={`${rec.priority}-${index}`}
                      className="flex items-start gap-2.5 rounded-xl border bg-background p-2.5 text-xs"
                    >
                      <AlertTriangle
                        className={`h-4 w-4 shrink-0 mt-0.5 ${
                          rec.priority === "high"
                            ? "text-rose-500"
                            : rec.priority === "medium"
                              ? "text-amber-500"
                              : "text-muted-foreground"
                        }`}
                      />
                      <span className="text-foreground leading-relaxed">{rec.text}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResumeAnalyzerPanel;
