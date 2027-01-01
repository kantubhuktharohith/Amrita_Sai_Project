import { Bot, Loader2 } from "lucide-react";

const YEARS = [1, 2, 3, 4];

export function YearAiAccessBar({ yearAiEnabled, togglingYearAi, onToggle }) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-2 rounded-lg border bg-card px-4 py-3">
      <div className="mr-2 flex items-center gap-2 text-sm font-medium text-foreground">
        <Bot className="h-4 w-4 text-primary" />
        <span>Year-wise AI Access:</span>
      </div>
      {YEARS.map((yr) => {
        const isOn = yearAiEnabled[yr] !== false;
        const isLoading = togglingYearAi === yr;
        return (
          <button
            key={yr}
            type="button"
            onClick={() => onToggle(yr)}
            disabled={isLoading}
            title={`Click to turn AI features ${isOn ? "OFF" : "ON"} for Year ${yr} students`}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
              isOn
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                : "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20"
            }`}
          >
            {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
            <span>
              Year {yr}: {isOn ? "ON" : "OFF"}
            </span>
          </button>
        );
      })}
    </div>
  );
}
