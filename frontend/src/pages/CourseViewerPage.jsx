import { useState, useRef, useMemo, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Loader2,
  Maximize2,
  Minimize2,
  Youtube,
  Check,
  ListChecks,
} from "lucide-react";
import { coursesStore } from "@/lib/coursesStore";
import { getYouTubeInfo } from "@/data/youtubeCourses";
import { useAuth } from "@/contexts/AuthContext";
import {
  getCourseProgress,
  enrollInCourse,
  toggleTopicCompletion,
  setCourseCompleted,
  addCourseStudyTime,
} from "@/lib/courseProgress";
import { useYouTubeCoursePlayer } from "@/hooks/useYouTubeCoursePlayer";
import { CourseTrackerSidebar } from "@/components/courses/CourseTrackerSidebar";
import { toast } from "sonner";

const CourseViewerPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTracker, setShowTracker] = useState(true);
  const [activeTopicIndex, setActiveTopicIndex] = useState(-1);
  const [, setProgressTick] = useState(0);
  const viewerRef = useRef(null);
  const playerDomId = `yt-course-player-${id || "default"}`;
  const bumpProgress = useCallback(() => setProgressTick((t) => t + 1), []);

  const { data: dbCourses = [], isLoading } = useQuery({
    queryKey: ["database-courses"],
    queryFn: () => coursesStore.fetchCourses(),
    initialData: () => {
      const cached = coursesStore.getCourses();
      return cached.length > 0 ? cached : undefined;
    },
    staleTime: 0,
    refetchOnMount: "always",
  });

  const course = useMemo(
    () => (dbCourses || []).find((c) => c.id === id) || null,
    [dbCourses, id],
  );

  const yt = getYouTubeInfo(course?.youtube_url);
  const topics = useMemo(() => course?.topics || [], [course]);
  const progress = course
    ? getCourseProgress(user?.id, course.id, topics)
    : {
        enrolled: false,
        completedTopics: [],
        progressPercent: 0,
        completed: false,
        studySeconds: 0,
      };

  useEffect(() => {
    if (!course?.id || !user?.id) return;
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        addCourseStudyTime(user.id, course.id, 10);
        bumpProgress();
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [course?.id, user?.id, bumpProgress]);

  useYouTubeCoursePlayer({
    embedUrl: yt?.embedUrl,
    courseId: course?.id,
    userId: user?.id,
    topics,
    playerDomId,
    setActiveTopicIndex,
    onProgressChange: bumpProgress,
  });

  const handleEnroll = () => {
    if (!course) return;
    if (!user) {
      toast.warning("Please log in to enroll in courses.");
      return navigate("/login");
    }
    enrollInCourse(user.id, course.id);
    bumpProgress();
    toast.success(`Enrolled in "${course.title}"!`);
  };

  const handleToggleTopic = (topic) => {
    if (!course) return;
    if (!user) {
      toast.warning("Please log in to track course progress.");
      return navigate("/login");
    }
    toggleTopicCompletion(user.id, course.id, topic, topics);
    bumpProgress();
  };

  const handleToggleComplete = () => {
    if (!course) return;
    if (!user) {
      toast.warning("Please log in to track course completion.");
      return navigate("/login");
    }
    const nextDone = !progress.completed;
    setCourseCompleted(user.id, course.id, nextDone, topics);
    bumpProgress();
    toast.success(
      nextDone ? "Course marked as completed!" : "Course progress reset.",
    );
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      viewerRef.current?.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  if (isLoading && !course) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-950 text-white">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-6 text-center">
        <p className="text-muted-foreground mb-4">Course not found.</p>
        <Link to="/courses">
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
          >
            Back to Courses
          </button>
        </Link>
      </div>
    );
  }

  return (
    <div
      ref={viewerRef}
      className="h-dvh w-full bg-neutral-950 text-white flex flex-col overflow-hidden"
    >
      <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-2 bg-neutral-900 border-b border-neutral-800 shadow-sm">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 text-white hover:bg-neutral-800 hover:text-white rounded-full h-9 w-9 shrink-0"
            onClick={() => navigate(-1)}
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-neutral-100 truncate">
              {course.title}
            </h1>
            <p className="text-[11px] text-neutral-400 truncate flex items-center gap-1.5">
              <Youtube className="h-3 w-3 text-red-500 shrink-0" />
              <span>{course.provider || course.dept || "YouTube Course"}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!progress.enrolled ? (
            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 px-3 h-8 text-xs"
              onClick={handleEnroll}
            >
              Enroll Free
            </button>
          ) : (
            <button
              type="button"
              className={`inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 px-3 h-8 text-xs gap-1 ${
                progress.completed
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "border bg-background border-neutral-700 text-neutral-100 hover:bg-neutral-800"
              }`}
              onClick={handleToggleComplete}
            >
              <Check className="h-3.5 w-3.5" />
              <span>
                {progress.completed
                  ? "Completed"
                  : `Complete (${progress.progressPercent}%)`}
              </span>
            </button>
          )}

          <button
            type="button"
            className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 px-3 text-neutral-200 hover:bg-neutral-800 hover:text-white border border-neutral-700 h-8 gap-1.5"
            onClick={() => setShowTracker((s) => !s)}
            title="Toggle Course Progress Tracker"
          >
            <ListChecks className="h-3.5 w-3.5" />
            <span className="hidden md:inline text-xs">
              {showTracker ? "Hide Tracker" : "Track Progress"}
            </span>
          </button>

          {course.youtube_url && (
            <a
              href={course.youtube_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 text-neutral-200 hover:bg-neutral-800 hover:text-white border border-neutral-700 h-8 w-8"
                title="Open on YouTube"
              ></button>
            </a>
          )}

          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 text-white hover:bg-neutral-800 rounded-md h-8 w-8"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 w-full flex flex-col lg:flex-row overflow-hidden">
        <div className="flex-1 min-h-0 bg-black flex flex-col">
          {yt ? (
            <>
              <iframe
                id={playerDomId}
                src={yt.embedUrl}
                title={course.title}
                className="w-full flex-1 border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
              {course.youtube_url && (
                <div className="shrink-0 bg-neutral-900/90 border-t border-neutral-800 px-3 py-1.5 flex items-center justify-between text-[11px] text-neutral-400">
                  <span>
                    Video not playing inside the embed (e.g. embedding disabled
                    by creator)?
                  </span>
                  <a
                    href={course.youtube_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline font-medium inline-flex items-center gap-1 shrink-0"
                  >
                    <span>Watch on YouTube</span>
                  </a>
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-neutral-400 p-6 text-center">
              <Youtube className="h-12 w-12 text-red-500 mb-3" />
              <p className="text-sm">
                No video stream available for this course.
              </p>
            </div>
          )}
        </div>

        {showTracker && (
          <CourseTrackerSidebar
            course={course}
            topics={topics}
            progress={progress}
            activeTopicIndex={activeTopicIndex}
            onToggleTopic={handleToggleTopic}
          />
        )}
      </div>
    </div>
  );
};

export default CourseViewerPage;
