import { useMemo } from "react";
import { Flame } from "lucide-react";
import { buildStreakHeatmapData } from "@/lib/dailyStreak";

const LEVEL_CLASSES = {
  [-1]: "bg-transparent",
  0: "bg-muted/70 dark:bg-[#161b22]",
  1: "bg-emerald-500 dark:bg-[#26a641]",
};

const DAY_LABELS = [
  { row: 1, text: "Mon" },
  { row: 3, text: "Wed" },
  { row: 5, text: "Fri" },
];

const DailyStreakCard = ({ userId, interviewHistory = [], dailyActivity = null }) => {
  const {
    year,
    weeks,
    monthLabels,
    totalActivities,
    currentStreak,
    longestStreak,
  } = useMemo(
    () => buildStreakHeatmapData(userId, interviewHistory, dailyActivity),
    [userId, interviewHistory, dailyActivity]
  );

  return (
    <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground flex items-center gap-2">
            <Flame className="h-4 w-4 text-emerald-500" /> Daily Study Streak
          </h2>
          <p className="text-xs text-muted-foreground">
            {totalActivities} {totalActivities === 1 ? "activity" : "activities"} in {year}
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="rounded-lg border bg-muted/30 px-2.5 py-1">
            <span className="text-muted-foreground">Current: </span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {currentStreak}d
            </span>
          </div>
          <div className="rounded-lg border bg-muted/30 px-2.5 py-1">
            <span className="text-muted-foreground">Best: </span>
            <span className="font-bold text-foreground">{longestStreak}d</span>
          </div>
        </div>
      </div>

      {/* Scrollable Heatmap Grid */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-block min-w-full">
          {/* Month Labels */}
          <div className="flex items-center mb-1.5 pl-8 relative h-4 text-[10px] text-muted-foreground">
            {monthLabels.map((m) => (
              <span
                key={`${m.label}-${m.weekIndex}`}
                className="absolute"
                style={{ left: `${32 + m.weekIndex * 14}px` }}
              >
                {m.label}
              </span>
            ))}
          </div>

          {/* Day Labels + 53x7 Squares */}
          <div className="flex items-start gap-2">
            <div className="grid grid-rows-7 gap-[3px] w-6 text-[10px] text-muted-foreground shrink-0">
              {[0, 1, 2, 3, 4, 5, 6].map((rowIdx) => {
                const match = DAY_LABELS.find((d) => d.row === rowIdx);
                return (
                  <div key={rowIdx} className="h-[11px] leading-[11px]">
                    {match ? match.text : ""}
                  </div>
                );
              })}
            </div>

            <div className="flex gap-[3px]">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                  {week.map((day) => (
                    <div
                      key={day.key}
                      title={
                        day.isOutsideYear
                          ? ""
                          : `${day.count} ${day.count === 1 ? "activity" : "activities"} on ${day.date.toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}`
                      }
                      className={`h-[11px] w-[11px] rounded-[2px] transition-colors ${
                        LEVEL_CLASSES[day.level]
                      }`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground">
        <span>Tracks mock interviews, note downloads, and study activity</span>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1">
            <span className={`inline-block h-[11px] w-[11px] rounded-[2px] ${LEVEL_CLASSES[0]}`} />
            Inactive
          </span>
          <span className="inline-flex items-center gap-1">
            <span className={`inline-block h-[11px] w-[11px] rounded-[2px] ${LEVEL_CLASSES[1]}`} />
            Active
          </span>
        </div>
      </div>
    </div>
  );
};

export default DailyStreakCard;
