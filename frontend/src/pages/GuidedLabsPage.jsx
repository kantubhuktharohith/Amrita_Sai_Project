import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  FlaskConical,
  Code2,
  ShieldCheck,
  BrainCircuit,
  Activity,
  Search,
  X,
  Sparkles,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import coursesLibraryImg from "@/assets/showcase/courses-library.jpg";
import mockInterviewsImg from "@/assets/showcase/mock-interviews.jpg";
import roadmapsResumeImg from "@/assets/showcase/roadmaps-resume.jpg";
import notesExamsImg from "@/assets/showcase/notes-exams.jpg";
import services640Webp from "@/assets/cards/services-640.webp";
import library640Webp from "@/assets/cards/library-640.webp";

const LAB_CATEGORIES = [
  { id: "all", label: "All Labs", icon: FlaskConical },
  { id: "programming", label: "Programming", icon: Code2 },
  { id: "cyber", label: "Cyber", icon: ShieldCheck },
  { id: "ai", label: "AI/ML", icon: BrainCircuit },
  { id: "stat", label: "Stat Simulation", icon: Activity },
];

const OVERVIEW_CARDS = [
  {
    id: "programming",
    tag: "CODE & CLOUD",
    title: "Programming",
    desc: "Practice full-stack web development, Git workflows, CI/CD, and cloud sandboxes.",
    action: "Explore Programming labs",
    image: coursesLibraryImg,
  },
  {
    id: "cyber",
    tag: "SECURITY",
    title: "Cyber",
    desc: "Hands-on ethical hacking rooms, Linux wargames, OWASP security, and CTF challenges.",
    action: "Explore Cyber labs",
    image: mockInterviewsImg,
  },
  {
    id: "ai",
    tag: "AI & DATA SCIENCE",
    title: "AI/ML",
    desc: "Interactive Python, Machine Learning, Deep Learning, and LLM notebooks with free GPUs.",
    action: "Explore AI/ML labs",
    image: roadmapsResumeImg,
  },
  {
    id: "stat",
    tag: "SIMULATIONS",
    title: "Stat Simulation",
    desc: "Visual probability distributions, Monte Carlo models, RStudio cloud, and STEM simulations.",
    action: "Explore Stat Simulation labs",
    image: services640Webp,
  },
];

const GUIDED_LABS = [
  {
    id: "freecodecamp-labs",
    title: "freeCodeCamp Interactive Coding Labs",
    tag: "PROGRAMMING",
    category: "programming",
    desc: "Step-by-step browser-based coding labs for HTML, CSS, JavaScript, React, Node.js, Python, and SQL.",
    action: "Launch programming lab",
    image: coursesLibraryImg,
    url: "https://www.freecodecamp.org/learn/",
  },
  {
    id: "github-skills",
    title: "GitHub Skills Interactive Courses",
    tag: "GIT & CI/CD",
    category: "programming",
    desc: "Learn Git workflows, Pull Requests, and GitHub Actions directly inside real repositories with automated feedback.",
    action: "Open GitHub Skills",
    image: roadmapsResumeImg,
    url: "https://skills.github.com/",
  },
  {
    id: "google-cloud-skills-boost",
    title: "Google Cloud Skills Boost Labs",
    tag: "CLOUD LABS",
    category: "programming",
    desc: "Hands-on interactive cloud labs covering Kubernetes, Cloud Run, Docker, and Terraform in GCP sandboxes.",
    action: "Launch cloud sandbox",
    image: services640Webp,
    url: "https://www.cloudskillsboost.google/",
  },
  {
    id: "tryhackme-labs",
    title: "TryHackMe Guided Cybersecurity Rooms",
    tag: "CYBERSECURITY",
    category: "cyber",
    desc: "Browser-based Kali Linux attack boxes and guided rooms for networking, Linux, OWASP Top 10, and ethical hacking.",
    action: "Open cyber rooms",
    image: mockInterviewsImg,
    url: "https://tryhackme.com/hacktivities",
  },
  {
    id: "overthewire-linux",
    title: "OverTheWire Bandit Linux Wargames",
    tag: "LINUX & SSH",
    category: "cyber",
    desc: "Hands-on terminal challenges to master Linux commands, SSH, file permissions, pipes, and security basics.",
    action: "Start wargame lab",
    image: library640Webp,
    url: "https://overthewire.org/wargames/bandit/",
  },
  {
    id: "picoctf-gym",
    title: "picoCTF Practice Gym",
    tag: "CTF LABS",
    category: "cyber",
    desc: "Guided Capture-The-Flag challenges in cryptography, reverse engineering, web exploitation, and forensics.",
    action: "Enter CTF gym",
    image: notesExamsImg,
    url: "https://play.picoctf.org/practice",
  },
  {
    id: "kaggle-learn-labs",
    title: "Kaggle Learn & GPU Notebooks",
    tag: "AI / ML",
    category: "ai",
    desc: "Interactive Python, Pandas, Machine Learning, and Deep Learning labs with free cloud GPU & TPU runtimes.",
    action: "Launch AI notebook",
    image: mockInterviewsImg,
    url: "https://www.kaggle.com/learn",
  },
  {
    id: "huggingface-courses",
    title: "Hugging Face Practical AI Labs",
    tag: "NLP & LLMs",
    category: "ai",
    desc: "Guided Colab & Spaces labs for Transformers, NLP, Diffusion models, and building AI agents with open models.",
    action: "Explore AI labs",
    image: coursesLibraryImg,
    url: "https://huggingface.co/learn",
  },
  {
    id: "google-ml-crash-course",
    title: "Google Machine Learning Crash Course",
    tag: "TENSORFLOW",
    category: "ai",
    desc: "Interactive TensorFlow & Keras Colab exercises covering regression, neural networks, and embeddings.",
    action: "Start ML crash course",
    image: roadmapsResumeImg,
    url: "https://developers.google.com/machine-learning/crash-course",
  },
  {
    id: "seeing-theory-stat",
    title: "Seeing Theory — Probability & Statistics",
    tag: "STAT SIMULATION",
    category: "stat",
    desc: "Visual, interactive statistical simulations for probability distributions, Bayes' theorem, and regression.",
    action: "Open stat visuals",
    image: services640Webp,
    url: "https://seeing-theory.brown.edu/",
  },
  {
    id: "phet-simulations",
    title: "PhET Interactive Math & Stat Simulations",
    tag: "LIVE SIMULATOR",
    category: "stat",
    desc: "Interactive simulations for Plinko probability, curve fitting, least-squares regression, and STEM labs.",
    action: "Launch simulator",
    image: notesExamsImg,
    url: "https://phet.colorado.edu/en/simulations/filter?subjects=math,statistics",
  },
  {
    id: "posit-cloud-r",
    title: "Posit Cloud (RStudio) Statistical Labs",
    tag: "R & MODELING",
    category: "stat",
    desc: "Run R, ggplot2, Monte Carlo simulations, and statistical modeling notebooks directly in your browser.",
    action: "Open Posit Cloud",
    image: library640Webp,
    url: "https://posit.cloud/",
  },
];

const GuidedLabsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get("category") || "all";
  const [selectedCategory, setSelectedCategory] = useState(
    LAB_CATEGORIES.some((c) => c.id === initialCat) ? initialCat : "all"
  );
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const urlCat = searchParams.get("category") || "all";
    if (LAB_CATEGORIES.some((c) => c.id === urlCat)) {
      setSelectedCategory(urlCat);
    }
  }, [searchParams]);

  const handleCategoryChange = (catId) => {
    setSelectedCategory(catId);
    if (catId === "all") {
      setSearchParams({});
    } else {
      setSearchParams({ category: catId });
    }
  };

  const showCategoryOverview =
    selectedCategory === "all" && searchQuery.trim() === "";

  const filteredLabs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GUIDED_LABS.filter((lab) => {
      if (selectedCategory !== "all" && lab.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        lab.title.toLowerCase().includes(q) ||
        lab.tag.toLowerCase().includes(q) ||
        lab.desc.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="border-b border-border bg-card/50">
        <div className="container mx-auto max-w-7xl px-4 py-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              Guided Labs
            </h1>

            <div className="relative w-full sm:w-72">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search labs..."
                className="pl-9 pr-8 h-9 text-sm"
                aria-label="Search guided labs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto max-w-7xl px-4 py-8 space-y-6">
        {showCategoryOverview ? (
          /* 2x2 Category Cards matching sketch */
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {OVERVIEW_CARDS.map((card, idx) => (
              <button
                key={card.id}
                type="button"
                onClick={() => handleCategoryChange(card.id)}
                className="group text-left flex flex-col h-full rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-300/80 dark:hover:border-emerald-600/50 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="relative h-44 sm:h-52 w-full overflow-hidden bg-muted">
                  <img
                    src={card.image}
                    alt={card.title}
                    className="h-full w-full object-cover group-hover:scale-103 transition-transform duration-300"
                    loading={idx < 2 ? "eager" : "lazy"}
                  />
                  <div className="absolute top-3 left-3">
                    <span className="rounded-md bg-white/95 dark:bg-black/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-foreground shadow-xs backdrop-blur-xs">
                      {card.tag}
                    </span>
                  </div>
                </div>

                <div className="p-5 flex flex-col justify-between flex-1 w-full">
                  <div>
                    <h2 className="font-display text-lg font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
                      {card.title}
                    </h2>
                    <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                      {card.desc}
                    </p>
                  </div>

                  <div className="pt-5 mt-auto flex items-center justify-between text-xs font-semibold text-foreground group-hover:text-primary transition-colors w-full">
                    <span>{card.action}</span>
                    <ArrowRight
                      className="h-4 w-4 transform group-hover:translate-x-1 transition-transform"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : filteredLabs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center">
            <Sparkles className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
            <h2 className="font-display text-lg font-semibold text-foreground">
              No matching guided labs found
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Try clearing your search or switching to All Labs.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                handleCategoryChange("all");
                setSearchQuery("");
              }}
            >
              Reset filters
            </Button>
          </div>
        ) : (
          <>
            {selectedCategory !== "all" && (
              <div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleCategoryChange("all")}
                  className="gap-1.5 text-muted-foreground hover:text-foreground -ml-2"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back to Guided Labs
                </Button>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredLabs.map((lab, idx) => (
                <a
                  key={lab.id}
                  href={lab.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col h-full rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-300/80 dark:hover:border-emerald-600/50 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="relative h-44 w-full overflow-hidden bg-muted">
                    <img
                      src={lab.image}
                      alt={lab.title}
                      className="h-full w-full object-cover group-hover:scale-103 transition-transform duration-300"
                      loading={idx < 3 ? "eager" : "lazy"}
                    />
                    <div className="absolute top-3 left-3">
                      <span className="rounded-md bg-white/95 dark:bg-black/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-foreground shadow-xs backdrop-blur-xs">
                        {lab.tag}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 flex flex-col justify-between flex-1">
                    <div>
                      <h2 className="font-display text-lg font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
                        {lab.title}
                      </h2>
                      <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                        {lab.desc}
                      </p>
                    </div>

                    <div className="pt-5 mt-auto flex items-center justify-between text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                      <span>{lab.action}</span>
                      <ArrowRight
                        className="h-4 w-4 transform group-hover:translate-x-1 transition-transform"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default GuidedLabsPage;
