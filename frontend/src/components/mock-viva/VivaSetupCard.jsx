import { Mic, Loader2, Play } from "lucide-react";
import { YEARS, SEMESTERS } from "@/data/academicConstants";

const VivaSetupCard = ({
  loadingBank,
  bankCount,
  branchOptions,
  selectedBranch,
  onBranchChange,
  profileYear,
  selectedYear,
  onYearChange,
  selectedSemester,
  onSemesterChange,
  subjectNames,
  selectedSubject,
  onSubjectChange,
  isSelectionComplete,
  matchingCount,
  displayCount,
  sessionLoading,
  onStartSession,
}) => (
  <div className="min-h-full py-10 px-4 md:px-8 max-w-2xl mx-auto">
    <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-xs space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
          Mock Lab Viva
        </h1>
        <p className="text-sm text-muted-foreground">
          Select your department, year, semester, and subject to start the
          viva. Answers are shown after you finish.
        </p>
      </div>

      {loadingBank ? (
        <div className="py-10 text-center space-y-2">
          <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
          <p className="text-xs text-muted-foreground">Loading viva setup...</p>
        </div>
      ) : bankCount === 0 ? (
        <div className="py-10 text-center space-y-2 rounded-xl border border-dashed border-border bg-muted/20 px-4">
          <Mic className="h-8 w-8 text-muted-foreground/70 mx-auto" />
          <p className="text-sm font-medium text-foreground">
            No viva labs available yet
          </p>
          <p className="text-xs text-muted-foreground">
            Once your admin creates a lab and uploads viva questions, its
            subject will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Department
            </label>
            <select
              value={selectedBranch}
              onChange={(e) => onBranchChange(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {branchOptions.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground flex items-center justify-between gap-2">
                <span>Year</span>
                {profileYear && (
                  <span className="text-[11px] font-normal text-muted-foreground">
                    From profile
                  </span>
                )}
              </label>
              <select
                value={profileYear || selectedYear}
                disabled={Boolean(profileYear)}
                onChange={(e) => onYearChange(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-75 disabled:cursor-not-allowed"
              >
                {!profileYear && <option value="All">Select Year</option>}
                {YEARS.map((y) => (
                  <option key={y} value={String(y)}>
                    Year {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">
                Semester
              </label>
              <select
                value={selectedSemester}
                onChange={(e) => onSemesterChange(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="All">Select Semester</option>
                {SEMESTERS.map((s) => (
                  <option key={s} value={String(s)}>
                    Semester {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Subject
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => onSubjectChange(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {subjectNames.map((subj) => (
                <option key={subj} value={subj}>
                  {subj === "All" ? "Select Subject" : subj}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground">
              {!isSelectionComplete ? (
                <>Select Department, Year, Semester, and Subject to start.</>
              ) : matchingCount > 0 ? (
                <>
                  <strong className="text-foreground">{displayCount}</strong>{" "}
                  question{displayCount === 1 ? "" : "s"} per viva (
                  {matchingCount} in pool)
                </>
              ) : profileYear ? (
                <>No viva labs available for Year {profileYear} yet.</>
              ) : (
                <>No matching viva questions found.</>
              )}
            </span>

            <button
              type="button"
              disabled={sessionLoading || !isSelectionComplete || matchingCount === 0}
              onClick={onStartSession}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-hero-gradient text-white text-sm font-semibold h-11 px-6 shadow-sm hover:opacity-95 disabled:opacity-50 transition-opacity"
            >
              {sessionLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              Start Viva
            </button>
          </div>
        </div>
      )}
    </div>
  </div>
);

export default VivaSetupCard;
