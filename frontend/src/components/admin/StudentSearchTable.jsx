import { Bot, Loader2, Trash2, TrendingUp } from "lucide-react";

const TABLE_HEADERS = [
  { label: "Student", align: "text-left" },
  { label: "Department & Year", align: "text-left" },
  { label: "Skills & Bio", align: "text-left" },
  { label: "Profile Inputs", align: "text-left" },
  { label: "Performance", align: "text-left" },
  { label: "AI Access", align: "text-left" },
  { label: "Actions", align: "text-right" },
];

export function StudentSearchTable({
  paginatedStudents,
  filteredCount,
  totalCount,
  hasStudentFilters,
  studentStartIndex,
  studentsPerPage,
  safeStudentPage,
  totalStudentPages,
  setStudentPage,
  globalAiEnabled,
  yearAiEnabled,
  togglingAiUserId,
  onToggleStudentAi,
  onOpenDetail,
  onDeleteStudent,
}) {
  return (
    <div className="space-y-6">
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b transition-colors hover:bg-muted/50">
              {TABLE_HEADERS.map((h) => (
                <th
                  key={h.label}
                  className={`h-12 px-4 align-middle font-medium text-muted-foreground ${h.align}`}
                >
                  {h.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredCount === 0 ? (
              <tr className="border-b transition-colors hover:bg-muted/50">
                <td
                  colSpan={7}
                  className="p-4 align-middle text-center py-8 text-muted-foreground"
                >
                  {hasStudentFilters
                    ? "No students match your search criteria."
                    : "No student profiles found yet. Students appear here automatically when they sign up with Google or college email."}
                </td>
              </tr>
            ) : (
              paginatedStudents.map((s) => {
                const studentDetailUrl = `/admin/students/${encodeURIComponent(s.id)}`;
                const initials = (s.full_name || "ST")
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2);
                return (
                  <tr
                    key={s.id}
                    onClick={() => onOpenDetail(studentDetailUrl)}
                    className="border-b cursor-pointer transition-colors hover:bg-muted/40"
                  >
                    <td className="p-4 align-middle">
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <div className="relative flex shrink-0 overflow-hidden rounded-full h-9 w-9 border">
                          {s.avatar_url ? (
                            <img
                              src={s.avatar_url}
                              alt={s.full_name || "Student"}
                              width={36}
                              height={36}
                              loading="lazy"
                              decoding="async"
                              className="aspect-square h-full w-full object-cover"
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center rounded-full text-xs font-semibold bg-primary/10 text-primary">
                              {initials}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium truncate">
                            {s.full_name || "—"}
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">
                            {s.roll_number ? (
                              <span className="font-mono text-primary mr-1.5">
                                {s.roll_number}
                              </span>
                            ) : null}
                            {s.email ||
                              (s.source === "directory"
                                ? "Directory record"
                                : "Registered user")}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 align-middle text-sm max-w-[200px]">
                      <div className="truncate">{s.department || "—"}</div>
                      <div className="text-xs text-muted-foreground">
                        {s.year ? `Year ${s.year}` : "Year not set"}
                      </div>
                    </td>
                    <td className="p-4 align-middle max-w-[240px]">
                      {Array.isArray(s.skills) && s.skills.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {s.skills.slice(0, 3).map((skill) => (
                            <span
                              key={skill}
                              className="inline-flex rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium"
                            >
                              {skill}
                            </span>
                          ))}
                          {s.skills.length > 3 && (
                            <span className="text-[11px] text-muted-foreground">
                              +{s.skills.length - 3}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground truncate block">
                          {s.bio || "—"}
                        </span>
                      )}
                    </td>
                    <td className="p-4 align-middle whitespace-nowrap">
                      <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 transition-colors text-foreground text-xs font-medium">
                        {s.tracking?.profileCompletion ?? 0}% (
                        {s.tracking?.completedFieldsCount ?? 0}/
                        {s.tracking?.totalFieldsCount ?? 10})
                      </span>
                    </td>
                    <td className="p-4 align-middle whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <TrendingUp className="h-3.5 w-3.5 text-primary" />
                        <span className="font-semibold text-sm tabular-nums">
                          {s.tracking?.performanceScore ?? 0}/100
                        </span>
                        <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold transition-colors border-transparent bg-secondary text-secondary-foreground text-[10px]">
                          {s.tracking?.performanceTier || "Needs Attention"}
                        </span>
                      </div>
                    </td>
                    <td
                      className="p-4 align-middle whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {s.user_id ? (
                        <button
                          type="button"
                          onClick={() => onToggleStudentAi(s)}
                          disabled={togglingAiUserId === s.user_id}
                          title={
                            !globalAiEnabled
                              ? "Global AI is currently OFF. Individual setting is saved for when Global AI is turned back ON."
                              : s.year && yearAiEnabled[s.year] === false
                                ? `Year ${s.year} AI is currently OFF. Individual setting is saved for when Year ${s.year} is turned back ON.`
                                : `Click to turn AI access ${s.ai_enabled !== false ? "OFF" : "ON"} for this student`
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                            s.ai_enabled !== false
                              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                              : "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20"
                          }`}
                        >
                          {togglingAiUserId === s.user_id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Bot className="h-3 w-3" />
                          )}
                          <span>{s.ai_enabled !== false ? "ON" : "OFF"}</span>
                        </button>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td
                      className="p-4 align-middle text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground rounded-md h-7 text-xs px-2.5"
                          onClick={() => onOpenDetail(studentDetailUrl)}
                        >
                          Profile &amp; Track
                        </button>
                        {s.student_id && (
                          <button
                            type="button"
                            onClick={() => onDeleteStudent(s)}
                            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-8 w-8 text-destructive hover:bg-destructive/10"
                            title="Delete Student"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {filteredCount > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>
            Showing {studentStartIndex + 1}–
            {Math.min(studentStartIndex + studentsPerPage, filteredCount)} of{" "}
            {filteredCount} students
            {hasStudentFilters ? ` (filtered from ${totalCount})` : ""}
          </span>
          {totalStudentPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStudentPage((p) => Math.max(1, p - 1))}
                disabled={safeStudentPage <= 1}
                className="inline-flex items-center justify-center rounded-md border border-input bg-background px-3 h-8 text-xs font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
              >
                Previous
              </button>
              <span className="font-medium text-foreground tabular-nums">
                Page {safeStudentPage} of {totalStudentPages}
              </span>
              <button
                type="button"
                onClick={() =>
                  setStudentPage((p) => Math.min(totalStudentPages, p + 1))
                }
                disabled={safeStudentPage >= totalStudentPages}
                className="inline-flex items-center justify-center rounded-md border border-input bg-background px-3 h-8 text-xs font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
