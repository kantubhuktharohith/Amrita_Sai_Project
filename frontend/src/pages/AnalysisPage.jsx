import { useState, useMemo, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { coursesStore } from "@/lib/coursesStore";
import { getAllCourseProgress, getCourseProgress, enrollInCourse, dropCourse, getTotalStudySeconds, formatStudyHours, formatStudyMinutesLabel } from "@/lib/courseProgress";
import { getInterviewHistory } from "@/lib/mockInterviewHistory";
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
  ArrowRight,
  CheckCircle2,
  Circle,
  TrendingUp,
  BarChart3,
  FileText,
} from "lucide-react";

const AnalysisPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const studentName =
    user?.name ||
    user?.user_metadata?.full_name ||
    (user?.email ? user.email.split("@")[0] : "Student");

  const { data: statsData, isLoading: isStatsLoading } = useQuery({
    queryKey: ["app-stats"],
    queryFn: () => api.getStats(),
    staleTime: 60 * 1000,
  });
  const stats = statsData?.data || { totalNotes: 0 };

  const { data: dbCourses = [], isLoading: isCoursesLoading } = useQuery({
    queryKey: ["database-courses"],
    queryFn: () => coursesStore.fetchCourses(),
    placeholderData: () => coursesStore.getCourses(),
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
    const progress = getAllCourseProgress(user?.id);
    const interviews = getInterviewHistory(user?.id);
    const downloads = getUserNoteDownloads();
    setProgressMap(progress);
    setInterviewHistory(interviews);
    setNoteDownloads(downloads);

    if (user?.id) {
      api.profiles
        .syncActivity(user.id, {
          courseProgress: progress,
          interviewHistory: interviews,
          noteDownloads: downloads,
        })
        .catch(() => {});
    }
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
    const unenrolled = allCourses.filter((c) => !progressMap[c.id]?.enrolled);
    return (unenrolled.length > 0 ? unenrolled : allCourses).slice(0, 3);
  }, [allCourses, progressMap]);

  const studyBreakdownCourses = useMemo(() => {
    return [...enrolledCourses]
      .sort((a, b) => (b.progress.studySeconds || 0) - (a.progress.studySeconds || 0))
      .slice(0, 4);
  }, [enrolledCourses]);

  const maxCourseStudySeconds = useMemo(() => {
    return Math.max(
      1,
      ...studyBreakdownCourses.map((c) => Number(c.progress.studySeconds) || 0)
    );
  }, [studyBreakdownCourses]);

  const averageInterviewScore = useMemo(() => {
    if (interviewHistory.length === 0) return 0;
    const sum = interviewHistory.reduce(
      (acc, item) => acc + (Number(item.overallScore) || 0),
      0
    );
    return Math.round(sum / interviewHistory.length);
  }, [interviewHistory]);

  const latestReadiness = interviewHistory[0]?.readinessLevel || "Ready to start";

  const readinessChecklist = useMemo(() => {
    const items = [
      {
        label: "Enroll in a course",
        done: enrolledCourses.length > 0,
        to: "/courses",
      },
      {
        label: "Complete a course",
        done: completedCoursesCount > 0,
        to: "/courses",
      },
      {
        label: "Download study notes",
        done: noteDownloads.totalDownloads > 0,
        to: "/browse",
      },
      {
        label: "Complete a mock interview",
        done: interviewHistory.length > 0,
        to: "/ai-tools?tab=mock-interview",
      },
    ];
    const doneCount = items.filter((i) => i.done).length;
    return {
      items,
      doneCount,
      percent: Math.round((doneCount / items.length) * 100),
    };
  }, [
    enrolledCourses.length,
    completedCoursesCount,
    noteDownloads.totalDownloads,
    interviewHistory.length,
  ]);

  const statCards = [
    {
      title: "FREE COURSES",
      value: `${allCourses.length} Available`,
      subtext: `${enrolledCourses.length} enrolled • ${completedCoursesCount} completed`,
      icon: BookOpen,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-500/10",
      to: "/courses",
      loading: isCoursesLoading && allCourses.length === 0,
    },
    {
      title: "NOTES REPOSITORY",
      value: `${noteDownloads.totalDownloads} Downloaded`,
      subtext: `${stats.totalNotes || 0} available • ${noteDownloads.noteIds.length} unique`,
      icon: GraduationCap,
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-500/10",
      to: "/browse",
      loading: isStatsLoading,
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
      to: "/ai-tools?tab=mock-interview",
      loading: false,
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
      to: "#study-breakdown",
      loading: false,
    },
  ];

  return (
    <div className="min-h-full py-8 px-4 md:px-8 max-w-7xl mx-auto space-y-6">
      {/* ================= HERO WELCOME ================= */}
      <div
        className="rounded-2xl border border-border/80 bg-card p-6 md:p-8 shadow-xs relative overflow-hidden animate-fade-in"
      >
        <div className="relative z-10 max-w-2xl space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Welcome back, {studentName}
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Track your enrolled courses, study hours, downloaded notes, and AI mock interview readiness.
          </p>
          <div className="pt-2 flex flex-wrap gap-2.5">
            <Link to="/courses">
              <button type="button" className="inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary hover:bg-primary/90 h-9 rounded-md px-3 bg-hero-gradient text-white text-xs font-semibold">
                Browse Courses
              </button>
            </Link>
            <Link to="/browse">
              <button type="button" className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 text-xs">
                Browse Notes
              </button>
            </Link>
            <Link to="/ai-tools?tab=mock-interview">
              <button type="button" className="inline-flex items-center justify-center whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 text-xs gap-1.5">
                <Bot className="h-3.5 w-3.5" />
                AI Mock Interview
              </button>
            </Link>
            <Link to="/ai-tools?tab=resume-builder">
              <button type="button" className="inline-flex items-center justify-center whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 text-xs gap-1.5">
                <FileText className="h-3.5 w-3.5" />
                Resume Builder
              </button>
            </Link>
          </div>
        </div>
      </div>

      {/* ================= 4 STAT METRICS ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const content = (
            <div className="group rounded-2xl border border-border/70 bg-card p-5 shadow-xs hover:shadow-md hover:border-primary/30 transition-all flex items-start justify-between animate-fade-in h-full">
              <div className="space-y-1 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  {card.title}
                </span>
                {card.loading ? (
                  <div className="animate-pulse rounded-md bg-muted h-7 w-28 my-1" />
                ) : (
                  <p className="text-2xl font-bold text-foreground font-display truncate">
                    {card.value}
                  </p>
                )}
                <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <span className="truncate">{card.subtext}</span>
                  <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0" />
                </p>
              </div>
              <div className={`p-2.5 rounded-xl shrink-0 ${card.bg} ${card.color}`}>
                <card.icon className="h-5 w-5" />
              </div>
            </div>
          );

          return card.to.startsWith("#") ? (
            <a key={card.title} href={card.to} className="block">
              {content}
            </a>
          ) : (
            <Link key={card.title} to={card.to} className="block">
              {content}
            </Link>
          );
        })}
      </div>

      {/* ================= TWO COLUMN LAYOUT: COURSES & ACTIVITY ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Courses in Progress + Curriculum Distribution */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-foreground">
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
                            {c.progress.completed
                              ? "Completed"
                              : `${c.progress.progressPercent}% Complete`}
                          </span>
                          <span className="text-[11px] text-muted-foreground font-medium inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatStudyHours(c.progress.studySeconds)}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-foreground truncate">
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
                          <button type="button" className="inline-flex items-center justify-center whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground rounded-md px-3 text-xs h-8 gap-1">
                            <Play className="h-3 w-3" />
                            <span>{c.progress.completed ? "Rewatch" : "Continue"}</span>
                          </button>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleEnrollToggle(c)}
                          className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent rounded-md text-xs text-muted-foreground hover:text-destructive h-8 px-2"
                        >
                          Drop
                        </button>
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

          {/* Study Time by Course Breakdown */}
          <div
            id="study-breakdown"
            className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-foreground flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                  Study Time by Course
                </h2>
                <p className="text-xs text-muted-foreground">
                  Distribution of your study hours across enrolled courses.
                </p>
              </div>
              <span className="text-xs font-semibold text-muted-foreground">
                Total: {formatStudyHours(totalStudySeconds)}
              </span>
            </div>

            {studyBreakdownCourses.length > 0 ? (
              <div className="space-y-3">
                {studyBreakdownCourses.map((course) => {
                  const secs = Number(course.progress.studySeconds) || 0;
                  const barWidth =
                    totalStudySeconds > 0
                      ? Math.max(6, Math.round((secs / maxCourseStudySeconds) * 100))
                      : 0;
                  return (
                    <div key={course.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-foreground truncate">
                          {course.title}
                        </span>
                        <span className="text-muted-foreground shrink-0">
                          {formatStudyHours(secs)} • {course.progress.completedTopics}/{course.progress.totalTopics} topics
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-purple-600 dark:bg-purple-400 transition-all duration-300"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border/80 p-6 text-center text-xs text-muted-foreground">
                Enroll and watch a course to see your study time breakdown here.
              </div>
            )}
          </div>

          {/* Interview Analysis & Score Trend */}
          <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-foreground flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  Mock Interview Analysis
                </h2>
                <p className="text-xs text-muted-foreground">
                  Recent AI mock interview scores and readiness progression.
                </p>
              </div>
              <Link to="/ai-tools?tab=mock-interview">
                <button type="button" className="inline-flex items-center justify-center whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground rounded-md px-3 text-xs h-8 gap-1.5">
                  <Bot className="h-3.5 w-3.5" />
                  Practice Interview
                </button>
              </Link>
            </div>

            {interviewHistory.length > 0 ? (
              <div className="space-y-4">
                <div className="flex items-end gap-2 h-24 rounded-xl border border-border/60 bg-muted/20 p-3">
                  {interviewHistory
                    .slice(0, 6)
                    .reverse()
                    .map((session) => {
                      const score = Math.max(0, Math.min(100, Number(session.overallScore) || 0));
                      return (
                        <div
                          key={session.id}
                          className="flex-1 flex flex-col items-center justify-end gap-1 h-full"
                          title={`${session.targetRole}: ${score}/100`}
                        >
                          <span className="text-[10px] font-bold text-foreground">
                            {score}
                          </span>
                          <div className="w-full max-w-[32px] flex-1 flex items-end">
                            <div
                              className="w-full rounded-t-md bg-amber-500/80 dark:bg-amber-400/80 transition-all duration-300"
                              style={{ height: `${Math.max(12, score)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>

                <div className="divide-y divide-border/60">
                  {interviewHistory.slice(0, 3).map((session, idx) => (
                    <div
                      key={session.id}
                      className={`flex items-center justify-between gap-3 ${
                        idx > 0 ? "pt-3" : ""
                      } ${idx < Math.min(3, interviewHistory.length) - 1 ? "pb-3" : ""}`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-foreground truncate">
                          {session.targetRole}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {session.interviewType} • {session.difficulty} •{" "}
                          {new Date(session.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-foreground">
                          {session.overallScore}/100
                        </p>
                        <p className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
                          {session.readinessLevel}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border/80 p-6 text-center space-y-2.5">
                <p className="text-xs text-muted-foreground">
                  No mock interviews completed yet. Practice coding, system design, or behavioral rounds to track your readiness score.
                </p>
                <Link to="/ai-tools?tab=mock-interview" className="inline-block">
                  <button type="button" className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 text-xs">
                    Start Your First Mock Interview
                  </button>
                </Link>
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
                <h3 className="font-display text-base font-semibold text-foreground">
                  Recommended Courses
                </h3>
                <p className="text-xs text-muted-foreground">
                  Popular free YouTube courses
                </p>
              </div>
              <Link to="/courses">
                <button type="button" className="inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:text-accent-foreground rounded-md text-xs text-emerald-700 dark:text-emerald-400 font-semibold p-0 h-auto hover:bg-transparent">
                  View All
                </button>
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
                      <h4 className="text-xs font-semibold text-foreground truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                        {course.title}
                      </h4>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {course.provider || course.dept}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleEnrollToggle(course)}
                      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 rounded-md h-8 px-2.5 text-xs font-semibold shrink-0 ${
                        isEnrolled
                          ? "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
                          : "bg-emerald-600 hover:bg-emerald-700 text-white"
                      }`}
                    >
                      {isEnrolled ? "Enrolled" : "Enroll"}
                    </button>
                  </div>
                );
              })}
            </div>

            <Link to="/courses" className="block pt-1">
              <button type="button" className="inline-flex items-center justify-center whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 w-full text-xs font-semibold gap-1.5 border-dashed border-border/80 hover:border-emerald-500/50">
                <BookOpen className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Explore All Courses
              </button>
            </Link>
          </div>

          {/* Placement & Study Readiness Checklist */}
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-foreground">
                  Placement &amp; Study Readiness
                </h3>
                <p className="text-xs text-muted-foreground">
                  Key milestones across courses, notes &amp; interviews
                </p>
              </div>
              <span className="text-xs font-bold text-primary">
                {readinessChecklist.percent}%
              </span>
            </div>

            <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-primary h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${readinessChecklist.percent}%` }}
              />
            </div>

            <div className="space-y-2 pt-1">
              {readinessChecklist.items.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs hover:bg-muted/60 transition-colors"
                >
                  <span className="flex items-center gap-2 text-foreground font-medium">
                    {item.done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
                    )}
                    <span className={item.done ? "line-through text-muted-foreground" : ""}>
                      {item.label}
                    </span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                </Link>
              ))}
            </div>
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
            <h4 className="text-sm font-semibold text-foreground">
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
