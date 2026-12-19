import { useState, useRef, useMemo, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, Loader2, Maximize2, Minimize2, Youtube, CheckCircle2, Circle, Check, ListChecks } from "lucide-react";
import { coursesStore } from "@/lib/coursesStore";
import { getYouTubeInfo } from "@/data/youtubeCourses";
import { useAuth } from "@/contexts/AuthContext";
import {
  getCourseProgress,
  enrollInCourse,
  toggleTopicCompletion,
  markTopicsCompleted,
  setCourseCompleted,
  addCourseStudyTime,
  formatStudyMinutesLabel,
} from "@/lib/courseProgress";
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

  const course = useMemo(() => {
    return (dbCourses || []).find((c) => c.id === id) || null;
  }, [dbCourses, id]);

  const yt = getYouTubeInfo(course?.youtube_url);
  const topics = useMemo(() => course?.topics || [], [course]);
  const progress = course
    ? getCourseProgress(user?.id, course.id, topics)
    : { enrolled: false, completedTopics: [], progressPercent: 0, completed: false, studySeconds: 0 };

  useEffect(() => {
    if (!course?.id || !user?.id) return;
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        addCourseStudyTime(user.id, course.id, 10);
        setProgressTick((t) => t + 1);
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [course?.id, user?.id]);

  // Automatically track module/topic progress from YouTube playback
  useEffect(() => {
    if (!yt?.embedUrl || !course?.id) return;

    let player = null;
    let pollTimer = null;
    let cancelled = false;

    const syncFromPlayback = () => {
      if (!player || typeof player.getCurrentTime !== "function") return;
      const duration = Number(player.getDuration?.() || 0);
      const currentTime = Number(player.getCurrentTime?.() || 0);
      if (duration <= 0 || topics.length === 0) return;

      const ratio = Math.min(1, Math.max(0, currentTime / duration));
      const currentIdx = Math.min(
        topics.length - 1,
        Math.floor(ratio * topics.length)
      );
      setActiveTopicIndex(currentIdx);

      if (!user?.id) return;

      const dueTopics = topics.filter(
        (_topic, idx) => ratio >= (idx + 0.85) / topics.length
      );
      if (dueTopics.length > 0) {
        const { added } = markTopicsCompleted(
          user.id,
          course.id,
          dueTopics,
          topics
        );
        if (added.length > 0) {
          setProgressTick((t) => t + 1);
          toast.success(
            added.length === 1
              ? `Module completed: ${added[0]}`
              : `${added.length} modules completed!`
          );
        }
      }
    };

    const startPolling = () => {
      if (pollTimer) clearInterval(pollTimer);
      syncFromPlayback();
      pollTimer = setInterval(syncFromPlayback, 2000);
    };

    const stopPolling = () => {
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    const initPlayer = () => {
      if (cancelled || !window.YT?.Player) return;
      const el = document.getElementById(playerDomId);
      if (!el) return;

      player = new window.YT.Player(playerDomId, {
        events: {
          onStateChange: (event) => {
            if (cancelled) return;
            const state = event?.data;
            // 1 = PLAYING, 0 = ENDED
            if (state === 1) {
              if (user?.id) {
                const currentProg = getCourseProgress(
                  user.id,
                  course.id,
                  topics
                );
                if (!currentProg.enrolled) {
                  enrollInCourse(user.id, course.id);
                  setProgressTick((t) => t + 1);
                }
              }
              startPolling();
            } else if (state === 0) {
              stopPolling();
              if (user?.id) {
                if (topics.length > 0) {
                  const { added } = markTopicsCompleted(
                    user.id,
                    course.id,
                    topics,
                    topics
                  );
                  if (added.length > 0) {
                    toast.success("All course modules completed!");
                  }
                } else {
                  setCourseCompleted(user.id, course.id, true, topics);
                  toast.success("Course completed!");
                }
                setProgressTick((t) => t + 1);
              }
              setActiveTopicIndex(-1);
            } else {
              stopPolling();
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const existingScript = document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      if (!existingScript) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        tag.async = true;
        document.head.appendChild(tag);
      }
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prevReady === "function") prevReady();
        initPlayer();
      };
    }

    return () => {
      cancelled = true;
      stopPolling();
      try {
        player?.destroy?.();
      } catch {
        // Ignore player cleanup errors
      }
    };
  }, [yt?.embedUrl, course?.id, user?.id, topics, playerDomId]);

  const handleEnroll = () => {
    if (!course) return;
    if (!user) {
      toast.warning("Please log in to enroll in courses.");
      navigate("/login");
      return;
    }
    enrollInCourse(user.id, course.id);
    setProgressTick((t) => t + 1);
    toast.success(`Enrolled in "${course.title}"!`);
  };

  const handleToggleTopic = (topic) => {
    if (!course) return;
    if (!user) {
      toast.warning("Please log in to track course progress.");
      navigate("/login");
      return;
    }
    toggleTopicCompletion(user.id, course.id, topic, topics);
    setProgressTick((t) => t + 1);
  };

  const handleToggleComplete = () => {
    if (!course) return;
    if (!user) {
      toast.warning("Please log in to track course completion.");
      navigate("/login");
      return;
    }
    const nextDone = !progress.completed;
    setCourseCompleted(user.id, course.id, nextDone, topics);
    setProgressTick((t) => t + 1);
    toast.success(nextDone ? "Course marked as completed!" : "Course progress reset.");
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
      className="h-screen w-full bg-neutral-950 text-white flex flex-col overflow-hidden"
    >
      {/* Top Full-Mode Course Bar */}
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
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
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

      {/* Main Content: Full-Height Video + Progress Tracker Sidebar */}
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
                  <span>Video not playing inside the embed (e.g. embedding disabled by creator)?</span>
                  <a
                    href={course.youtube_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline font-medium inline-flex items-center gap-1 shrink-0"
                  >
                    <span>Watch on YouTube</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-neutral-400 p-6 text-center">
              <Youtube className="h-12 w-12 text-red-500 mb-3" />
              <p className="text-sm">No video stream available for this course.</p>
            </div>
          )}
        </div>

        {/* Interactive Course Progress Tracker Panel */}
        {showTracker && (
          <aside className="w-full lg:w-80 shrink-0 bg-neutral-900 border-t lg:border-t-0 lg:border-l border-neutral-800 p-4 overflow-y-auto space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  Course Progress
                </span>
                <span
                  className={`inline-flex items-center rounded-full border border-transparent px-2.5 py-0.5 font-semibold transition-colors text-[10px] ${
                    progress.completed
                      ? "bg-emerald-600 text-white"
                      : "bg-secondary text-secondary-foreground"
                  }`}
                >
                  {progress.progressPercent}% Complete
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-neutral-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${progress.progressPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-neutral-400">
                <span>
                  {topics.length > 0
                    ? `${progress.completedTopics.length} of ${topics.length} topics`
                    : "Active course"}
                </span>
                <span>{formatStudyMinutesLabel(progress.studySeconds)}</span>
              </div>
            </div>

            {course.description && (
              <p className="text-xs text-neutral-300 leading-relaxed">
                {course.description}
              </p>
            )}

            {topics.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-neutral-200">
                    Modules / Topics Checklist
                  </h2>
                  <span className="text-[10px] text-emerald-400/90 font-medium">
                    Auto-tracking
                  </span>
                </div>
                <div className="space-y-1.5">
                  {topics.map((topic, idx) => {
                    const done = progress.completedTopics.includes(topic);
                    const isActive = !done && idx === activeTopicIndex;
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => handleToggleTopic(topic)}
                        className={`w-full flex items-center justify-between gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                          done
                            ? "border-emerald-600/50 bg-emerald-950/30 text-emerald-200"
                            : isActive
                            ? "border-primary/60 bg-primary/10 text-neutral-100"
                            : "border-neutral-800 bg-neutral-950/60 text-neutral-300 hover:border-neutral-700"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                          ) : (
                            <Circle
                              className={`h-4 w-4 shrink-0 ${
                                isActive ? "text-primary" : "text-neutral-500"
                              }`}
                            />
                          )}
                          <span
                            className={`truncate ${
                              done ? "line-through opacity-85" : ""
                            }`}
                          >
                            {topic}
                          </span>
                        </div>
                        {isActive && (
                          <span className="shrink-0 rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                            Playing
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
};

export default CourseViewerPage;
