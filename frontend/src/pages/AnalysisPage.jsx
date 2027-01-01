import { useMemo } from "react";
import { useAuth } from "@/components/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { getUserProfile } from "@/lib/profileService";
import { coursesStore } from "@/lib/coursesStore";
import {
  getCourseProgress,
  enrollInCourse,
  dropCourse,
  getTotalStudySeconds,
  formatStudyHours,
  formatStudyMinutesLabel,
} from "@/lib/courseProgress";
import { useAnalysisActivity } from "@/hooks/useAnalysisActivity";
import {
  EnrolledCoursesCard,
  StudyTimeBreakdownCard,
  InterviewAnalysisCard,
} from "@/components/analysis/AnalysisMainSections";
import { AnalysisSidebar } from "@/components/analysis/AnalysisSidebar";
import DailyStreakCard from "@/components/DailyStreakCard";
import { toast } from "sonner";
import { Clock, BookOpen, GraduationCap, Bot, ArrowRight } from "lucide-react";

const AnalysisPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: userProfile } = useQuery({
    queryKey: ["user-profile", user?.id],
    queryFn: () => getUserProfile(user.id),
    enabled: Boolean(user?.id),
    staleTime: 5 * 60_000,
  });
  const studentName =
    userProfile?.full_name?.trim() ||
    user?.name ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Student";

  const { data: statsData, isLoading: isStatsLoading } = useQuery({
    queryKey: ["app-stats"],
    queryFn: () => api.getStats(),
    staleTime: 60 * 1000,
  });
  const stats = statsData?.data || { totalNotes: 0 };

  const { data: allCourses = [], isLoading: isCoursesLoading } = useQuery({
    queryKey: ["database-courses"],
    queryFn: () => coursesStore.fetchCourses(),
    placeholderData: () => coursesStore.getCourses(),
  });

  const {
    progressMap,
    setProgressMap,
    interviewHistory,
    noteDownloads,
    dailyActivity,
  } = useAnalysisActivity(user?.id);

  const enrolledCourses = useMemo(
    () =>
      allCourses
        .filter((c) => progressMap[c.id]?.enrolled)
        .map((c) => ({
          ...c,
          progress: getCourseProgress(user?.id, c.id, c.topics || []),
        })),
    [allCourses, progressMap, user?.id],
  );

  const totalStudySeconds = getTotalStudySeconds(progressMap);
  const completedCoursesCount = enrolledCourses.filter(
    (c) => c.progress.completed,
  ).length;
  const averageInterviewScore = interviewHistory.length
    ? Math.round(
        interviewHistory.reduce(
          (acc, item) => acc + (Number(item.overallScore) || 0),
          0,
        ) / interviewHistory.length,
      )
    : 0;
  const latestReadiness =
    interviewHistory[0]?.readinessLevel || "Ready to start";

  const unenrolled = allCourses.filter((c) => !progressMap[c.id]?.enrolled);
  const recommendedCourses = (
    unenrolled.length > 0 ? unenrolled : allCourses
  ).slice(0, 3);

  const studyBreakdownCourses = useMemo(
    () =>
      [...enrolledCourses]
        .sort(
          (a, b) =>
            (b.progress.studySeconds || 0) - (a.progress.studySeconds || 0),
        )
        .slice(0, 4),
    [enrolledCourses],
  );
  const maxCourseStudySeconds = Math.max(
    1,
    ...studyBreakdownCourses.map((c) => Number(c.progress.studySeconds) || 0),
  );

  const checklistItems = [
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
  const checklistPercent = Math.round(
    (checklistItems.filter((i) => i.done).length / checklistItems.length) * 100,
  );
  const enrollPercent =
    allCourses.length > 0
      ? Math.round((enrolledCourses.length / allCourses.length) * 100)
      : 0;

  const handleEnrollToggle = (course) => {
    if (!user) {
      toast.warning("Please log in to enroll in courses.");
      return navigate("/login");
    }
    const isEnrolled = Boolean(progressMap[course.id]?.enrolled);
    const next = isEnrolled
      ? dropCourse(user.id, course.id)
      : enrollInCourse(user.id, course.id);
    setProgressMap({ ...next });
    toast[isEnrolled ? "info" : "success"](
      isEnrolled
        ? `Removed "${course.title}" from enrolled courses`
        : `Enrolled in "${course.title}"`,
    );
  };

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
    },
  ];

  return (
    <div className="min-h-full py-8 px-4 md:px-8 max-w-7xl mx-auto space-y-6">
      <div className="rounded-2xl border border-border/80 bg-card p-6 md:p-8 shadow-xs relative overflow-hidden">
        <div className="relative z-10 max-w-2xl space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Welcome back, {studentName}
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Track your enrolled courses, study hours, downloaded notes, and AI
            mock interview readiness.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const content = (
            <div className="group rounded-2xl border border-border/70 bg-card p-5 shadow-xs hover:shadow-md hover:border-primary/30 transition-all flex items-start justify-between h-full">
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
              <div
                className={`p-2.5 rounded-xl shrink-0 ${card.bg} ${card.color}`}
              >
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <EnrolledCoursesCard
            enrolledCourses={enrolledCourses}
            onEnrollToggle={handleEnrollToggle}
          />
          <StudyTimeBreakdownCard
            studyBreakdownCourses={studyBreakdownCourses}
            totalStudySeconds={totalStudySeconds}
            maxCourseStudySeconds={maxCourseStudySeconds}
          />
          <InterviewAnalysisCard interviewHistory={interviewHistory} />
          <DailyStreakCard
            userId={user?.id}
            interviewHistory={interviewHistory}
            dailyActivity={dailyActivity}
          />
        </div>

        <AnalysisSidebar
          recommendedCourses={recommendedCourses}
          progressMap={progressMap}
          onEnrollToggle={handleEnrollToggle}
          checklistItems={checklistItems}
          checklistPercent={checklistPercent}
          enrolledCoursesCount={enrolledCourses.length}
          allCoursesCount={allCourses.length}
          completedCoursesCount={completedCoursesCount}
          totalStudySeconds={totalStudySeconds}
          enrollPercent={enrollPercent}
        />
      </div>
    </div>
  );
};

export default AnalysisPage;
