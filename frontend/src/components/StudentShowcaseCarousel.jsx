import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";

const STUDENT_HIGHLIGHTS = [
  {
    tag: "LEARNING",
    title: "Structured Free Courses",
    desc: "Watch curated video courses across core engineering topics and track your progress unit by unit.",
    action: "Explore Free Courses",
    to: "/courses",
  },
  {
    tag: "EXAMS",
    title: "Exam Papers & Question Banks",
    desc: "Practice previous year mid, semester, and model papers organized by department and semester.",
    action: "Browse Exam Papers",
    to: "/exam-papers",
  },
  {
    tag: "CAREER",
    title: "ATS Resume Builder",
    desc: "Create a recruiter-ready technical resume with instant ATS scoring and actionable feedback.",
    action: "Open Resume Builder",
    to: "/resume-builder",
  },
  {
    tag: "PLACEMENTS",
    title: "Tech Jobs & Role Match",
    desc: "Upload your resume to discover best-fit software roles, skill gaps, and direct apply links.",
    action: "Explore Tech Jobs",
    to: "/tech-jobs",
  },
];

const QUICK_TIPS = [
  "Start with previous year papers before mid and semester exams.",
  "Keep your resume updated with mini projects and technical skills.",
  "Use Technical Bodies & Amrita Sai Library for verified reference books.",
  "Practice AI Mock Interviews regularly to build confidence for placements.",
];

const StudentShowcaseCarousel = () => {
  return (
    <section
      aria-label="Student quick start resources"
      className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 shadow-xs space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-foreground tracking-tight">
            Student Quick Hub
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Jump straight into the tools you need for exams, learning, and placements.
          </p>
        </div>
      </div>

      {/* Static 4-column Student Resource Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {STUDENT_HIGHLIGHTS.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="group flex flex-col justify-between rounded-xl border border-border/70 bg-background p-4 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-emerald-300/80 dark:hover:border-emerald-600/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div>
              <span className="text-[10px] font-bold tracking-wider uppercase text-emerald-700 dark:text-emerald-400">
                {item.tag}
              </span>
              <h3 className="font-display text-sm sm:text-base font-semibold text-foreground group-hover:text-primary transition-colors mt-1 leading-snug">
                {item.title}
              </h3>
              <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                {item.desc}
              </p>
            </div>

            <div className="pt-4 mt-auto flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-400 group-hover:text-primary transition-colors">
              <span>{item.action}</span>
              <ArrowRight
                className="h-3.5 w-3.5 transform group-hover:translate-x-1 transition-transform"
                aria-hidden="true"
              />
            </div>
          </Link>
        ))}
      </div>

      {/* Compact Study & Placement Tips */}
      <div className="rounded-xl border border-border/60 bg-muted/30 p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-2.5">
          Study &amp; Placement Tips
        </h3>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {QUICK_TIPS.map((tip) => (
            <li
              key={tip}
              className="flex items-start gap-2 text-xs sm:text-sm text-muted-foreground leading-relaxed"
            >
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5"
                aria-hidden="true"
              />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default StudentShowcaseCarousel;
