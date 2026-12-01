import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Briefcase,
  Building2,
  Sparkles,
  Lightbulb,
  ChevronRight,
  BookOpen,
  TrendingUp,
  Award,
  ExternalLink,
  Layers,
  Image as ImageIcon,
} from "lucide-react";
import { motion } from "framer-motion";

/* =========================================================================
   1. CareerPathCard
   ========================================================================= */
export const CareerPathCard = ({ career, onSelect }) => {
  const navigate = useNavigate();

  const handleCardClick = () => {
    if (onSelect) {
      onSelect(career);
    } else {
      navigate(`/roadmap/${career.id}`);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3 }}
      onClick={handleCardClick}
      className="group rounded-xl border border-border/80 bg-card p-5 hover:border-primary/60 transition-all cursor-pointer shadow-xs hover:shadow-md flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-1 rounded">
            {career.department || "Roadmap"}
          </span>
        </div>

        <h3 className="font-display font-bold text-lg text-foreground group-hover:text-primary transition-colors leading-snug">
          {career.title}
        </h3>

        <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
          {career.summary}
        </p>
      </div>

      <div className="mt-5 pt-3 border-t border-border/60 flex items-center justify-between text-xs text-primary font-semibold">
        <span>Explore Roadmap</span>
        <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </div>
    </motion.div>
  );
};

/* =========================================================================
   2. RoadmapImageViewer
   ========================================================================= */
export const RoadmapImageViewer = ({ career }) => {
  const [imgError, setImgError] = useState(false);
  const rawUrl =
    career?.file_url ||
    career?.imageUrl ||
    career?.image_url ||
    career?.roadmap_image ||
    null;
  const imageUrl = rawUrl && !rawUrl.startsWith("blob:") ? rawUrl : null;

  if (!imageUrl || imgError) {
    return (
      <div className="rounded-xl border border-dashed border-border/80 bg-card/60 p-10 text-center flex flex-col items-center justify-center">
        <ImageIcon className="h-10 w-10 text-muted-foreground/40 mb-3" />
        <h4 className="font-semibold text-sm mb-1">Roadmap Diagram Coming Soon</h4>
        <p className="text-xs text-muted-foreground max-w-sm">
          The visual roadmap diagram is not available yet. Explore the semester subjects and skills below.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full rounded-xl border bg-card/80 overflow-hidden shadow-xs">
      <img
        src={imageUrl}
        alt={`${career?.title || "Career"} Roadmap`}
        onError={() => setImgError(true)}
        className="w-full h-auto object-contain max-h-[85vh] mx-auto block select-none"
        loading="lazy"
      />
    </div>
  );
};


/* =========================================================================
   3. CareerDetailModal
   ========================================================================= */
export const CareerDetailModal = ({ career, isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState("roadmap");

  if (!career) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl lg:max-w-5xl w-full h-[92vh] max-h-[92vh] p-0 overflow-hidden flex flex-col gap-0 border rounded-xl shadow-2xl">
        {/* Header with gradient accent */}
        <div className="bg-hero-gradient p-5 sm:p-6 text-primary-foreground shrink-0 relative">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {career.department && career.department !== "All Departments" && (
              <Badge
                variant="secondary"
                className="bg-white/20 hover:bg-white/30 text-white border-0 text-xs backdrop-blur-sm"
              >
                {career.department}
              </Badge>
            )}
            {career.category && (
              <Badge
                variant="secondary"
                className="bg-white/20 hover:bg-white/30 text-white border-0 text-xs backdrop-blur-sm"
              >
                {career.category}
              </Badge>
            )}
            {career.demandLevel && (
              <Badge className="bg-emerald-500/90 text-white border-0 text-xs flex items-center gap-1">
                <TrendingUp className="h-3 w-3" /> Demand: {career.demandLevel}
              </Badge>
            )}
            {career.file_url && (
              <a
                href={career.file_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white text-primary hover:bg-white/90 text-xs font-semibold shadow-sm transition-colors"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span>Roadmap File</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <DialogTitle className="text-xl sm:text-2xl font-bold tracking-tight text-white mb-1.5">
            {career.title}
          </DialogTitle>
          <DialogDescription className="text-white/90 text-xs sm:text-sm leading-relaxed max-w-2xl line-clamp-2">
            {career.summary}
          </DialogDescription>

          {(career.avgSalary ||
            (career.topRecruiters && career.topRecruiters.length > 0)) && (
            <div className="mt-3 flex flex-wrap items-center gap-4 pt-2.5 border-t border-white/20 text-xs">
              {career.avgSalary && (
                <div className="flex items-center gap-1.5 font-medium">
                  <Briefcase className="h-3.5 w-3.5" /> Average Package:{" "}
                  <span className="font-bold text-white text-xs sm:text-sm">
                    {career.avgSalary}
                  </span>
                </div>
              )}
              {career.topRecruiters && career.topRecruiters.length > 0 && (
                <div className="flex items-center gap-1.5 truncate max-w-md">
                  <Building2 className="h-3.5 w-3.5 shrink-0" />{" "}
                  <span className="truncate">
                    Recruiters: {career.topRecruiters.slice(0, 4).join(", ")} +
                    more
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tabs and Scrollable Content */}
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex-1 flex flex-col min-h-0 w-full overflow-hidden"
        >
          {/* Fixed Tab Navigation Header */}
          <div className="bg-muted/40 border-b p-2 sm:p-3 shrink-0">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger
                value="roadmap"
                className="text-xs sm:text-sm flex items-center gap-1"
              >
                <ImageIcon className="h-3.5 w-3.5 hidden sm:inline" /> Roadmap
                Diagram
              </TabsTrigger>
              <TabsTrigger
                value="skills"
                className="text-xs sm:text-sm flex items-center gap-1"
              >
                <Sparkles className="h-3.5 w-3.5 hidden sm:inline" /> Skills &
                Tools
              </TabsTrigger>
              <TabsTrigger
                value="projects"
                className="text-xs sm:text-sm flex items-center gap-1"
              >
                <Lightbulb className="h-3.5 w-3.5 hidden sm:inline" /> Projects
                & Certs
              </TabsTrigger>
              <TabsTrigger
                value="resources"
                className="text-xs sm:text-sm flex items-center gap-1"
              >
                <ExternalLink className="h-3.5 w-3.5 hidden sm:inline" /> Free
                Resources
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Tab 1: Course Learning Roadmap */}
          <TabsContent
            value="roadmap"
            className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 min-h-0 focus-visible:outline-none"
          >
            <div className="space-y-4">

              {/* Key College Subjects to Master */}
              {career.recommendedCoursesInCollege &&
                career.recommendedCoursesInCollege.length > 0 && (
                  <div className="rounded-lg border p-4 bg-card/60">
                    <h5 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5 text-primary" /> Key
                      College Subjects Connected to this Roadmap
                    </h5>
                    <div className="flex flex-wrap gap-1.5">
                      {career.recommendedCoursesInCollege.map(
                        (subject, idx) => (
                          <Badge
                            key={idx}
                            variant="outline"
                            className="text-xs py-1"
                          >
                            {subject}
                          </Badge>
                        ),
                      )}
                    </div>
                    <div className="mt-2.5">
                      <Link to="/browse" onClick={onClose}>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs text-primary px-1 hover:bg-primary/10"
                        >
                          Find study notes for these subjects →
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}
            </div>
            <div className="h-6" />
          </TabsContent>

          {/* Tab 2: Skills & Tools */}
          <TabsContent
            value="skills"
            className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 min-h-0 focus-visible:outline-none"
          >

            {career.secondarySkills && career.secondarySkills.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                  Secondary & Good-to-Have Skills
                </h4>
                <div className="flex flex-wrap gap-2">
                  {career.secondarySkills.map((skill, idx) => (
                    <Badge
                      key={idx}
                      variant="secondary"
                      className="px-2.5 py-1 text-xs"
                    >
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {career.toolsAndFrameworks &&
              career.toolsAndFrameworks.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                    Industry Tools & Frameworks
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {career.toolsAndFrameworks.map((tool, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-1.5 rounded-md border bg-card px-2.5 py-1.5 text-xs font-medium"
                      >
                        <Layers className="h-3 w-3 text-primary" /> {tool}
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {career.topRecruiters && career.topRecruiters.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                  Top Hiring Companies for this Profile
                </h4>
                <div className="flex flex-wrap gap-2">
                  {career.topRecruiters.map((company, idx) => (
                    <Badge
                      key={idx}
                      variant="outline"
                      className="px-2.5 py-1 text-xs bg-muted/40"
                    >
                      {company}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            <div className="h-6" />
          </TabsContent>

          {/* Tab 3: Projects & Certifications */}
          <TabsContent
            value="projects"
            className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 min-h-0 focus-visible:outline-none"
          >
            {career.projectIdeas && career.projectIdeas.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                  <Lightbulb className="h-3.5 w-3.5 text-amber-500" />{" "}
                  Resume-Worthy Project Ideas
                </h4>
                <div className="space-y-3">
                  {career.projectIdeas.map((project, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border bg-card p-4 hover:border-primary/40 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <h5 className="font-semibold text-sm text-foreground">
                          {project.title}
                        </h5>
                        <Badge
                          variant="secondary"
                          className={`text-[10px] uppercase shrink-0 ${
                            project.difficulty === "Advanced"
                              ? "bg-red-500/10 text-red-600 dark:text-red-400"
                              : project.difficulty === "Intermediate"
                                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                                : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          {project.difficulty}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {project.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {career.keyCertifications &&
              career.keyCertifications.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                    <Award className="h-3.5 w-3.5 text-primary" /> Recognized
                    Industry Certifications
                  </h4>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {career.keyCertifications.map((cert, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border bg-muted/20 p-3 flex flex-col justify-between"
                      >
                        <div>
                          <div className="font-medium text-xs text-foreground mb-0.5">
                            {cert.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Issued by: {cert.issuer}
                          </div>
                        </div>
                        {cert.isFree && (
                          <span className="mt-2 inline-block text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                            ✓ Free / NPTEL Supported
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {(!career.projectIdeas || career.projectIdeas.length === 0) &&
              (!career.keyCertifications ||
                career.keyCertifications.length === 0) && (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  Custom project recommendations and certifications will be
                  listed here as coursework develops.
                </div>
              )}
            <div className="h-6" />
          </TabsContent>

          {/* Tab 4: Free Learning Resources */}
          <TabsContent
            value="resources"
            className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 min-h-0 focus-visible:outline-none"
          >
            <div className="rounded-lg border bg-primary/5 p-3 text-xs text-muted-foreground">
              Curated high-quality free roadmaps, video tutorials, and
              interactive repositories to learn without paywalls.
            </div>

            {career.freeResources && career.freeResources.length > 0 ? (
              <div className="space-y-2.5">
                {career.freeResources.map((res, idx) => (
                  <a
                    key={idx}
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-lg border bg-card p-3.5 hover:bg-muted/50 hover:border-primary/50 transition-all group"
                  >
                    <div>
                      <div className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                        {res.title}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        Platform: {res.platform}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 group-hover:text-primary shrink-0"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </a>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-muted-foreground">
                Official learning links and curated syllabus guides can be
                explored through study notes and course curriculum.
              </div>
            )}
            <div className="h-6" />
          </TabsContent>
        </Tabs>

        {/* Modal Footer */}
        <div className="border-t p-3 sm:p-4 flex items-center justify-between bg-card shrink-0">
          <Link to="/browse" onClick={onClose}>
            <Button variant="outline" size="sm" className="text-xs gap-1.5">
              <BookOpen className="h-3.5 w-3.5" /> Explore Study Materials
            </Button>
          </Link>
          <Button
            onClick={onClose}
            size="sm"
            className="bg-hero-gradient text-white text-xs"
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
