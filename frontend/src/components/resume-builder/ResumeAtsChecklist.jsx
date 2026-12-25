import { AlertCircle, CheckCircle2 } from "lucide-react";

export const ResumeAtsChecklist = ({ atsScore, atsChecks }) => (
  <div className="rounded-2xl border bg-card p-4 shadow-card space-y-2.5">
    <div className="flex items-center justify-between">
      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
        ATS Readiness Checklist
      </span>
      <span className="text-xs font-bold text-primary">{atsScore}%</span>
    </div>
    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
      <div
        className="h-full bg-primary transition-all duration-300"
        style={{ width: `${atsScore}%` }}
      />
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
      {atsChecks.map((check) => (
        <div key={check.label} className="flex items-center gap-1.5 text-[11px]">
          {check.passed ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
          )}
          <span
            className={
              check.passed ? "text-foreground" : "text-muted-foreground"
            }
          >
            {check.label}
          </span>
        </div>
      ))}
    </div>
  </div>
);
