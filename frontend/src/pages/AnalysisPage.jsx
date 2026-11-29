import { useState, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { coursesStore } from "@/lib/coursesStore";
import { toast } from "sonner";
import {
  TrendingUp,
  BookOpen,
  GraduationCap,
  CheckCircle2,
  BarChart3,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

const ENROLLED_KEY = "amrita_enrolled_courses";

const AnalysisPage = () => {
  const { user } = useAuth();
  const studentName =
    user?.name ||
    user?.user_metadata?.full_name ||
    (user?.email ? user.email.split("@")[0] : "Student");

  // Fetch real statistics from server
  const { data: statsData } = useQuery({
    queryKey: ["app-stats"],
    queryFn: () => api.getStats(),
    staleTime: 60 * 1000,
  });
  const stats = statsData?.data || { totalNotes: 0, totalExamPapers: 0, totalDownloads: 0 };

  // Fetch real courses from coursesStore
  const allCourses = useMemo(() => coursesStore.getCourses(), []);

  // Real enrolled courses from localStorage
  const [enrolledCourses, setEnrolledCourses] = useState(() => {
    try {
      const raw = localStorage.getItem(ENROLLED_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const handleEnrollToggle = (course) => {
    const isEnrolled = enrolledCourses.some((c) => c.id === course.id);
    let updated;
    if (isEnrolled) {
      updated = enrolledCourses.filter((c) => c.id !== course.id);
      toast.info(`Removed ${course.title} from enrolled courses`);
    } else {
      updated = [
        ...enrolledCourses,
        {
          id: course.id,
          title: course.title,
          dept: course.dept,
          code: course.code,
          modules: course.modules,
          enrolledAt: new Date().toISOString(),
        },
      ];
      toast.success(`Enrolled in ${course.title}`);
    }
    setEnrolledCourses(updated);
    localStorage.setItem(ENROLLED_KEY, JSON.stringify(updated));
  };

  // Real department distribution computed dynamically
  const departmentCounts = useMemo(() => {
    const counts = {};
    allCourses.forEach((c) => {
      counts[c.dept] = (counts[c.dept] || 0) + 1;
    });
    return Object.entries(counts).map(([name, count]) => ({
      name: name.replace("Engineering", "Eng."),
      count,
      percentage: Math.round((count / (allCourses.length || 1)) * 100),
    }));
  }, [allCourses]);

  const recommendedCourses = useMemo(() => {
    return allCourses.slice(0, 3);
  }, [allCourses]);

  const statCards = [
    {
      title: "CURRICULUM COURSES",
      value: `${allCourses.length} Available`,
      subtext: "Across engineering disciplines",
      icon: BookOpen,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      title: "NOTES REPOSITORY",
      value: `${stats.totalNotes || 0} Docs`,
      subtext:
        stats.totalNotes > 0
          ? "Published lecture materials"
          : "Verified notes across branches",
      icon: GraduationCap,
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      title: "EXAM PAPERS",
      value: `${stats.totalExamPapers || 0} Papers`,
      subtext:
        stats.totalExamPapers > 0
          ? "Mid & semester question papers"
          : "Previous year question archives",
      icon: CheckCircle2,
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-500/10",
    },
    {
      title: "RESOURCE DOWNLOADS",
      value: `${stats.totalDownloads || 0}`,
      subtext:
        stats.totalDownloads > 0
          ? "Downloaded by students"
          : "Total learning resource downloads",
      icon: TrendingUp,
      color: "text-purple-600 dark:text-purple-400",
      bg: "bg-purple-500/10",
    },
  ];

  return (
    <div className="min-h-full py-8 px-4 md:px-8 max-w-7xl mx-auto space-y-6">
      {/* ================= HERO WELCOME ================= */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="rounded-2xl border border-border/80 bg-card p-6 md:p-8 shadow-xs relative overflow-hidden"
      >
        <div className="relative z-10 max-w-2xl space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Welcome back, {studentName}
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Track your semester courses, explore curriculum modules, and monitor your academic resources.
          </p>
          <div className="pt-2 flex flex-wrap gap-2.5">
            <Link to="/courses">
              <Button size="sm" className="bg-hero-gradient text-white text-xs font-semibold">
                Browse Courses
              </Button>
            </Link>
            <Link to="/browse">
              <Button size="sm" variant="outline" className="text-xs">
                Browse Notes
              </Button>
            </Link>
          </div>
        </div>
      </motion.div>

      {/* ================= 4 STAT METRICS ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.05 }}
            className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs flex items-start justify-between"
          >
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {card.title}
              </span>
              <p className="text-2xl font-bold text-foreground font-display">
                {card.value}
              </p>
              <p className="text-[11px] text-muted-foreground">{card.subtext}</p>
            </div>
            <div className={`p-2.5 rounded-xl ${card.bg} ${card.color}`}>
              <card.icon className="h-5 w-5" />
            </div>
          </motion.div>
        ))}
      </div>

      {/* ================= TWO COLUMN LAYOUT: COURSES & ACTIVITY ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Courses in Progress + Curriculum Distribution (lg:col-span-8) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Courses in Progress Card */}
          <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-foreground">
                  Courses in Progress
                </h2>
                <p className="text-xs text-muted-foreground">
                  Your active semester courses and learning tracks.
                </p>
              </div>
            </div>

            {enrolledCourses.length > 0 ? (
              <div className="space-y-3.5 divide-y divide-border/60">
                {enrolledCourses.map((c, idx) => (
                  <div key={c.id} className={idx > 0 ? "pt-3.5" : ""}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            {c.code || "COURSE"}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-medium">
                            {c.modules || 5} modules
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-foreground">
                          {c.title}
                        </h3>
                        <p className="text-[11px] text-muted-foreground">
                          {c.dept}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Link to="/courses">
                          <Button size="sm" variant="outline" className="text-xs h-8">
                            Study Modules
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEnrollToggle(c)}
                          className="text-xs text-muted-foreground hover:text-destructive h-8 px-2"
                        >
                          Drop
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border/80 p-8 text-center space-y-3">
                <div className="mx-auto w-12 h-12 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground">
                  <BookOpen className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-foreground">
                    No Courses Enrolled Yet
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                    You haven&apos;t enrolled in any curriculum courses. Browse our subjects to start learning and track your milestones.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Department Curriculum Breakdown (Real data from coursesStore) */}
          <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-foreground">
                  Curriculum Distribution
                </h2>
                <p className="text-xs text-muted-foreground">
                  Available subjects and modules mapped across engineering departments.
                </p>
              </div>
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                <BarChart3 className="h-3.5 w-3.5 text-primary" /> {departmentCounts.length} Departments
              </span>
            </div>

            <div className="space-y-3.5 pt-2">
              {departmentCounts.map((dept) => (
                <div key={dept.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{dept.name}</span>
                    <span className="text-muted-foreground font-semibold">
                      {dept.count} {dept.count === 1 ? "Course" : "Courses"} ({dept.percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${dept.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Recommended Courses & Learning Goal (lg:col-span-4) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Recommended Courses Card */}
          <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-foreground">
                  Recommended Courses
                </h3>
                <p className="text-xs text-muted-foreground">
                  Curriculum & semester picks
                </p>
              </div>
              <Link to="/courses">
                <Button variant="ghost" size="sm" className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold p-0 h-auto hover:bg-transparent">
                  View All
                </Button>
              </Link>
            </div>

            <div className="space-y-3">
              {recommendedCourses.map((course) => {
                const isEnrolled = enrolledCourses.some((c) => c.id === course.id);
                return (
                  <div
                    key={course.id}
                    className="group rounded-xl border border-border/70 p-3.5 bg-muted/20 hover:bg-muted/40 hover:border-emerald-500/30 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          {course.code}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-medium">
                          {course.modules} Modules
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-foreground truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                        {course.title}
                      </h4>
                      <p className="text-[11px] text-muted-foreground truncate">{course.dept}</p>
                    </div>
                    <Button
                      size="sm"
                      variant={isEnrolled ? "outline" : "default"}
                      onClick={() => handleEnrollToggle(course)}
                      className={`h-8 px-2.5 text-xs font-semibold shrink-0 ${
                        !isEnrolled ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""
                      }`}
                    >
                      {isEnrolled ? "Enrolled" : "Enroll"}
                    </Button>
                  </div>
                );
              })}
            </div>

            <Link to="/courses" className="block pt-1">
              <Button variant="outline" size="sm" className="w-full text-xs font-semibold gap-1.5 border-dashed border-border/80 hover:border-emerald-500/50">
                <BookOpen className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Explore All Courses
              </Button>
            </Link>
          </div>

          {/* Semester Course Milestones */}
          <div className="rounded-2xl border border-emerald-200/70 dark:border-emerald-800/40 bg-emerald-50/60 dark:bg-emerald-950/20 p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5" />
                Course Milestones
              </span>
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                {enrolledCourses.length} / {allCourses.length} Enrolled
              </span>
            </div>
            <h4 className="text-sm font-bold text-foreground">
              {enrolledCourses.length > 0
                ? "Active Learning Track"
                : "No Active Courses"}
            </h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {enrolledCourses.length > 0
                ? `You are currently enrolled in ${enrolledCourses.length} course${enrolledCourses.length > 1 ? "s" : ""}. Track your modules to complete your semester goals.`
                : "Enroll in department courses to track your curriculum milestones and progress here."}
            </p>
            <div className="w-full bg-emerald-200/50 dark:bg-emerald-900/40 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-emerald-600 h-1.5 rounded-full transition-all duration-500"
                style={{
                  width: `${
                    allCourses.length > 0
                      ? Math.round((enrolledCourses.length / allCourses.length) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalysisPage;
