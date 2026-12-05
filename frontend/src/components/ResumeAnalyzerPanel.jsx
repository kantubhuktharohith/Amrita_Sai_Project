import React, { useState, useMemo } from "react";
import { analyzeResume } from "@/lib/resumeAnalyzer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Target,
  FileSearch,
  PenLine,
  Upload,
  TrendingUp,
} from "lucide-react";

const ResumeAnalyzerPanel = ({ resume, onSwitchToBuilder, onTriggerUpload }) => {
  const [jobDescription, setJobDescription] = useState("");

  const analysis = useMemo(
    () => analyzeResume(resume, jobDescription),
    [resume, jobDescription]
  );

  const scoreColor =
    analysis.totalScore >= 80
      ? "text-emerald-600 dark:text-emerald-400"
      : analysis.totalScore >= 55
        ? "text-amber-600 dark:text-amber-400"
        : "text-rose-600 dark:text-rose-400";

  const scoreBadgeClass =
    analysis.totalScore >= 80
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
      : analysis.totalScore >= 55
        ? "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
        : "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400";

  return (
    <div className="space-y-6">
      {/* Top Score & Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Overall Score Card */}
        <div className="lg:col-span-4 rounded-2xl border bg-card p-6 shadow-card flex flex-col justify-between space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              <FileSearch className="h-4 w-4 text-primary" />
              <span>Resume Health Score</span>
            </div>
            <Badge variant="outline" className={`text-xs font-semibold ${scoreBadgeClass}`}>
              {analysis.grade}
            </Badge>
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

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              onClick={onTriggerUpload}
              className="flex-1 gap-1.5"
            >
              <Upload className="h-3.5 w-3.5 text-primary" />
              Upload Another
            </Button>
            <Button
              size="sm"
              onClick={onSwitchToBuilder}
              className="flex-1 gap-1.5"
            >
              <PenLine className="h-3.5 w-3.5" />
              Edit Resume
            </Button>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="lg:col-span-8 rounded-2xl border bg-card p-6 shadow-card space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground">
            <TrendingUp className="h-4 w-4 text-primary" />
            <span>Section & Quality Breakdown</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {analysis.categories.map((cat) => {
              const pct = Math.round((cat.score / cat.max) * 100);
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
                  Great job! Your resume covers all key ATS, action-verb, and impact checks.
                </span>
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {analysis.recommendations.map((rec, idx) => (
                  <div
                    key={idx}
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

      {/* Job Description Keyword Matcher */}
      <div className="rounded-2xl border bg-card p-6 shadow-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              <Target className="h-4 w-4 text-primary" />
              <span>Job Description (JD) Keyword Matcher</span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Paste a target job description to check how well your resume matches its required skills & keywords.
            </p>
          </div>
          {analysis.jdMatch && (
            <Badge
              variant="outline"
              className={`text-xs font-bold py-1 px-3 ${
                analysis.jdMatch.percent >= 70
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 mr-1" />
              JD Match: {analysis.jdMatch.percent}%
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-1.5">
            <Label className="text-xs">Target Job Description</Label>
            <Textarea
              rows={6}
              placeholder="Paste the job description here (e.g. 'Looking for a Full Stack Developer skilled in React, Node.js, SQL, REST APIs, Docker...')"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
            />
          </div>

          <div className="lg:col-span-7 space-y-4">
            {!analysis.jdMatch ? (
              <div className="flex h-full min-h-[140px] items-center justify-center rounded-xl border border-dashed bg-muted/20 p-6 text-center text-xs text-muted-foreground">
                Paste a job description on the left to see matched and missing keywords from your resume.
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-1.5">
                    Matched Keywords ({analysis.jdMatch.matched.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {analysis.jdMatch.matched.length ? (
                      analysis.jdMatch.matched.map((kw) => (
                        <Badge
                          key={kw}
                          variant="outline"
                          className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px]"
                        >
                          {kw}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">None matched yet</span>
                    )}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-rose-600 dark:text-rose-400 mb-1.5">
                    Missing Keywords ({analysis.jdMatch.missing.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {analysis.jdMatch.missing.length ? (
                      analysis.jdMatch.missing.map((kw) => (
                        <Badge
                          key={kw}
                          variant="outline"
                          className="border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-[11px]"
                        >
                          {kw}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-emerald-600">
                        All top keywords matched!
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResumeAnalyzerPanel;
