import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import StudentShowcaseCarousel from "@/components/StudentShowcaseCarousel";
import collegeLogo from "@/assets/college-logo.webp";
import homeBottomBannerWebp from "@/assets/home-bottom-banner.webp";
import homeBottomBanner720Webp from "@/assets/home-bottom-banner-720.webp";
import homeBottomBanner640Webp from "@/assets/home-bottom-banner-640.webp";
import homeBottomBannerAvif from "@/assets/home-bottom-banner.avif";
import homeBottomBanner720Avif from "@/assets/home-bottom-banner-720.avif";
import homeBottomBanner640Avif from "@/assets/home-bottom-banner-640.avif";
import library400Webp from "@/assets/cards/library-400.webp";
import library640Webp from "@/assets/cards/library-640.webp";
import library400Avif from "@/assets/cards/library-400.avif";
import library640Avif from "@/assets/cards/library-640.avif";
import services400Webp from "@/assets/cards/services-400.webp";
import services640Webp from "@/assets/cards/services-640.webp";
import services400Avif from "@/assets/cards/services-400.avif";
import services640Avif from "@/assets/cards/services-640.avif";
import community400Webp from "@/assets/cards/community-400.webp";
import community640Webp from "@/assets/cards/community-640.webp";
import community400Avif from "@/assets/cards/community-400.avif";
import community640Avif from "@/assets/cards/community-640.avif";

const cards = [
  {
    tag: "LEARN",
    title: "Academics",
    desc: "get every academic collect .",
    action: "Access academics",
    to: "/browse",
    alt: "Students reviewing academic notes and classroom materials",
    avifSrcSet:
      "/images/hero-academics-400.avif 400w, /images/hero-academics-640.avif 640w",
    webpSrcSet:
      "/images/hero-academics-400.webp 400w, /images/hero-academics-640.webp 640w",
    fallbackSrc: "/images/hero-academics-640.webp",
  },
  {
    tag: "DISCOVER",
    title: "Library",
    desc: "A world of knowledge, always open.",
    action: "Access library",
    to: "/library",
    alt: "Digital library shelves with textbooks and exam papers",
    avifSrcSet: `${library400Avif} 400w, ${library640Avif} 640w`,
    webpSrcSet: `${library400Webp} 400w, ${library640Webp} 640w`,
    fallbackSrc: library640Webp,
  },
  {
    tag: "CONNECT",
    title: "Student services",
    desc: "The right support for your next step.",
    action: "Access student course studies",
    to: "/roadmaps",
    alt: "Students collaborating on career roadmaps and services",
    avifSrcSet: `${services400Avif} 400w, ${services640Avif} 640w`,
    webpSrcSet: `${services400Webp} 400w, ${services640Webp} 640w`,
    fallbackSrc: services640Webp,
  },
  {
    tag: "GROW",
    title: "Collaborate and Get support",
    desc: "Build your skills. Find your future.",
    action: "Access and get community support",
    to: "/community",
    alt: "Students discussing and supporting each other in the campus community",
    avifSrcSet: `${community400Avif} 400w, ${community640Avif} 640w`,
    webpSrcSet: `${community400Webp} 400w, ${community640Webp} 640w`,
    fallbackSrc: community640Webp,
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
    tag: "CAMPUS LIFE",
    title: "Find your people",
    desc: "Explore student clubs, activities and opportunities to get involved.",
    to: "/community",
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
    <div className="min-h-full py-6 px-4 md:px-8 max-w-7xl mx-auto space-y-6">
      {/* ================= TOP HEADER BANNER ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border/60">
        {/* Left/Center: Big College Logo & Name */}
        <div className="flex items-center gap-4 sm:gap-5 flex-1 min-w-0">
          <img
            src={collegeLogo}
            alt="Amrita Sai Institute of Science and Technology Logo"
            width={80}
            height={80}
            decoding="async"
            className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-2xl object-cover ring-1 ring-border/80 shadow-sm"
          />
          <div className="min-w-0">
            <h1 className="font-display font-bold text-2xl sm:text-3xl lg:text-5xl leading-tight text-foreground tracking-tight">
              AMRITA SAI
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground font-medium mt-1">
              Institute of Science and Technology
            </p>
          </div>
        </div>

        {/* Right: Student Portal Badge */}
        <div className="flex items-center shrink-0">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 shadow-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
            <span>Student portal</span>
          </div>
        </div>
      </div>

      {/* ================= STUDENT SHOWCASE (NON-STOP SCROLL) ================= */}
      <StudentShowcaseCarousel />

      {/* ================= SECOND ROW: YOUR CAMPUS. ONE PLACE ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
            Our campus. One place.
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Explore your resources and make the most of college life.
          </p>
        </div>
        <div>
          <span className="inline-flex items-center rounded-full bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
            QUICK ACCESS
          </span>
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
                      <source
                        type="image/avif"
                        srcSet={card.avifSrcSet}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
                      />
                      <source
                        type="image/webp"
                        srcSet={card.webpSrcSet}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
                      />
                      <img
                        src={card.fallbackSrc}
                        alt={card.alt}
                        width={640}
                        height={384}
                        className="h-full w-full object-cover group-hover:scale-103 transition-transform duration-300"
                        loading={idx < 2 ? "eager" : "lazy"}
                        fetchpriority={idx === 0 ? "high" : "auto"}
                        decoding={idx < 2 ? "sync" : "async"}
                      />
                    </picture>
                    <div className="absolute top-3 left-3">
                      <span className="rounded-md bg-white/95 dark:bg-black/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-foreground shadow-xs backdrop-blur-xs">
                        {card.tag}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex flex-col justify-between flex-1">
                    <div>
                      <h3 className="font-display text-lg font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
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
                <h3 className="font-display text-lg font-bold text-foreground">
                  Campus board
                </h3>
                <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  SAMPLE UPDATES
                </span>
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
                    <h4 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors leading-snug">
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
              <h4 className="text-sm font-bold text-foreground">Need a hand?</h4>
              <p className="text-xs text-muted-foreground">
                Your campus team is here to help.
              </p>
              <Link
                to="/community"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-400 hover:underline pt-1 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
              >
                <span>Visit help &amp; support</span>
                <ArrowRight className="h-3.5 w-3.5 transform group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ================= BOTTOM BANNER IMAGE ================= */}
      <div className="pt-2">
        <div className="rounded-2xl border border-border/70 bg-white overflow-hidden shadow-xs">
          <picture className="block w-full">
            <source
              type="image/avif"
              srcSet={`${homeBottomBanner640Avif} 640w, ${homeBottomBanner720Avif} 720w, ${homeBottomBannerAvif} 1024w`}
              sizes="(max-width: 640px) 100vw, 1024px"
            />
            <source
              type="image/webp"
              srcSet={`${homeBottomBanner640Webp} 640w, ${homeBottomBanner720Webp} 720w, ${homeBottomBannerWebp} 1024w`}
              sizes="(max-width: 640px) 100vw, 1024px"
            />
            <img
              src={homeBottomBannerWebp}
              alt="Amrita Sai — Education is the passport to the future"
              width={1024}
              height={544}
              className="w-full h-auto object-contain"
              loading="lazy"
              decoding="async"
            />
          </picture>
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
