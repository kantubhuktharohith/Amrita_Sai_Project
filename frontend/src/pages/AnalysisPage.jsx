import { useState, useMemo, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { coursesStore } from "@/lib/coursesStore";
import {
  getAllCourseProgress,
  getCourseProgress,
  enrollInCourse,
  dropCourse,
  getTotalStudySeconds,
  formatStudyHours,
  formatStudyMinutesLabel,
} from "@/lib/courseProgress";
import {
  getInterviewHistory,
  formatInterviewDuration,
} from "@/lib/mockInterviewHistory";
import { getUserNoteDownloads } from "@/lib/noteDownloadHistory";
import DailyStreakCard from "@/components/DailyStreakCard";
import { toast } from "sonner";
import {
  Clock,
  BookOpen,
  GraduationCap,
  Sparkles,
  Play,
  Bot,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

const AnalysisPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const studentName =
    user?.name ||
    user?.user_metadata?.full_name ||
    (user?.email ? user.email.split("@")[0] : "Student");

  const { data: statsData } = useQuery({
    queryKey: ["app-stats"],
    queryFn: () => api.getStats(),
    staleTime: 60 * 1000,
  });
  const stats = statsData?.data || { totalNotes: 0 };

  const { data: dbCourses = [] } = useQuery({
    queryKey: ["database-courses"],
    queryFn: () => coursesStore.fetchCourses(),
    initialData: () => coursesStore.getCourses(),
  });

  const allCourses = useMemo(() => dbCourses || [], [dbCourses]);

  const [progressMap, setProgressMap] = useState(() =>
    getAllCourseProgress(user?.id)
  );
  const [interviewHistory, setInterviewHistory] = useState(() =>
    getInterviewHistory(user?.id)
  );
  const [noteDownloads, setNoteDownloads] = useState(() =>
    getUserNoteDownloads()
  );

  useEffect(() => {
    setProgressMap(getAllCourseProgress(user?.id));
    setInterviewHistory(getInterviewHistory(user?.id));
    setNoteDownloads(getUserNoteDownloads());
  }, [user?.id]);

  const enrolledCourses = useMemo(() => {
    return allCourses
      .filter((c) => progressMap[c.id]?.enrolled)
      .map((c) => ({
        ...c,
        progress: getCourseProgress(user?.id, c.id, c.topics || []),
      }));
  }, [allCourses, progressMap, user?.id]);

  const totalStudySeconds = useMemo(
    () => getTotalStudySeconds(progressMap),
    [progressMap]
  );

  const completedCoursesCount = useMemo(
    () => enrolledCourses.filter((c) => c.progress.completed).length,
    [enrolledCourses]
  );

  const handleEnrollToggle = (course) => {
    if (!user) {
      toast.warning("Please log in to enroll in courses.");
      navigate("/login");
      return;
    }
    const isEnrolled = Boolean(progressMap[course.id]?.enrolled);
    if (isEnrolled) {
      const next = dropCourse(user.id, course.id);
      setProgressMap({ ...next });
      toast.info(`Removed "${course.title}" from enrolled courses`);
    } else {
      const next = enrollInCourse(user.id, course.id);
      setProgressMap({ ...next });
      toast.success(`Enrolled in "${course.title}"`);
    }
  };

  const recommendedCourses = useMemo(() => {
    return allCourses.slice(0, 3);
  }, [allCourses]);

  const averageInterviewScore = useMemo(() => {
    if (interviewHistory.length === 0) return 0;
    const sum = interviewHistory.reduce(
      (acc, item) => acc + (Number(item.overallScore) || 0),
      0
    );
    return Math.round(sum / interviewHistory.length);
  }, [interviewHistory]);

  const latestReadiness = interviewHistory[0]?.readinessLevel || "Ready to start";

  const statCards = [
    {
      title: "FREE COURSES",
      value: `${allCourses.length} Available`,
      subtext: `${enrolledCourses.length} enrolled • ${completedCoursesCount} completed`,
      icon: BookOpen,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      title: "NOTES REPOSITORY",
      value: `${noteDownloads.totalDownloads} Downloaded`,
      subtext: `${stats.totalNotes || 0} available • ${noteDownloads.noteIds.length} unique`,
      icon: GraduationCap,
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      title: "INTERVIEW ANALYSIS",
      value:
        interviewHistory.length > 0
          ? `${averageInterviewScore}/100`
          : "0 Sessions",
      subtext:
        interviewHistory.length > 0
          ? `${interviewHistory.length} completed • ${latestReadiness}`
          : "Practice AI mock interviews",
      icon: Bot,
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-500/10",
    },
    {
      title: "COURSE STUDY TIME",
      value: formatStudyHours(totalStudySeconds),
      subtext:
        totalStudySeconds > 0
          ? formatStudyMinutesLabel(totalStudySeconds)
          : "Time spent watching courses",
      icon: Clock,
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
            Track your enrolled YouTube courses, study hours, and topic completion progress.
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
        {/* Left: Courses in Progress + Curriculum Distribution */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-foreground">
                  Courses in Progress
                </h2>
                <p className="text-xs text-muted-foreground">
                  Your enrolled YouTube courses, completion status, and study hours.
                </p>
              </div>
            </div>

            {enrolledCourses.length > 0 ? (
              <div className="space-y-4 divide-y divide-border/60">
                {enrolledCourses.map((c, idx) => (
                  <div key={c.id} className={idx > 0 ? "pt-4" : ""}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            {c.completed
                              ? "Completed"
                              : `${c.progress.progressPercent}% Complete`}
                          </span>
                          <span className="text-[11px] text-muted-foreground font-medium inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatStudyHours(c.progress.studySeconds)}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-foreground truncate">
                          {c.title}
                        </h3>
                        <p className="text-[11px] text-muted-foreground">
                          {c.provider || c.dept}
                        </p>
                        <div className="h-1.5 w-full max-w-md rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 transition-all duration-300"
                            style={{ width: `${c.progress.progressPercent}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Link to={`/watch/${c.id}`}>
                          <Button size="sm" variant="outline" className="text-xs h-8 gap-1">
                            <Play className="h-3 w-3" />
                            <span>{c.completed ? "Rewatch" : "Continue"}</span>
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
                    Enroll in any free YouTube course to start tracking your study hours and topic completion.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Daily Study Streak Heatmap */}
          <DailyStreakCard userId={user?.id} interviewHistory={interviewHistory} />
        </div>

        {/* Right: Recommended Courses & Learning Milestones */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-foreground">
                  Recommended Courses
                </h3>
                <p className="text-xs text-muted-foreground">
                  Popular free YouTube courses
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
                const isEnrolled = Boolean(progressMap[course.id]?.enrolled);
                return (
                  <div
                    key={course.id}
                    className="group rounded-xl border border-border/70 p-3.5 bg-muted/20 hover:bg-muted/40 hover:border-emerald-500/30 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          {course.level || "Free"}
                        </span>
                        {course.duration && (
                          <span className="text-[10px] text-muted-foreground font-medium">
                            {course.duration}
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-foreground truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                        {course.title}
                      </h4>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {course.provider || course.dept}
                      </p>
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
                ? `${formatStudyHours(totalStudySeconds)} Studied`
                : "No Active Courses"}
            </h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {enrolledCourses.length > 0
                ? `Enrolled in ${enrolledCourses.length} course${enrolledCourses.length > 1 ? "s" : ""} with ${completedCoursesCount} completed.`
                : "Enroll in courses to track your study hours and completion milestones here."}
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
