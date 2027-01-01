import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api, getGenericErrorMessage } from "@/lib/api";
import { DEPARTMENTS } from "@/data/academicConstants";
import { StudentSearchTable } from "@/components/admin/StudentSearchTable";
import { Loader2, Search, X } from "lucide-react";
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
    const nextEnabled = !(student.ai_enabled !== false);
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
            Students appear here automatically after signing up with Google or
            college email.
          </p>
        </div>
      </div>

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
            Showing {filteredStudents.length} of {trackedStudents.length}{" "}
            students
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
        <StudentSearchTable
          paginatedStudents={paginatedStudents}
          filteredCount={filteredStudents.length}
          totalCount={trackedStudents.length}
          hasStudentFilters={hasStudentFilters}
          studentStartIndex={studentStartIndex}
          studentsPerPage={STUDENTS_PER_PAGE}
          safeStudentPage={safeStudentPage}
          totalStudentPages={totalStudentPages}
          setStudentPage={setStudentPage}
          globalAiEnabled={globalAiEnabled}
          yearAiEnabled={yearAiEnabled}
          togglingAiUserId={togglingAiUserId}
          onToggleStudentAi={handleToggleStudentAi}
          onOpenDetail={(url) => navigate(url)}
          onDeleteStudent={(s) =>
            setDeleteConfirm({
              title: s.roll_number
                ? `Delete "${s.full_name}" (${s.roll_number})?`
                : `Delete "${s.full_name || s.email}"?`,
              description:
                "This will remove this student account and profile from Student Search.",
              destructive: true,
              onConfirm: () => handleDeleteStudent(s.student_id),
            })
          }
        />
      )}
    </div>
  );
};

export default AdminStudentSearchPage;
