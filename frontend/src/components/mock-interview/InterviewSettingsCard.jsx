import { Loader2 } from "lucide-react";
import {
  TARGET_ROLES,
  INTERVIEW_TYPES,
  DIFFICULTIES,
} from "@/lib/mockInterviewUtils";

const SELECT_CLS =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

export function InterviewSettingsCard({
  resume,
  config,
  updateConfig,
  onDetectRoles,
  isStarting,
  isParsingFile,
  hasResume,
}) {
  const {
    targetRole,
    customRole,
    suggestedRoles,
    isSuggestingRoles,
    interviewType,
    difficulty,
    questionCount,
  } = config;

  return (
    <div className="lg:col-span-2 rounded-xl border bg-card p-5 shadow-card space-y-4 flex flex-col justify-between">
      <div className="space-y-4">
        <h2 className="font-display font-semibold text-base text-foreground">
          2. Interview Settings
        </h2>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold leading-none">
              Target Role
            </label>
            {(resume.text.trim().length >= 30 || resume.imageBase64) && (
              <button
                type="button"
                disabled={isSuggestingRoles}
                onClick={onDetectRoles}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline disabled:opacity-60"
              >
                {isSuggestingRoles ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" /> Detecting
                    roles...
                  </>
                ) : (
                  "Detect from resume"
                )}
              </button>
            )}
          </div>
          <select
            value={targetRole}
            onChange={(e) => updateConfig({ targetRole: e.target.value })}
            className={SELECT_CLS}
          >
            {suggestedRoles.length > 0 && (
              <optgroup label="Recommended from Resume">
                {suggestedRoles.map((role) => (
                  <option key={`rec-${role}`} value={role}>
                    {role}
                  </option>
                ))}
              </optgroup>
            )}
            {suggestedRoles.length > 0 ? (
              <optgroup label="Standard Roles">
                {TARGET_ROLES.filter(
                  (role) => !suggestedRoles.includes(role),
                ).map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </optgroup>
            ) : (
              TARGET_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))
            )}
            <option value="__custom__">Custom Role...</option>
          </select>
          {suggestedRoles.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] font-medium text-muted-foreground">
                Resume matches:
              </span>
              {suggestedRoles.map((role) => (
                <button
                  key={`chip-${role}`}
                  type="button"
                  onClick={() => updateConfig({ targetRole: role })}
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium border transition-colors ${
                    targetRole === role
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted/50 text-muted-foreground border-border hover:border-primary/50 hover:text-foreground"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          )}
          {targetRole === "__custom__" && (
            <input
              value={customRole}
              onChange={(e) => updateConfig({ customRole: e.target.value })}
              placeholder="e.g. React Native Developer"
              className={`${SELECT_CLS} mt-1.5 placeholder:text-muted-foreground`}
            />
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold leading-none">
            Interview Focus
          </label>
          <select
            value={interviewType}
            onChange={(e) => updateConfig({ interviewType: e.target.value })}
            className={SELECT_CLS}
          >
            {INTERVIEW_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold leading-none">
              Difficulty
            </label>
            <select
              value={difficulty}
              onChange={(e) => updateConfig({ difficulty: e.target.value })}
              className={SELECT_CLS}
            >
              {DIFFICULTIES.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold leading-none">
              Questions
            </label>
            <select
              value={questionCount}
              onChange={(e) => updateConfig({ questionCount: e.target.value })}
              className={SELECT_CLS}
            >
              {["3", "5", "8"].map((n) => (
                <option key={n} value={n}>
                  {n} Questions
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={isStarting || isParsingFile || !hasResume}
        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-xs sm:text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 bg-primary hover:bg-primary/90 px-4 py-2 w-full bg-hero-gradient text-white h-10 mt-4"
      >
        {isStarting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Analyzing Resume &
            Preparing...
          </>
        ) : (
          "Start AI Mock Interview"
        )}
      </button>
    </div>
  );
}
