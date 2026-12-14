import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { studentPerksStore } from "@/lib/studentPerksStore";
import {
  Award,
  Bookmark,
  CheckCircle2,
  Cloud,
  Code2,
  ExternalLink,
  Mail,
  Palette,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const CATEGORIES = [
  { id: "all", label: "All Perks" },
  { id: "ai", label: "AI Tools" },
  { id: "dev", label: "Developer & Coding" },
  { id: "cloud", label: "Cloud & Hosting" },
  { id: "design", label: "Design & Productivity" },
];

const CATEGORY_ICONS = {
  ai: Sparkles,
  dev: Code2,
  cloud: Cloud,
  design: Palette,
};

const StudentPerksPage = () => {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [savedIds, setSavedIds] = useState(() => {
    try {
      const raw = localStorage.getItem("saved_student_perks");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const { data: perks = [] } = useQuery({
    queryKey: ["student-perks"],
    queryFn: () => studentPerksStore.fetchStudentPerks(),
    initialData: () => studentPerksStore.getStudentPerks(),
    staleTime: 2 * 60 * 1000,
  });

  const filteredPerks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return perks.filter((perk) => {
      const matchesCategory =
        selectedCategory === "all" || perk.category === selectedCategory;
      const matchesQuery =
        !q ||
        (perk.name || "").toLowerCase().includes(q) ||
        (perk.provider || "").toLowerCase().includes(q) ||
        (perk.benefit || "").toLowerCase().includes(q) ||
        (perk.badge || "").toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [perks, selectedCategory, searchQuery]);

  const toggleSave = (id, name) => {
    setSavedIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem("saved_student_perks", JSON.stringify(next));
      } catch {
        /* ignore storage errors */
      }
      if (exists) {
        toast.info(`Removed "${name}" from saved perks`);
      } else {
        toast.success(`Saved "${name}" to your checklist`);
      }
      return next;
    });
  };

  return (
    <div className="container max-w-7xl mx-auto px-4 py-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="rounded-2xl border border-emerald-200/70 dark:border-emerald-800/50 bg-emerald-50/60 dark:bg-emerald-950/30 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              <Mail className="h-3 w-3" aria-hidden="true" />
              <span>STUDENT EMAIL BENEFITS</span>
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
              Free AI Tools &amp; Perks with Your Student Email
            </h1>
            
          </div>
          <div className="shrink-0 flex items-center gap-2 rounded-xl border border-border/70 bg-card px-4 py-2.5 shadow-xs">
            <Award className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold text-foreground">
                {perks.length} Verified Perks
              </p>
              <p className="text-[11px] text-muted-foreground">
                {savedIds.length} saved in checklist
              </p>
            </div>
          </div>
        </div>

        {/* 3-Step Quick Guide */}
        
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 ${
                selectedCategory === cat.id
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-card border text-muted-foreground hover:text-foreground hover:bg-accent/50"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search AI tools, cloud, IDEs..."
            className="pl-9 pr-8 rounded-xl bg-card"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Perks Grid */}
      {filteredPerks.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPerks.map((perk) => {
            const Icon = CATEGORY_ICONS[perk.category] || Sparkles;
            const isSaved = savedIds.includes(perk.id);
            return (
              <div
                key={perk.id}
                className="group flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-5 shadow-xs hover:border-emerald-300/80 dark:hover:border-emerald-600/50 hover:shadow-md transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/40">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <Badge
                          variant="secondary"
                          className="text-[10px] font-semibold"
                        >
                          {perk.badge}
                        </Badge>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {perk.provider}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleSave(perk.id, perk.name)}
                      aria-label={
                        isSaved
                          ? `Remove ${perk.name} from checklist`
                          : `Save ${perk.name} to checklist`
                      }
                      title={isSaved ? "Saved" : "Save to checklist"}
                      className={`p-1.5 rounded-lg border shrink-0 transition-colors ${
                        isSaved
                          ? "bg-primary text-primary-foreground border-primary"
                          : "text-muted-foreground hover:text-foreground border-border"
                      }`}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`}
                      />
                    </button>
                  </div>

                  <div>
                    <h2 className="font-display text-base font-bold text-foreground group-hover:text-primary transition-colors">
                      {perk.name}
                    </h2>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                      {perk.benefit}
                    </p>
                  </div>

                  <p className="text-[11px] text-muted-foreground bg-muted/50 rounded-lg px-3 py-2 border border-border/50">
                    <span className="font-semibold text-foreground">How to claim: </span>
                    {perk.how_to_claim || perk.howToClaim}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t flex items-center justify-end">
                  <a
                    href={perk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground px-3.5 py-2 text-xs font-semibold transition-colors"
                  >
                    <span>Open Official Offer</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-14 px-4 rounded-2xl border bg-card/50">
          <Sparkles className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-foreground">
            No matching student perks found
          </h3>
          <p className="text-xs text-muted-foreground mt-1">
            Try clearing your search or switching back to All Perks.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSelectedCategory("all");
              setSearchQuery("");
            }}
            className="mt-3 rounded-xl"
          >
            Show All Perks
          </Button>
        </div>
      )}
    </div>
  );
};

export default StudentPerksPage;
