import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { roadmapsStore } from "@/lib/roadmapsStore";
import { CareerPathCard } from "@/components/CareerComponents";
import {
  CheckCircle2,
  Compass,
  GitBranch,
  HelpCircle,
  Search,
} from "lucide-react";

const TABS = [
  {
    id: "repositories",
    label: "Open Source & Software Repository",
    icon: GitBranch,
  },
  { id: "roadmaps", label: "Roadmaps", icon: Compass },
];

const COLLEGE_OPEN_SOURCE_URL = (
  import.meta.env.VITE_OPEN_SOURCE_URL ||
  "https://open-source-jet.vercel.app/Open.html"
).trim();

const OPEN_SOURCE_KEY_POINTS = [
  "Learn from real-world codebases written by experienced developers instead of relying only on textbook examples.",
  "Build a strong, verifiable portfolio of projects and contributions that stands out during campus placements and internships.",
  "Collaborate with peers using Git, pull requests, code reviews, and issue tracking—the same workflow used in software teams.",
  "Use free, reliable open-source tools, libraries, and frameworks for labs, mini projects, and final-year projects.",
  "Sharpen problem-solving, debugging, and documentation skills by exploring and improving existing software.",
  "Discover mentorship, hackathons, and community programs like Google Summer of Code and campus developer clubs.",
];

const CareerGuidancePage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "repositories";
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : "repositories"
  );
  const [search, setSearch] = useState("");

  useEffect(() => {
    const urlTab = searchParams.get("tab");
    if (urlTab && TABS.some((t) => t.id === urlTab)) {
      setActiveTab(urlTab);
    } else if (!urlTab) {
      setActiveTab("repositories");
    }
  }, [searchParams]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams(tabId === "repositories" ? {} : { tab: tabId });
  };

  const handleOpenDetail = (career) => {
    navigate(`/roadmap/${career.id}`);
  };

  // Fetch career roadmaps from database
  const { data: allRoadmaps = [] } = useQuery({
    queryKey: ["database-roadmaps"],
    queryFn: () => roadmapsStore.fetchRoadmaps(),
    initialData: () => {
      const cached = roadmapsStore.getRoadmaps();
      return cached.length > 0 ? cached : undefined;
    },
    staleTime: 0,
    refetchOnMount: "always",
    enabled: activeTab === "roadmaps",
  });

  const filteredCareers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRoadmaps.filter((path) => {
      const matchesSearch =
        !q ||
        path.title?.toLowerCase().includes(q) ||
        (path.coreSkills || path.primarySkills || []).some((s) =>
          s.toLowerCase().includes(q)
        );
      return matchesSearch;
    });
  }, [search, allRoadmaps]);

  return (
    <div className="min-h-screen bg-background pb-16">
      {/* Header & Tabs matching ResourcesPage / AcademicsPage */}
      <div className="border-b border-border bg-card/50">
        <div className="container mx-auto max-w-7xl px-4 pt-6">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground mb-4">
            Open Source & Software Repository
          </h1>

          <div className="flex gap-2 overflow-x-auto scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
                    active
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "repositories" ? (
        <div className="container mx-auto max-w-7xl px-4 py-8">
          <div className="max-w-4xl rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-6">
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-semibold text-foreground">
                What is Open Source?
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Open source refers to software and learning resources whose
                source code is publicly available to view, use, modify, and
                share. It lets developers and students collaborate openly,
                improve tools together, and build high-quality software free of
                licensing barriers.
              </p>
              {COLLEGE_OPEN_SOURCE_URL && (
                <a
                  href={COLLEGE_OPEN_SOURCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline break-all pt-1"
                >
                  <span>{COLLEGE_OPEN_SOURCE_URL}</span>
                </a>
              )}
            </div>

            <div className="rounded-2xl border border-border/70 bg-muted/30 p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">
                Key Points — How It Helps Students
              </h3>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
                {OPEN_SOURCE_KEY_POINTS.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2.5 text-sm text-muted-foreground leading-relaxed"
                  >
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {COLLEGE_OPEN_SOURCE_URL ? (
                <a
                  href={COLLEGE_OPEN_SOURCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-5 py-2"
                >
                  <span>Open Source & Software Repository Portal</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  title="Add VITE_OPEN_SOURCE_URL in frontend/.env to connect your link"
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium bg-primary text-primary-foreground opacity-70 cursor-not-allowed h-10 px-5 py-2"
                >
                  <span>Open Source & Software Repository Portal</span>
                  
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="container mx-auto max-w-7xl px-4 py-8">
          <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">
              Roadmaps
            </h2>

            {/* Search */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
              <div className="relative w-full md:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  placeholder="Search roadmaps, roles, or skills..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="flex w-full rounded-md border px-3 py-2 placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 pl-9 h-9 text-xs bg-card border-border/80"
                />
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {/* Results Header */}
            <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
              <span>
                Showing{" "}
                <strong className="text-foreground">
                  {filteredCareers.length}
                </strong>{" "}
                roadmaps
                {search && ` matching "${search}"`}
              </span>
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 px-3 h-7 text-xs text-amber-500 hover:bg-amber-500/10 font-medium"
                >
                  Clear Search
                </button>
              )}
            </div>

            {/* Career Cards Grid */}
            {filteredCareers.length > 0 ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredCareers.map((career) => (
                  <CareerPathCard
                    key={career.id}
                    career={career}
                    onSelect={handleOpenDetail}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border bg-card p-12 text-center">
                <HelpCircle className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-60" />
                <h3 className="font-semibold text-base mb-1">
                  No career pathways found
                </h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto mb-4">
                  {search
                    ? `No career roadmaps found matching "${search}". Try adjusting your keywords.`
                    : "No career pathways published yet."}
                </p>
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 text-xs"
                  >
                    Show all pathways
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CareerGuidancePage;
