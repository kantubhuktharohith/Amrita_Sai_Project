import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import notesExamsImg from "@/assets/showcase/notes-exams.jpg";
import coursesLibraryImg from "@/assets/showcase/courses-library.jpg";
import roadmapsResumeImg from "@/assets/showcase/roadmaps-resume.jpg";
import mockInterviewsImg from "@/assets/showcase/mock-interviews.jpg";
import communityAnalyticsImg from "@/assets/showcase/community-analytics.jpg";

const SHOWCASE_SLIDES = [
  {
    step: "01",
    tag: "NOTES & EXAMS",
    title: "All semester notes & past papers in one place",
    desc: "Browse organized, department-wise study notes and previous year question papers before every exam.",
    action: "Browse Notes & Papers",
    to: "/browse",
    image: notesExamsImg,
    alt: "Students organizing semester notes and previous year exam papers on laptops and tablets",
  },
  {
    step: "02",
    tag: "COURSES & LIBRARY",
    title: "Learn faster with free courses & digital library",
    desc: "Watch structured video courses, track your progress, and open reference textbooks anytime.",
    action: "Explore Free Courses",
    to: "/courses",
    image: coursesLibraryImg,
    alt: "Student watching structured video courses alongside digital library textbooks",
  },
  {
    step: "03",
    tag: "ROADMAPS & RESUME",
    title: "Turn your skills into an ATS-ready resume",
    desc: "Follow step-by-step tech career roadmaps and build a recruiter-ready resume with instant feedback.",
    action: "View Career Roadmaps",
    to: "/roadmaps",
    image: roadmapsResumeImg,
    alt: "Step-by-step career roadmap milestones leading to an ATS-friendly resume",
  },
  {
    step: "04",
    tag: "AI MOCK INTERVIEWS",
    title: "Practice placements before the real interview",
    desc: "Sharpen your coding and communication skills with AI mock interviews and placement prep.",
    action: "Try Mock Interviews",
    to: "/mock-interview",
    image: mockInterviewsImg,
    alt: "Student practicing an AI mock interview with code snippets and readiness gauge",
  },
  {
    step: "05",
    tag: "COMMUNITY & STREAK",
    title: "Solve doubts together & track your daily streak",
    desc: "Ask questions in the campus community, help classmates, and monitor your learning analytics.",
    action: "Join Student Community",
    to: "/community",
    image: communityAnalyticsImg,
    alt: "Students collaborating in campus Q&A community with learning analytics and study streak",
  },
];

const LOOP_SLIDES = [...SHOWCASE_SLIDES, ...SHOWCASE_SLIDES];

const StudentShowcaseCarousel = () => {
  return (
    <section
      aria-label="How CampusOrbit helps students"
      className="rounded-2xl border border-border/70 bg-card/80 py-4 sm:py-5 shadow-xs overflow-hidden"
    >
      {/* Header Row */}
      <div className="px-4 sm:px-6 pb-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>BUILT FOR STUDENTS</span>
          </span>
          <h2 className="font-display text-base sm:text-lg font-bold text-foreground tracking-tight">
            How this portal helps you every day
          </h2>
        </div>
        <p className="text-xs text-muted-foreground">
          Click any card to jump straight in
        </p>
      </div>

      {/* Continuous Non-Stop Marquee Track */}
      <div className="relative overflow-hidden">
        {/* Subtle edge fades */}
        <div
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 sm:w-10 bg-gradient-to-r from-card/90 to-transparent"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 sm:w-10 bg-gradient-to-l from-card/90 to-transparent"
          aria-hidden="true"
        />

        <div className="animate-showcase-marquee">
          {LOOP_SLIDES.map((slide, idx) => {
            const isDuplicate = idx >= SHOWCASE_SLIDES.length;
            return (
              <div
                key={`${slide.step}-${idx}`}
                aria-hidden={isDuplicate ? "true" : undefined}
                className="shrink-0 w-[290px] sm:w-[340px] md:w-[370px] pr-4"
              >
                <Link
                  to={slide.to}
                  tabIndex={isDuplicate ? -1 : undefined}
                  className="group flex flex-col h-full rounded-2xl border border-border/70 bg-background overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-300/80 dark:hover:border-emerald-600/50 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-muted">
                    <img
                      src={slide.image}
                      alt={isDuplicate ? "" : slide.alt}
                      width={1280}
                      height={720}
                      loading={idx < 3 ? "eager" : "lazy"}
                      decoding="async"
                      className="h-full w-full object-cover group-hover:scale-103 transition-transform duration-300"
                    />
                    <div className="absolute top-2.5 left-2.5">
                      <span className="rounded-md bg-white/95 dark:bg-black/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-foreground shadow-xs backdrop-blur-xs">
                        {slide.step} &bull; {slide.tag}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 flex flex-col justify-between flex-1">
                    <div>
                      <h3 className="font-display text-sm sm:text-base font-bold text-foreground group-hover:text-primary transition-colors leading-snug">
                        {slide.title}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed line-clamp-2">
                        {slide.desc}
                      </p>
                    </div>

                    <div className="pt-3 mt-auto flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-400 group-hover:text-primary transition-colors">
                      <span>{slide.action}</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transform group-hover:translate-x-1 transition-transform"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default StudentShowcaseCarousel;
