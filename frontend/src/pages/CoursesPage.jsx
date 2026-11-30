import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  GraduationCap,
  ArrowRight,
  Search,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { coursesStore } from "@/lib/coursesStore";
import { fetchNotesWithProfiles, fetchExamPapersWithProfiles } from "@/lib/noteQueries";
import { DEPARTMENTS } from "@/data/academicConstants";

const departments = ["All Departments", ...DEPARTMENTS];

const CoursesPage = () => {
  const [selectedDept, setSelectedDept] = useState("All Departments");
  const [search, setSearch] = useState("");

  const { data: notes = [], isLoading: notesLoading } = useQuery({
    queryKey: ["notes"],
    queryFn: () => fetchNotesWithProfiles({ status: "approved" }),
  });

  const { data: papers = [], isLoading: papersLoading } = useQuery({
    queryKey: ["exam-papers"],
    queryFn: () => fetchExamPapersWithProfiles({ status: "approved" }),
  });

  const { data: dbCourses = [], isLoading: dbCoursesLoading } = useQuery({
    queryKey: ["database-courses"],
    queryFn: () => coursesStore.fetchCourses(),
    initialData: () => coursesStore.getCourses(),
  });

  const allCourses = useMemo(() => {
    // 1. Courses stored in database
    const customCourses = dbCourses && dbCourses.length > 0 ? dbCourses : coursesStore.getCourses();
    const existingTitles = new Set(
      customCourses.map((c) => c.title.toLowerCase().trim())
    );

    // 2. Real courses mapped dynamically from approved study notes & exam papers
    const realCourseMap = new Map();

    const processItem = (item) => {
      const subject = item.subject?.trim();
      if (!subject) return;

      const key = subject.toLowerCase();
      if (existingTitles.has(key)) return;

      if (!realCourseMap.has(key)) {
        // Generate an appropriate acronym course code e.g. CS301 / DAA201
        const words = subject
          .replace(/[^a-zA-Z0-9\s]/g, "")
          .split(/\s+/)
          .filter(Boolean);
        const codePrefix =
          words.length === 1
            ? words[0].slice(0, 4).toUpperCase()
            : words
                .map((w) => w[0])
                .join("")
                .toUpperCase()
                .slice(0, 4);
        const sem = item.semester || 1;
        const code = `${codePrefix || "SUB"}${sem}01`;

        realCourseMap.set(key, {
          id: `real-${key.replace(/[^a-z0-9]+/g, "-")}`,
          title: subject,
          dept: item.department || "General / All Branches",
          code,
          semester: sem,
          level: sem >= 5 ? "Advanced Course" : "Core Course",
          modules: 1,
          description:
            item.description ||
            `Curriculum courses, lecture notes, and question banks for ${subject}.`,
          topics: [subject, item.department || "Curriculum"].filter(Boolean),
        });
      } else {
        const existing = realCourseMap.get(key);
        existing.modules += 1;
        if (
          item.title &&
          !existing.topics.includes(item.title) &&
          existing.topics.length < 4
        ) {
          existing.topics.push(item.title);
        }
      }
    };

    notes.forEach(processItem);
    papers.forEach(processItem);

    return [...customCourses, ...Array.from(realCourseMap.values())];
  }, [notes, papers]);

  const filteredCourses = allCourses.filter((course) => {
    const matchesDept =
      selectedDept === "All Departments" || course.dept === selectedDept;
    const matchesSearch =
      search === "" ||
      course.title.toLowerCase().includes(search.toLowerCase()) ||
      (course.code && course.code.toLowerCase().includes(search.toLowerCase())) ||
      (course.dept && course.dept.toLowerCase().includes(search.toLowerCase()));
    return matchesDept && matchesSearch;
  });

  const isLoading = (notesLoading || papersLoading || dbCoursesLoading) && allCourses.length === 0;

  return (
    <div className="min-h-full py-8 px-4 md:px-8 max-w-7xl mx-auto space-y-6">

      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Courses & Study Modules
          </h1>

      {/* ================= FILTERS & SEARCH ================= */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Department Pills */}
        <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
          {departments.map((dept) => (
            <button
              key={dept}
              onClick={() => setSelectedDept(dept)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                selectedDept === dept
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-card border border-border/70 text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              {dept === "All Departments" ? "All Courses" : dept.replace("Engineering", "Eng.")}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search course title or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-xs bg-card"
          />
        </div>
      </div>

      {/* ================= LOADING STATE ================= */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-xs text-muted-foreground">Loading academic courses...</p>
        </div>
      ) : (
        /* ================= COURSE CARDS GRID ================= */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCourses.map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.04 }}
              className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs flex flex-col justify-between hover:shadow-md hover:border-emerald-300 transition-all duration-200"
            >
              <div className="space-y-3">
                {/* Badge & Code */}
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 px-2 py-0.5 rounded-md">
                    {c.semester ? `Sem ${c.semester}` : "All Sem"} {c.code ? `• ${c.code}` : ""}
                  </span>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {c.modules || 1} {c.modules === 1 ? "Module" : "Modules"}
                  </span>
                </div>

                {/* Title & Description */}
                <div>
                  <h3 className="font-display text-base font-bold text-foreground leading-tight">
                    {c.title}
                  </h3>
                  <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
                    {c.dept}
                  </p>
                  <p className="text-xs text-muted-foreground/90 mt-2 leading-relaxed">
                    {c.description}
                  </p>
                </div>

                {/* Topics chips */}
                {c.topics && c.topics.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {c.topics.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-[10px] text-muted-foreground font-medium"
                      >
                        <CheckCircle2 className="h-2.5 w-2.5 text-primary" />
                        <span>{t}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="pt-5 mt-4 border-t border-border/60 flex items-center justify-between gap-2">
                <Link
                  to={`/browse?search=${encodeURIComponent(c.title)}`}
                  className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                >
                  <span>Study Notes</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
                <Link
                  to={`/exam-papers?search=${encodeURIComponent(c.title)}`}
                  className="text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  Past Papers
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* ================= EMPTY STATE ================= */}
      {!isLoading && filteredCourses.length === 0 && (
        <div className="py-16 text-center rounded-2xl border border-dashed border-border/70 p-8 space-y-3">
          <BookOpen className="h-10 w-10 text-muted-foreground/40 mx-auto" />
          <h3 className="text-base font-semibold text-foreground">
            {search || selectedDept !== "All Departments"
              ? "No matching courses found"
              : "No courses published yet"}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {search || selectedDept !== "All Departments"
              ? `No courses found matching "${search || selectedDept}". Try adjusting your filters.`
              : "Courses added by administrators or uploaded as study notes will appear here."}
          </p>
          <div className="pt-2 flex items-center justify-center gap-2">
            {search || selectedDept !== "All Departments" ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setSelectedDept("All Departments");
                }}
              >
                Clear Filters
              </Button>
            ) : (
              null
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CoursesPage;
