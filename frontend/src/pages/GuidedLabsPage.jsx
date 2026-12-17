import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  FlaskConical,
  Code2,
  ShieldCheck,
  BrainCircuit,
  Activity,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";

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
    image: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80",
  },
  {
    id: "cyber",
    tag: "SECURITY",
    title: "Cyber",
    desc: "Hands-on ethical hacking rooms, Linux wargames, OWASP security, and CTF challenges.",
    action: "Explore Cyber labs",
    image: "https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&auto=format&fit=crop&q=80",
  },
  {
    id: "ai",
    tag: "AI & DATA SCIENCE",
    title: "AI/ML",
    desc: "Interactive Python, Machine Learning, Deep Learning, and LLM notebooks with free GPUs.",
    action: "Explore AI/ML labs",
    image: "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&auto=format&fit=crop&q=80",
  },
  {
    id: "stat",
    tag: "SIMULATIONS",
    title: "Stat Simulation",
    desc: "Visual probability distributions, Monte Carlo models, RStudio cloud, and STEM simulations.",
    action: "Explore Stat Simulation labs",
    image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80",
  },
];

const GuidedLabsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get("category") || "all";
  const [selectedCategory, setSelectedCategory] = useState(
    LAB_CATEGORIES.some((c) => c.id === initialCat) ? initialCat : "all"
  );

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

  const activeCategoryMeta = LAB_CATEGORIES.find(
    (c) => c.id === selectedCategory
  );
  const ActiveIcon = activeCategoryMeta?.icon || FlaskConical;

  return (
    <div className="bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card/50">
        <div className="container mx-auto max-w-7xl px-4 py-3.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Guided Labs
          </h1>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto max-w-7xl px-4 py-5 space-y-5">
        {selectedCategory === "all" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {OVERVIEW_CARDS.map((card, idx) => (
              <button
                key={card.id}
                type="button"
                onClick={() => handleCategoryChange(card.id)}
                className="group text-left flex flex-col h-full rounded-xl border border-border/70 bg-card overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-300/80 dark:hover:border-emerald-600/50 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="relative h-28 sm:h-32 w-full overflow-hidden bg-muted">
                  <img
                    src={card.image}
                    alt={card.title}
                    className="h-full w-full object-cover group-hover:scale-103 transition-transform duration-300"
                    loading={idx < 2 ? "eager" : "lazy"}
                  />
                  <div className="absolute top-2.5 left-2.5">
                    <span className="rounded-md bg-white/95 dark:bg-black/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-foreground shadow-xs backdrop-blur-xs">
                      {card.tag}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 flex flex-col justify-between flex-1 w-full">
                  <div>
                    <h2 className="font-display text-base font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
                      {card.title}
                    </h2>
                    <p className="text-xs text-muted-foreground mt-1 leading-snug line-clamp-2">
                      {card.desc}
                    </p>
                  </div>

                  <div className="pt-3 mt-auto flex items-center justify-between text-xs font-semibold text-foreground group-hover:text-primary transition-colors w-full">
                    <span>{card.action}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transform group-hover:translate-x-1 transition-transform"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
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

            <div className="rounded-2xl border border-dashed border-border bg-card/50 p-14 text-center">
              <ActiveIcon
                className="h-9 w-9 text-muted-foreground mx-auto mb-3"
                aria-hidden="true"
              />
              <h2 className="font-display text-xl font-bold text-foreground">
                {activeCategoryMeta?.label} Labs
              </h2>
              <p className="text-sm text-muted-foreground mt-1.5">
                No labs have been added yet.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GuidedLabsPage;
