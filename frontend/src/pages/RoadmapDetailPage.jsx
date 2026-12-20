import React, { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { roadmapsStore } from "@/lib/roadmapsStore";
import RoadmapShFlowchart, { resolveRoadmapSteps } from "@/components/RoadmapShFlowchart";
import { ArrowLeft, Briefcase, Building2, TrendingUp, BookOpen, Share2, Compass, Loader2, ChevronRight, Image as ImageIcon, CheckCircle2, Wrench, Sparkles, ExternalLink, Download } from "lucide-react";
import { toast } from "sonner";

const RoadmapDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [imageError, setImageError] = useState(false);
  const [viewMode, setViewMode] = useState("flowchart");

  const { data: allRoadmaps = [], isLoading } = useQuery({
    queryKey: ["database-roadmaps"],
    queryFn: () => roadmapsStore.fetchRoadmaps(),
    initialData: () => roadmapsStore.getRoadmaps(),
    refetchOnMount: "always",
  });

  const career = allRoadmaps.find(
    (r) =>
      String(r.id) === String(id) ||
      String(r.title).toLowerCase().replace(/\s+/g, "-") === String(id).toLowerCase()
  );

  const [imageUrl, setImageUrl] = useState(null);

  useEffect(() => {
    if (career) {
      const raw =
        career.file_url ||
        career.imageUrl ||
        career.image_url ||
        career.roadmap_image ||
        null;
      // Filter out dead blob URLs from previous sessions
      if (raw && !raw.startsWith("blob:")) {
        setImageUrl(raw);
        setImageError(false);
      } else {
        setImageUrl(null);
        setImageError(false);
      }
    }
  }, [career]);

  const relatedRoadmaps = allRoadmaps
    .filter((r) => r.id !== career?.id && (!career?.department || r.department === career?.department))
    .slice(0, 3);

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Roadmap link copied to clipboard!");
    } else {
      toast.info("URL: " + window.location.href);
    }
  };

  const resolvedSteps = useMemo(
    () => (career ? resolveRoadmapSteps(career) : []),
    [career]
  );

  if (isLoading) {
    return (
      <div className="container min-h-[60vh] py-20 flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-xs text-muted-foreground">Loading roadmap...</p>
      </div>
    );
  }

  if (!career) {
    return (
      <div className="container max-w-xl mx-auto py-20 text-center">
        <div className="h-16 w-16 mx-auto rounded-2xl bg-muted flex items-center justify-center text-muted-foreground mb-4">
          <Compass className="h-8 w-8 opacity-60" />
        </div>
        <h2 className="text-xl font-semibold mb-2">Roadmap Not Found</h2>
        <p className="text-xs text-muted-foreground mb-6">
          The career pathway you are looking for does not exist or may have been updated.
        </p>
        <Link
          to="/roadmaps"
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Roadmaps
        </Link>
      </div>
    );
  }

  const collegeCourses = career.recommendedCoursesInCollege || [];
  const recruiters = career.topRecruiters || [];
  const primarySkills = career.primarySkills || career.coreSkills || [];
  const tools = career.toolsAndFrameworks || [];
  const validImageUrl = imageUrl && !imageError ? imageUrl : null;

  return (
    <div className="min-h-screen pb-20 bg-background">
      {/* Top Header / Breadcrumbs Bar */}
      <div className="border-b bg-card/60 backdrop-blur-md sticky top-0 z-30">
        <div className="container max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <button
              type="button"
              onClick={() => navigate("/roadmaps")}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-7 px-2 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Roadmaps</span>
            </button>
            <span>/</span>
            <span className="font-semibold text-foreground truncate max-w-[200px]">
              {career.title}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {validImageUrl && resolvedSteps.length > 0 && (
              <div className="inline-flex rounded-lg border bg-muted/50 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("flowchart")}
                  className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-7 px-2.5 ${
                    viewMode === "flowchart"
                      ? "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                      : "hover:bg-accent hover:text-accent-foreground"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  <span className="hidden sm:inline">Flowchart</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("image")}
                  className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-7 px-2.5 ${
                    viewMode === "image"
                      ? "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                      : "hover:bg-accent hover:text-accent-foreground"
                  }`}
                >
                  <ImageIcon className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="hidden sm:inline">Uploaded Image</span>
                </button>
              </div>
            )}
            {validImageUrl && (
              <a
                href={validImageUrl}
                download={career.file_name || `${career.title}-roadmap`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-8 px-3"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Download</span>
              </a>
            )}
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-8 px-3"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Share</span>
            </button>
          </div>
        </div>
      </div>

      <div className="container max-w-6xl mx-auto px-4 mt-8 space-y-8">
        {/* Hero Header */}
        <div className="space-y-3 pb-6 border-b border-border/60">
          <div className="flex flex-wrap items-center gap-2">
            {career.department && (
              <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors border-primary/20 bg-primary/5 text-primary">
                {career.department}
              </span>
            )}
            {career.category && career.category !== career.department && (
              <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors border-transparent bg-secondary text-secondary-foreground">
                {career.category}
              </span>
            )}
            {career.demandLevel && (
              <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 transition-colors bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[11px] font-medium">
                <TrendingUp className="h-3 w-3 mr-1" /> Demand: {career.demandLevel}
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold text-foreground tracking-tight">
            {career.title}
          </h1>

          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-3xl">
            {career.summary || `Step by step career learning roadmap for ${career.title}.`}
          </p>

          {(career.avgSalary || recruiters.length > 0) && (
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-2">
              {career.avgSalary && (
                <div className="flex items-center gap-1.5 font-medium">
                  <Briefcase className="h-3.5 w-3.5 text-primary" />
                  <span>Average Package:</span>
                  <strong className="text-foreground">{career.avgSalary}</strong>
                </div>
              )}
              {recruiters.length > 0 && (
                <div className="flex items-center gap-1.5 truncate max-w-md">
                  <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span className="truncate">
                    Top Recruiters: <strong className="text-foreground">{recruiters.slice(0, 4).join(", ")}</strong>
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* =========================================================================
           ROADMAP.SH INTERACTIVE FLOWCHART & UPLOADED IMAGE VIEW
           ========================================================================= */}
        {viewMode === "flowchart" && resolvedSteps.length > 0 ? (
          <RoadmapShFlowchart
            career={career}
            steps={resolvedSteps}
            imageUrl={validImageUrl}
            onToggleViewImage={() => setViewMode("image")}
          />
        ) : (
          <div className="w-full space-y-3">
            {validImageUrl && resolvedSteps.length > 0 && (
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-semibold text-foreground flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-primary" />
                  Uploaded Roadmap Diagram
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setViewMode("flowchart")}
                    className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-7 px-3"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-primary" /> Back to Interactive Flowchart
                  </button>
                  <a
                    href={validImageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Open Full Image <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            )}
            {validImageUrl ? (
              <div className="rounded-2xl border bg-card/60 overflow-hidden shadow-sm p-2 sm:p-4">
                <img
                  src={validImageUrl}
                  alt={`${career.title} Roadmap`}
                  onError={() => setImageError(true)}
                  className="w-full h-auto object-contain max-h-[85vh] mx-auto block rounded-xl select-none"
                  loading="eager"
                />
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-border/80 bg-card/60 p-10 sm:p-14 text-center flex flex-col items-center justify-center">
                <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-3.5">
                  <ImageIcon className="h-7 w-7" />
                </div>
                <h3 className="font-semibold text-base mb-1">
                  {imageError ? "Roadmap Diagram Unavailable" : "Roadmap Diagram Coming Soon"}
                </h3>
                <p className="text-xs text-muted-foreground max-w-md leading-relaxed">
                  The visual roadmap diagram for {career.title} is not available yet. Explore the semester subjects and skills below.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Semester Subjects Connected to this Roadmap */}
        {collegeCourses.length > 0 && (
          <div className="rounded-2xl border bg-card p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" />
                Semester Subjects Connected to this Roadmap
              </h3>
              <Link
                to="/browse"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 text-primary hover:bg-primary/10 h-7 px-3"
              >
                Browse Notes →
              </Link>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Mastering these college courses builds your academic CGPA while preparing for campus placement technical rounds.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {collegeCourses.map((subject) => (
                <span
                  key={subject}
                  className="inline-flex items-center rounded-full border font-semibold text-foreground text-xs py-1 px-3 border-border/80 hover:border-primary/60 transition-colors"
                >
                  {subject}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Skills & Tools Section */}
        {(primarySkills.length > 0 || tools.length > 0) && (
          <div className="grid gap-6 md:grid-cols-2">
            {primarySkills.length > 0 && (
              <div className="rounded-2xl border bg-card p-6 shadow-sm space-y-3">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary" /> Core Skills
                </h3>
                <div className="flex flex-wrap gap-2">
                  {primarySkills.map((skill) => (
                    <span
                      key={skill}
                      className="text-xs px-2.5 py-1 rounded-md bg-muted text-foreground font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {tools.length > 0 && (
              <div className="rounded-2xl border bg-card p-6 shadow-sm space-y-3">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-primary" /> Tools & Frameworks
                </h3>
                <div className="flex flex-wrap gap-2">
                  {tools.map((tool) => (
                    <span
                      key={tool}
                      className="text-xs px-2.5 py-1 rounded-md bg-muted text-foreground font-medium"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Related Roadmaps */}
        {relatedRoadmaps.length > 0 && (
          <div className="pt-8 border-t space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-primary font-bold">
                  Keep Exploring
                </span>
                <h3 className="text-lg font-extrabold text-foreground mt-0.5">
                  Other {career.department || "Engineering"} Roadmaps
                </h3>
              </div>
              <Link
                to="/roadmaps"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 px-3 text-primary"
              >
                View all roadmaps →
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {relatedRoadmaps.map((r) => (
                <div
                  key={r.id}
                  onClick={() => {
                    navigate(`/roadmap/${r.id}`);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="group rounded-xl border border-border/80 bg-card p-5 hover:border-primary/60 transition-all cursor-pointer shadow-xs hover:shadow-md flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded">
                        {r.department || "Roadmap"}
                      </span>
                      {r.demandLevel && (
                        <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          {r.demandLevel}
                        </span>
                      )}
                    </div>
                    <h4 className="font-semibold text-base text-foreground group-hover:text-primary transition-colors leading-snug">
                      {r.title}
                    </h4>
                    <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
                      {r.summary}
                    </p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-border/60 flex items-center justify-between text-xs text-primary font-semibold">
                    <span>Explore Roadmap</span>
                    <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RoadmapDetailPage;
