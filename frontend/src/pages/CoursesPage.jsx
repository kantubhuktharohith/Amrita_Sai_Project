import { useState, useMemo, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Search, CheckCircle2, Loader2, Play, ExternalLink, Youtube, Clock, Check } from "lucide-react";
import { coursesStore } from "@/lib/coursesStore";
import { getYouTubeInfo } from "@/data/youtubeCourses";
import { useAuth } from "@/contexts/AuthContext";
import { getAllCourseProgress, getCourseProgress, enrollInCourse } from "@/lib/courseProgress";
import { BRANCH_PILLS } from "@/data/academicConstants";
import { toast } from "sonner";

const CoursesPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [selectedDept, setSelectedDept] = useState("All");
  const [courseTrack, setCourseTrack] = useState("all"); // "all" | "nptel"

  useEffect(() => {
    const urlSearch = searchParams.get("search");
    if (urlSearch !== null) {
      setSearch(urlSearch);
    }
  }, [searchParams]);
  const [progressMap, setProgressMap] = useState(() =>
    getAllCourseProgress(user?.id)
  );

  useEffect(() => {
    const syncProgress = () => setProgressMap(getAllCourseProgress(user?.id));
    syncProgress();
    window.addEventListener("focus", syncProgress);
    return () => window.removeEventListener("focus", syncProgress);
  }, [user?.id]);

  const { data: dbCourses = [], isLoading: dbCoursesLoading } = useQuery({
    queryKey: ["database-courses"],
    queryFn: () => coursesStore.fetchCourses(),
    initialData: () => {
      const cached = coursesStore.getCourses();
      return cached.length > 0 ? cached : undefined;
    },
    staleTime: 0,
    refetchOnMount: "always",
  });

  const isNptelCourse = (course) => {
    const text = `${course?.title || ""} ${course?.provider || ""} ${course?.level || ""}`.toLowerCase();
    return text.includes("nptel");
  };

  const allCourses = useMemo(() => dbCourses || [], [dbCourses]);

  const nptelCount = useMemo(
    () => allCourses.filter(isNptelCourse).length,
    [allCourses]
  );

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allCourses.filter((course) => {
      if (courseTrack === "nptel" && !isNptelCourse(course)) return false;

      const isEnrolled = Boolean(progressMap[course.id]?.enrolled);
      const matchesDept =
        selectedDept === "All" ||
        (selectedDept === "Enrolled" && isEnrolled) ||
        course.dept === selectedDept;
      const content = [
        course.title,
        course.provider,
        course.dept,
        course.description,
        ...(course.topics || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      let matchesSearch = !q || content.includes(q);
      if (!matchesSearch && q) {
        const stopWords = new Set([
          "and",
          "the",
          "for",
          "with",
          "learn",
          "basic",
          "basics",
          "master",
          "use",
          "intro",
          "introduction",
        ]);
        const qTokens = q
          .split(/[\s,/&()-]+/)
          .filter((w) => w.length > 2 && !stopWords.has(w));
        if (qTokens.length > 0) {
          matchesSearch = qTokens.some((token) => {
            const cleanToken = token.replace(/[0-9]+$/, ""); // e.g. html5 -> html, css3 -> css
            return (
              content.includes(token) ||
              (cleanToken.length > 2 && content.includes(cleanToken))
            );
          });
        }
      }
      return matchesDept && matchesSearch;
    });
  }, [allCourses, search, selectedDept, progressMap, courseTrack]);

  const handleEnroll = (course) => {
    if (!user) {
      toast.warning("Please log in to enroll in courses.");
      navigate("/login");
      return;
    }
    const nextMap = enrollInCourse(user.id, course.id);
    setProgressMap({ ...nextMap });
    toast.success(`Enrolled in "${course.title}"!`);
  };

  const isLoading = dbCoursesLoading && allCourses.length === 0;

  return (
    <div className="min-h-full py-8 px-4 md:px-8 max-w-7xl mx-auto space-y-6">
      {/* Coursera-style Header */}
      <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Free Courses
          </h1>
          
        </div>

        {/* Search */}
        <div className="relative w-full lg:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            placeholder="Search courses, skills, or channels..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex w-full rounded-md border border-input px-3 py-2 placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 pl-9 h-10 text-xs bg-background"
          />
        </div>
      </div>


      {/* Course Track Tabs & Department Dropdown */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCourseTrack("all")}
            className={`inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-9 px-3 text-xs rounded-xl ${
              courseTrack === "all"
                ? "bg-hero-gradient text-white border border-transparent shadow-sm"
                : "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
            }`}
          >
            All Courses ({allCourses.length})
          </button>
          <button
            type="button"
            onClick={() => setCourseTrack("nptel")}
            className={`inline-flex items-center justify-center whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-9 px-3 text-xs rounded-xl gap-1.5 ${
              courseTrack === "nptel"
                ? "bg-hero-gradient text-white border border-transparent shadow-sm"
                : "border border-input bg-background hover:bg-accent hover:text-accent-foreground"
            }`}
          >
            <Youtube className="h-3.5 w-3.5" />
            NPTEL Video Courses ({nptelCount})
          </button>
        </div>

        <select
          value={selectedDept}
          onChange={(e) => setSelectedDept(e.target.value)}
          aria-label="All Departments"
          className="flex rounded-md border border-input px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 w-full sm:w-64 h-9 text-xs bg-card"
        >
          <option value="All">All Departments</option>
          {BRANCH_PILLS.map((b) => (
            <option key={b.value} value={b.value}>
              {b.label}
            </option>
          ))}
        </select>
      </div>

      {/* Course Grid */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-xs text-muted-foreground">Loading courses...</p>
        </div>
      ) : filteredCourses.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map((c) => {
            const yt = getYouTubeInfo(c.youtube_url);
            const prog = getCourseProgress(user?.id, c.id, c.topics || []);

            return (
              <div
                key={c.id}
                className="rounded-2xl border border-border/80 bg-card overflow-hidden shadow-xs flex flex-col justify-between hover:shadow-md hover:border-primary/40 transition-all duration-200 animate-fade-in"
              >
                <div>
                  {/* 16:9 YouTube Thumbnail -> Opens Full-Mode Course Player */}
                  {yt ? (
                    <Link
                      to={`/watch/${c.id}`}
                      className="group relative block aspect-video w-full bg-neutral-950 overflow-hidden"
                      aria-label={`Watch ${c.title}`}
                    >
                      {yt.thumbnailUrl ? (
                        <img
                          src={yt.thumbnailUrl}
                          alt={c.title}
                          width={480}
                          height={270}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-neutral-900 to-neutral-800 text-neutral-200 p-4">
                          <Youtube className="h-10 w-10 text-red-500" />
                          <span className="text-xs font-medium text-neutral-300">
                            YouTube Course Playlist
                          </span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/25 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-600 text-white shadow-lg group-hover:scale-110 transition-transform">
                          <Play className="h-5 w-5 fill-current ml-0.5" />
                        </div>
                      </div>
                      {prog.completed ? (
                        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-semibold text-white shadow">
                          <Check className="h-3 w-3" /> Completed
                        </span>
                      ) : prog.enrolled ? (
                        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-semibold text-white shadow">
                          Enrolled • {prog.progressPercent}%
                        </span>
                      ) : null}
                      {c.duration && (
                        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded bg-black/75 px-2 py-0.5 text-[10px] font-medium text-white">
                          <Clock className="h-2.5 w-2.5" />
                          {c.duration}
                        </span>
                      )}
                    </Link>
                  ) : (
                    <div className="aspect-video w-full bg-muted flex items-center justify-center">
                      <BookOpen className="h-10 w-10 text-muted-foreground/40" />
                    </div>
                  )}

                  {/* Coursera-style Course Metadata */}
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-foreground/80 truncate">
                        <Youtube className="h-3.5 w-3.5 text-red-500 shrink-0" />
                        <span className="truncate">{c.provider || c.dept || "YouTube"}</span>
                      </span>
                      {c.level && (
                        <span className="inline-flex items-center rounded-full border border-transparent bg-secondary text-secondary-foreground px-2.5 py-0.5 font-semibold transition-colors text-[10px] shrink-0">
                          {c.level}
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="font-display text-base font-semibold text-foreground leading-snug">
                        {c.title}
                      </h3>
                      {c.description && (
                        <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
                          {c.description}
                        </p>
                      )}
                    </div>

                    {c.topics && c.topics.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {c.topics.slice(0, 4).map((t) => {
                          const topicDone = prog.completedTopics.includes(t);
                          return (
                            <span
                              key={t}
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium ${
                                topicDone
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                  : "bg-muted text-muted-foreground"
                              }`}
                            >
                              <CheckCircle2
                                className={`h-2.5 w-2.5 ${
                                  topicDone ? "text-emerald-500" : "text-primary"
                                }`}
                              />
                              <span>{t}</span>
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Progress bar for enrolled courses */}
                    {prog.enrolled && (
                      <div className="pt-1 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-muted-foreground font-medium">
                            Progress
                          </span>
                          <span className="font-semibold text-foreground">
                            {prog.progressPercent}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full bg-primary transition-all duration-300"
                            style={{ width: `${prog.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Links */}
                <div className="px-5 py-3.5 border-t border-border/60 flex items-center justify-between gap-2 bg-muted/20">
                  <div className="flex items-center gap-2">
                    {!prog.enrolled ? (
                      <button
                        type="button"
                        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-7 text-xs px-3"
                        onClick={() => handleEnroll(c)}
                      >
                        Enroll Free
                      </button>
                    ) : (
                      <Link to={`/watch/${c.id}`}>
                        <button
                          type="button"
                          className="inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-secondary text-secondary-foreground hover:bg-secondary/80 h-7 text-xs px-3 gap-1"
                        >
                          <Play className="h-3 w-3" />
                          <span>{prog.completed ? "Rewatch" : "Continue"}</span>
                        </button>
                      </Link>
                    )}
                  </div>

                  {c.youtube_url && (
                    <a
                      href={c.youtube_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                    >
                      <span>YouTube</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-16 text-center rounded-2xl border border-dashed border-border/70 p-8 space-y-3">
          <BookOpen className="h-10 w-10 text-muted-foreground/40 mx-auto" />
          <h3 className="text-base font-semibold text-foreground">
            {selectedDept === "Enrolled"
              ? "No enrolled courses yet"
              : "No matching courses found"}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {selectedDept === "Enrolled"
              ? "Click Enroll Free on any course to start tracking your progress."
              : "Try adjusting your search or branch filter."}
          </p>
          <div className="pt-2">
            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3"
              onClick={() => {
                setSearch("");
                setSelectedDept("All");
              }}
            >
              Show All Courses
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CoursesPage;
