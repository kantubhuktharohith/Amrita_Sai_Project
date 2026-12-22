import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import freeCoursesImg from "@/assets/home-cards/free-courses.jpg";
import examPapersImg from "@/assets/home-cards/exam-papers.jpg";
import resumeBuilderImg from "@/assets/home-cards/resume-builder.jpg";
import techJobsImg from "@/assets/home-cards/tech-jobs.jpg";

const SHOWCASE_SLIDES = [
  {
    title: "Learn faster with structured video courses",
    desc: "Watch free curated video courses across engineering topics and track your learning progress.",
    action: "Explore Free Courses",
    to: "/courses",
    image: freeCoursesImg,
    alt: "Student watching structured video courses with headphones at a sunlit desk",
  },
  {
    title: "Previous year papers & question banks",
    desc: "Practice mid, semester, and model question papers organized across departments and semesters.",
    action: "Browse Exam Papers",
    to: "/exam-papers",
    image: examPapersImg,
    alt: "Neatly stacked exam question papers with calculator and highlighter on a study desk",
  },
  {
    title: "Build an ATS-ready technical resume",
    desc: "Create a recruiter-ready resume with instant ATS scoring and actionable improvement feedback.",
    action: "Open Resume Builder",
    to: "/resume-builder",
    image: resumeBuilderImg,
    alt: "Clean printed resume layout beside a sleek laptop on a sunlit desk",
  },
  {
    title: "Match your resume to real tech roles",
    desc: "Upload your resume to discover best-fit software roles, skill gaps, and direct apply links.",
    action: "Explore Tech Jobs",
    to: "/tech-jobs",
    image: techJobsImg,
    alt: "Software developer working on a laptop inside a bright modern tech office",
  },
];

const LOOP_SLIDES = [...SHOWCASE_SLIDES, ...SHOWCASE_SLIDES];

const StudentShowcaseCarousel = () => {
  return (
    <section
      aria-label="How CampusOrbit helps students"
      className="rounded-2xl border border-border/70 bg-card/80 py-4 sm:py-5 shadow-xs overflow-hidden"
    >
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
                  </div>

                  <div className="p-4 flex flex-col justify-between flex-1">
                    <div>
                      <h3 className="font-display text-sm sm:text-base font-semibold text-foreground group-hover:text-primary transition-colors leading-snug">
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
