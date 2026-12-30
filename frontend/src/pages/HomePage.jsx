import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import LiveUpdatesTicker from "@/components/LiveUpdatesTicker";
import collegeLogo from "@/assets/college-logo.webp";
import academics400 from "@/assets/home-cards/academics-400.webp";
import academics640 from "@/assets/home-cards/academics-640.webp";
import library400 from "@/assets/home-cards/technical-bodies-400.webp";
import library640 from "@/assets/home-cards/technical-bodies-640.webp";
import studentServices400 from "@/assets/home-cards/student-services-400.webp";
import studentServices640 from "@/assets/home-cards/student-services-640.webp";
import aiMockInterviews400 from "@/assets/home-cards/ai-mock-interviews-400.webp";
import aiMockInterviews640 from "@/assets/home-cards/ai-mock-interviews-640.webp";

const cards = [
  {
    
    title: "Academics",
    desc: "get every academic collect .",
    action: "Access academics",
    to: "/browse",
    alt: "Students reviewing academic notes and classroom materials",
    webpSrcSet: `${academics400} 400w, ${academics640} 640w`,
    fallbackSrc: academics640,
  },
  {
    
    title: "Library",
    desc: "A world of knowledge, always open.",
    action: "Explore Library",
    to: "/library",
    alt: "Modern digital library and research hub with study tables and laptops",
    webpSrcSet: `${library400} 400w, ${library640} 640w`,
    fallbackSrc: library640,
  },
  {
    
    title: "Student services",
    desc: "The right support for your next step.",
    action: "Access student course studies",
    to: "/roadmaps",
    alt: "Mentor guiding college students on career roadmaps and services",
    webpSrcSet: `${studentServices400} 400w, ${studentServices640} 640w`,
    fallbackSrc: studentServices640,
  },
  {
    
    title: "AI Mock Interviews",
    desc: "Practice coding, system design, and behavioral interviews.",
    action: "Start mock interview",
    to: "/mock-interview",
    alt: "Student practicing an AI mock interview on a laptop with headphones",
    webpSrcSet: `${aiMockInterviews400} 400w, ${aiMockInterviews640} 640w`,
    fallbackSrc: aiMockInterviews640,
  },
];

const campusBoardUpdates = [
  {
    tag: "ACADEMICS",
    title: "Keep your semester in focus",
    desc: "Check your timetable, course materials and academic resources.",
    to: "/browse",
  },
  {
    tag: "COURSES",
    title: "Learn at your own pace",
    desc: "Explore structured video courses and track your learning progress.",
    to: "/courses",
  },
  {
    tag: "CAREERS",
    title: "Take your next step",
    desc: "Discover career guidance, workshops and placement resources.",
    to: "/roadmaps",
  },
];

const HomePage = () => {
  return (
    <div className="min-h-full py-4 px-4 md:px-8 max-w-7xl mx-auto space-y-3">
      {/* ================= TOP HEADER BANNER ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-border/60">
        {/* Left/Center: Big College Logo & Name */}
        <div className="flex items-center gap-4 sm:gap-5 flex-1 min-w-0">
          <img
            src={collegeLogo}
            alt="Amrita Sai Unified learning portal Logo"
            width={80}
            height={80}
            decoding="async"
            className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 object-contain"
          />
          <div className="min-w-0">
            <h1 className="font-display font-semibold text-2xl sm:text-3xl lg:text-5xl leading-tight text-foreground tracking-tight">
              AMRITA SAI UNIFIED LEARNING PORTAL
            </h1>
          </div>
        </div>

        {/* Right: Student Portal Badge */}
        <div className="flex items-center shrink-0">
          
        </div>
      </div>

      {/* ================= LIVE UPDATES: EXAM SCHEDULES & UPCOMING EVENTS ================= */}
      <LiveUpdatesTicker />

      {/* ================= SECOND ROW: YOUR CAMPUS. ONE PLACE ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-8 sm:pt-10">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-foreground tracking-tight">
            Our campus. One place.
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Explore your resources and make the most of college life.
          </p>
        </div>
      </div>

      {/* ================= MAIN CONTENT GRID (CARDS + CAMPUS BOARD) ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pt-2">
        {/* Left Column: 4 Resource Cards (2x2) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {cards.map((card, idx) => (
              <div key={card.title}>
                <Link
                  to={card.to}
                  className="group flex flex-col h-full rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-300/80 dark:hover:border-emerald-600/50 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {/* Card Image with Tag Badge */}
                  <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-muted">
                    <picture className="block h-full w-full">
                      {card.avifSrcSet && (
                        <source
                          type="image/avif"
                          srcSet={card.avifSrcSet}
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
                        />
                      )}
                      {card.webpSrcSet && (
                        <source
                          type="image/webp"
                          srcSet={card.webpSrcSet}
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
                        />
                      )}
                      <img
                        src={card.fallbackSrc}
                        alt={card.alt}
                        width={640}
                        height={360}
                        className="h-full w-full object-cover group-hover:scale-103 transition-transform duration-300"
                        loading={idx < 2 ? "eager" : "lazy"}
                        fetchPriority={idx === 0 ? "high" : "auto"}
                        decoding={idx < 2 ? "sync" : "async"}
                      />
                    </picture>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex flex-col justify-between flex-1">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-foreground group-hover:text-primary transition-colors leading-tight">
                        {card.title}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                        {card.desc}
                      </p>
                    </div>

                    {/* Bottom Action Row */}
                    <div className="pt-5 mt-auto flex items-center justify-between text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                      <span>{card.action}</span>
                      <ArrowRight className="h-4 w-4 transform group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>

          <p className="text-xs text-muted-foreground pt-2 font-medium">
            A connected campus. A better college experience.
          </p>
        </div>

        {/* Right Column: Campus Board */}
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs space-y-6">
            {/* Header */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-display text-lg font-semibold text-foreground">
                  Campus board
                </h3>
              </div>
              <p className="text-xs text-muted-foreground">
                A little closer to what&apos;s happening.
              </p>
            </div>

            {/* Updates list */}
            <div className="space-y-4 divide-y divide-border/60">
              {campusBoardUpdates.map((item, i) => (
                <div key={item.tag} className={i > 0 ? "pt-4" : ""}>
                  <Link
                    to={item.to}
                    className="group block space-y-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="text-[10px] font-bold tracking-wider uppercase text-emerald-800 dark:text-emerald-400 block">
                      {item.tag}
                    </span>
                    <h4 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors leading-snug">
                      {item.title}
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {item.desc}
                    </p>
                  </Link>
                </div>
              ))}
            </div>

            {/* Need a hand banner */}
            <div className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 p-4 space-y-1.5">
              <h4 className="text-sm font-semibold text-foreground">Need a hand?</h4>
              <p className="text-xs text-muted-foreground">
                Your campus team is here to help.
              </p>
              <Link
                to="/roadmaps"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-400 hover:underline pt-1 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
              >
                <span>Explore career &amp; study guides</span>
                <ArrowRight className="h-3.5 w-3.5 transform group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ================= FOOTER ================= */}
      <footer className="pt-4 pb-2 border-t border-border/60 text-center">
        <p className="text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} Amrita Sai Institute of Science and Technology. All rights reserved.
        </p>
      </footer>
    </div>
  );
};

export default HomePage;
