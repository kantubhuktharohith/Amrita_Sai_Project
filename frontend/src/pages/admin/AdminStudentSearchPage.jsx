import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api, getGenericErrorMessage } from "@/lib/api";
import { DEPARTMENTS } from "@/data/academicConstants";
import {
  Bot,
  Loader2,
  Search,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import { toast } from "sonner";

const STUDENTS_PER_PAGE = 100;

const AdminStudentSearchPage = () => {
  const {
    trackedStudents,
    studentsLoading,
    globalAiEnabled = true,
    yearAiEnabled = { 1: true, 2: true, 3: true, 4: true },
    setDeleteConfirm,
  } = useOutletContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [togglingAiUserId, setTogglingAiUserId] = useState(null);

  const [studentSearch, setStudentSearch] = useState("");
  const [studentDeptFilter, setStudentDeptFilter] = useState("all");
  const [studentYearFilter, setStudentYearFilter] = useState("all");
  const [studentSourceFilter, setStudentSourceFilter] = useState("all");
  const [studentPage, setStudentPage] = useState(1);

  const filteredStudents = trackedStudents.filter((s) => {
    const query = studentSearch.trim().toLowerCase();
    const matchesSearch =
      !query ||
      (s.roll_number || "").toLowerCase().includes(query) ||
      (s.full_name || "").toLowerCase().includes(query) ||
      (s.email || "").toLowerCase().includes(query) ||
      (s.phone_number || "").toLowerCase().includes(query) ||
      (s.department || "").toLowerCase().includes(query) ||
      (s.year ? `year ${s.year}` : "").includes(query) ||
      (s.bio || "").toLowerCase().includes(query) ||
      (s.github_url || "").toLowerCase().includes(query) ||
      (s.linkedin_url || "").toLowerCase().includes(query) ||
      (s.twitter_url || "").toLowerCase().includes(query) ||
      (s.website_url || "").toLowerCase().includes(query) ||
      (Array.isArray(s.skills) &&
        s.skills.some((sk) => String(sk).toLowerCase().includes(query))) ||
      (Array.isArray(s.enrolled_courses) &&
        s.enrolled_courses.some((c) =>
          String(c).toLowerCase().includes(query),
        ));

    const matchesDept =
      studentDeptFilter === "all" || s.department === studentDeptFilter;

    const matchesYear =
      studentYearFilter === "all" || String(s.year || "") === studentYearFilter;

    const matchesSource =
      studentSourceFilter === "all" ||
      (studentSourceFilter === "profile" && s.source !== "directory") ||
      (studentSourceFilter === "directory" && s.source === "directory");

    return matchesSearch && matchesDept && matchesYear && matchesSource;
  });

  const hasStudentFilters =
    studentSearch.trim() !== "" ||
    studentDeptFilter !== "all" ||
    studentYearFilter !== "all" ||
    studentSourceFilter !== "all";

  useEffect(() => {
    setStudentPage(1);
  }, [
    studentSearch,
    studentDeptFilter,
    studentYearFilter,
    studentSourceFilter,
  ]);

  const totalStudentPages = Math.max(
    1,
    Math.ceil(filteredStudents.length / STUDENTS_PER_PAGE),
  );
  const safeStudentPage = Math.min(studentPage, totalStudentPages);
  const studentStartIndex = (safeStudentPage - 1) * STUDENTS_PER_PAGE;
  const paginatedStudents = filteredStudents.slice(
    studentStartIndex,
    studentStartIndex + STUDENTS_PER_PAGE,
  );

  const handleDeleteStudent = async (studentId) => {
    try {
      await api.admin.deleteStudent(studentId);
      queryClient.invalidateQueries({ queryKey: ["admin-all-students"] });
      queryClient.invalidateQueries({ queryKey: ["admin-student-tracking"] });
      toast.success("Student deleted successfully.");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    }
  };

  const handleToggleStudentAi = async (student) => {
    if (!student?.user_id) return;
    const currentEnabled = student.ai_enabled !== false;
    const nextEnabled = !currentEnabled;
    setTogglingAiUserId(student.user_id);
    try {
      const res = await api.admin.updateStudentAiAccess(
        student.user_id,
        nextEnabled,
      );
      const updatedValue = res?.data?.aiEnabled ?? nextEnabled;
      queryClient.setQueryData(["admin-student-tracking"], (old = []) =>
        Array.isArray(old)
          ? old.map((row) =>
              row.user_id === student.user_id
                ? { ...row, ai_enabled: updatedValue }
                : row,
            )
          : old,
      );
      toast.success(
        res?.message ||
          `AI access turned ${updatedValue ? "ON" : "OFF"} for ${student.full_name || student.email || "student"}.`,
      );
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setTogglingAiUserId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">
            Student Search &amp; Tracking
          </h2>
          <p className="text-xs text-muted-foreground">
            Students appear here automatically after signing up with Google or college email.
          </p>
        </div>
      </div>

      {/* Student Search & Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            placeholder="Search by name or roll no"
            value={studentSearch}
            onChange={(e) => setStudentSearch(e.target.value)}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pl-9 pr-9 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
          {studentSearch && (
            <button
              type="button"
              onClick={() => setStudentSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <select
          value={studentDeptFilter}
          onChange={(e) => setStudentDeptFilter(e.target.value)}
          aria-label="Filter by department"
          className="flex h-10 w-full md:w-[210px] rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          <option value="all">All Departments</option>
          {DEPARTMENTS.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>

        <select
          value={studentYearFilter}
          onChange={(e) => setStudentYearFilter(e.target.value)}
          aria-label="Filter by year"
          className="flex h-10 w-full md:w-[130px] rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          <option value="all">All Years</option>
          <option value="1">Year 1</option>
          <option value="2">Year 2</option>
          <option value="3">Year 3</option>
          <option value="4">Year 4</option>
        </select>

        <select
          value={studentSourceFilter}
          onChange={(e) => setStudentSourceFilter(e.target.value)}
          aria-label="Filter by source"
          className="flex h-10 w-full md:w-[160px] rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          <option value="all">All Students</option>
          <option value="profile">Registered Profiles</option>
          <option value="directory">Directory Only</option>
        </select>
      </div>

      {hasStudentFilters && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Showing {filteredStudents.length} of {trackedStudents.length} students
          </span>
          <button
            type="button"
            onClick={() => {
              setStudentSearch("");
              setStudentDeptFilter("all");
              setStudentYearFilter("all");
              setStudentSourceFilter("all");
            }}
            className="text-primary hover:underline font-medium"
          >
            Clear filters
          </button>
        </div>
      )}

      {studentsLoading ? (
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
      ) : (
        <div className="space-y-6">
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b transition-colors hover:bg-muted/50">
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Student
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Department &amp; Year
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Skills &amp; Bio
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Profile Inputs
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Performance
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    AI Access
                  </th>
                  <th className="h-12 px-4 align-middle font-medium text-muted-foreground text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr className="border-b transition-colors hover:bg-muted/50">
                    <td colSpan={7} className="p-4 align-middle text-center py-8 text-muted-foreground">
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
                        onClick={() => navigate(studentDetailUrl)}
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
                          <div className="truncate">
                            {s.department || "—"}
                          </div>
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
                              onClick={() => handleToggleStudentAi(s)}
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
                              onClick={() => navigate(studentDetailUrl)}
                            >
                              Profile &amp; Track
                            </button>
                            {s.student_id && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteConfirm({
                                    title: s.roll_number
                                      ? `Delete "${s.full_name}" (${s.roll_number})?`
                                      : `Delete "${s.full_name || s.email}"?`,
                                    description:
                                      "This will remove this student account and profile from Student Search.",
                                    destructive: true,
                                    onConfirm: () =>
                                      handleDeleteStudent(s.student_id),
                                  })
                                }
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
          {filteredStudents.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>
                Showing {studentStartIndex + 1}–
                {Math.min(
                  studentStartIndex + STUDENTS_PER_PAGE,
                  filteredStudents.length,
                )}{" "}
                of {filteredStudents.length} students
                {hasStudentFilters
                  ? ` (filtered from ${trackedStudents.length})`
                  : ""}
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
                      setStudentPage((p) =>
                        Math.min(totalStudentPages, p + 1),
                      )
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
      )}
    </div>
  );
};

export default AdminStudentSearchPage;
