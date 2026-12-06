import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import collegeLogo from "@/assets/college-logo.jpg";
import homeBottomBanner from "@/assets/home-bottom-banner.jpg";
import { motion } from "framer-motion";

const cards = [
  {
    tag: "LEARN",
    title: "Academics",
    desc: "get every academic collect .",
    action: "Access academics",
    to: "/browse",
    image:
      "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?q=75&w=640&auto=format&fit=crop&fm=webp",
    imageBase:
      "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?q=75&auto=format&fit=crop&fm=webp",
  },
  {
    tag: "DISCOVER",
    title: "Digital library",
    desc: "A world of knowledge, always open.",
    action: "Access library",
    to: "/exam-papers",
    image:
      "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?q=75&w=640&auto=format&fit=crop&fm=webp",
    imageBase:
      "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?q=75&auto=format&fit=crop&fm=webp",
  },
  {
    tag: "CONNECT",
    title: "Student services",
    desc: "The right support for your next step.",
    action: "Access student course studies",
    to: "/roadmaps",
    image:
      "https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=75&w=640&auto=format&fit=crop&fm=webp",
    imageBase:
      "https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=75&auto=format&fit=crop&fm=webp",
  },
  {
    tag: "GROW",
    title: "Collaborate and Get support",
    desc: "Build your skills. Find your future.",
    action: "Access and get community support",
    to: "/community",
    image:
      "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=75&w=640&auto=format&fit=crop&fm=webp",
    imageBase:
      "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=75&auto=format&fit=crop&fm=webp",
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
      <motion.div
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-border/60"
      >
        {/* Left: Amrita Sai Brand info */}
        <div className="flex items-center gap-3.5 shrink-0">
          <img
            src={collegeLogo}
            alt="Amrita Sai College Logo"
            width={48}
            height={48}
            decoding="async"
            className="h-12 w-12 rounded-xl object-cover ring-1 ring-border/80 shadow-xs"
          />
          <div className="lg:border-r border-border/80 lg:pr-5">
            <h2 className="font-display font-bold text-base leading-tight text-foreground tracking-tight">
              AMRITA SAI
            </h2>
            <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
              Institute of science and technology.
            </p>
          </div>
        </div>

        {/* Center: Title & Description */}
        <div className="flex-1 lg:px-4">
          <span className="text-[10px] font-bold tracking-widest text-primary uppercase block">
            CAMPUS ORBIT
          </span>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-foreground leading-tight">
            AMRITA SAI INTERACT
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Collect every resource from outcome at interact and Digital Access
          </p>
        </div>

        {/* Right: Student Portal Badge */}
        <div className="flex items-center shrink-0">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 shadow-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Student portal</span>
          </div>
        </div>
      </motion.div>

      {/* ================= SECOND ROW: YOUR CAMPUS. ONE PLACE ================= */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1"
      >
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
            Your campus. One place.
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Explore your resources and make the most of college life.
          </p>
        </div>
        <div>
          <span className="inline-flex items-center rounded-full bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            QUICK ACCESS
          </span>
        </div>
      </motion.div>

      {/* ================= MAIN CONTENT GRID (CARDS + CAMPUS BOARD) ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pt-2">
        {/* Left Column: 4 Resource Cards (2x2) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {cards.map((card, idx) => (
              <motion.div
                key={card.title}
                initial={idx === 0 ? false : { opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx === 0 ? 0 : 0.08 * idx }}
              >
                <Link
                  to={card.to}
                  className="group flex flex-col h-full rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-300/80 dark:hover:border-emerald-600/50 transition-all duration-200"
                >
                  {/* Card Image with Tag Badge */}
                  <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-muted">
                    <img
                      src={card.image}
                      srcSet={`${card.imageBase}&w=400 400w, ${card.imageBase}&w=640 640w, ${card.imageBase}&w=800 800w`}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
                      alt={card.title}
                      width={640}
                      height={384}
                      className="h-full w-full object-cover group-hover:scale-103 transition-transform duration-300"
                      loading={idx === 0 ? "eager" : "lazy"}
                      fetchpriority={idx === 0 ? "high" : "auto"}
                      decoding={idx === 0 ? "sync" : "async"}
                    />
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
                      <ArrowRight className="h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>

          <p className="text-xs text-muted-foreground pt-2 font-medium">
            A connected campus. A better college experience.
          </p>
        </div>

        {/* Right Column: Campus Board */}
        <motion.div
          initial={{ opacity: 0, x: 15 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
          className="lg:col-span-4"
        >
          <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs space-y-6">
            {/* Header */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-display text-lg font-bold text-foreground">
                  Campus board
                </h3>
                <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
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
                  <Link to={item.to} className="group block space-y-1">
                    <span className="text-[10px] font-bold tracking-wider uppercase text-emerald-700 dark:text-emerald-400 block">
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
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline pt-1 group"
              >
                <span>Visit help &amp; support</span>
                <ArrowRight className="h-3.5 w-3.5 transform group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ================= BOTTOM BANNER IMAGE ================= */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="pt-2"
      >
        <div className="rounded-2xl border border-border/70 bg-white overflow-hidden shadow-xs">
          <img
            src={homeBottomBanner}
            alt="Amrita Sai — Education is the passport to the future"
            width={1024}
            height={544}
            className="w-full h-auto object-contain"
            loading="lazy"
            decoding="async"
          />
        </div>
      </motion.div>
    </div>
  );
};

export default HomePage;
