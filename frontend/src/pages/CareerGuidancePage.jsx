import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { roadmapsStore } from "@/lib/roadmapsStore";
import { CareerPathCard } from "@/components/CareerComponents";
import {
  Compass,
  ExternalLink,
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

const REPOSITORY_CATEGORIES = [
  "All",
  "Code Hosting",
  "Package Registries",
  "AI & Containers",
  "Open Learning",
];

const OPEN_SOURCE_REPOSITORIES = [
  {
    id: "github",
    name: "GitHub",
    category: "Code Hosting",
    badge: "Git & CI/CD",
    description:
      "World's largest open-source code hosting platform with Git repositories, pull requests, Actions, and student developer tools.",
    url: "https://github.com/explore",
  },
  {
    id: "gitlab",
    name: "GitLab",
    category: "Code Hosting",
    badge: "DevSecOps",
    description:
      "Open-core DevSecOps platform offering Git repository management, built-in CI/CD pipelines, and issue tracking.",
    url: "https://gitlab.com/explore",
  },
  {
    id: "codeberg",
    name: "Codeberg",
    category: "Code Hosting",
    badge: "Non-Profit",
    description:
      "Community-driven, non-profit Git hosting platform powered by Forgejo for free and open-source software projects.",
    url: "https://codeberg.org/explore/repos",
  },
  {
    id: "sourceforge",
    name: "SourceForge",
    category: "Code Hosting",
    badge: "Software Archive",
    description:
      "Long-standing open-source software repository hosting desktop utilities, libraries, and downloadable installers.",
    url: "https://sourceforge.net/directory/",
  },
  {
    id: "npm",
    name: "npm Registry",
    category: "Package Registries",
    badge: "JavaScript / Node",
    description:
      "Official package registry for JavaScript and TypeScript libraries, CLI tools, and frontend frameworks.",
    url: "https://www.npmjs.com/",
  },
  {
    id: "pypi",
    name: "PyPI",
    category: "Package Registries",
    badge: "Python",
    description:
      "Python Package Index for discovering and installing open-source Python packages for web, data science, and AI.",
    url: "https://pypi.org/",
  },
  {
    id: "maven",
    name: "Maven Central",
    category: "Package Registries",
    badge: "Java / JVM",
    description:
      "Primary repository for Java, Kotlin, and Scala open-source libraries, dependencies, and build plugins.",
    url: "https://central.sonatype.com/",
  },
  {
    id: "docker-hub",
    name: "Docker Hub",
    category: "AI & Containers",
    badge: "Containers",
    description:
      "Official container image repository featuring verified base images for databases, runtimes, and microservices.",
    url: "https://hub.docker.com/search",
  },
  {
    id: "huggingface",
    name: "Hugging Face Hub",
    category: "AI & Containers",
    badge: "ML & Models",
    description:
      "Open-source hub for machine learning models, datasets, spaces, and transformer libraries.",
    url: "https://huggingface.co/models",
  },
  {
    id: "apache",
    name: "Apache Software Foundation",
    category: "Code Hosting",
    badge: "Enterprise OSS",
    description:
      "Directory of production-grade open-source projects including Spark, Kafka, Hadoop, Tomcat, and Airflow.",
    url: "https://projects.apache.org/projects.html",
  },
  {
    id: "freecodecamp",
    name: "freeCodeCamp",
    category: "Open Learning",
    badge: "Curriculum",
    description:
      "Open-source coding curriculum and community repository covering web development, Python, and data structures.",
    url: "https://github.com/freeCodeCamp/freeCodeCamp",
  },
  {
    id: "awesome",
    name: "Awesome Lists",
    category: "Open Learning",
    badge: "Curated Index",
    description:
      "Community-curated lists of open-source libraries, frameworks, tools, and learning resources across every topic.",
    url: "https://github.com/sindresorhus/awesome",
  },
];

const CareerGuidancePage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "repositories";
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : "repositories"
  );
  const [search, setSearch] = useState("");
  const [repoSearch, setRepoSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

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

  const filteredRepositories = useMemo(() => {
    const q = repoSearch.trim().toLowerCase();
    return OPEN_SOURCE_REPOSITORIES.filter((repo) => {
      const matchesCategory =
        selectedCategory === "All" || repo.category === selectedCategory;
      const matchesSearch =
        !q ||
        repo.name.toLowerCase().includes(q) ||
        repo.badge.toLowerCase().includes(q) ||
        repo.category.toLowerCase().includes(q) ||
        repo.description.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [repoSearch, selectedCategory]);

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
        <div className="container mx-auto max-w-7xl px-4 py-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">
              Open Source & Software Repository
            </h2>

            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                placeholder="Search repositories, tools, or registries..."
                value={repoSearch}
                onChange={(e) => setRepoSearch(e.target.value)}
                className="flex w-full rounded-md border px-3 py-2 placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 pl-9 h-9 text-xs bg-card border-border/80"
              />
            </div>
          </div>

          {/* Category Filter Chips */}
          <div className="flex flex-wrap gap-2">
            {REPOSITORY_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground hover:border-primary/40"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {/* Results Count */}
          <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
            <span>
              Showing{" "}
              <strong className="text-foreground">
                {filteredRepositories.length}
              </strong>{" "}
              repositories
              {repoSearch && ` matching "${repoSearch}"`}
            </span>
            {(repoSearch || selectedCategory !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setRepoSearch("");
                  setSelectedCategory("All");
                }}
                className="inline-flex items-center justify-center rounded-md px-3 h-7 text-xs text-amber-500 hover:bg-amber-500/10 font-medium transition-colors"
              >
                Clear Filters
              </button>
            )}
          </div>

          {/* Repositories Grid */}
          {filteredRepositories.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredRepositories.map((repo) => (
                <div
                  key={repo.id}
                  className="group flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-5 shadow-xs hover:border-emerald-300/80 dark:hover:border-emerald-600/50 hover:shadow-md transition-all"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 border-transparent bg-secondary text-secondary-foreground text-[10px] font-semibold">
                        {repo.badge}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {repo.category}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display text-base font-semibold text-foreground group-hover:text-primary transition-colors">
                        {repo.name}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                        {repo.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-border/60">
                    <a
                      href={repo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                    >
                      <span>Visit Repository</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border bg-card p-12 text-center">
              <HelpCircle className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-60" />
              <h3 className="font-semibold text-base mb-1">
                No repositories found
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto mb-4">
                No open-source repositories found matching your search or
                selected category.
              </p>
              <button
                type="button"
                onClick={() => {
                  setRepoSearch("");
                  setSelectedCategory("All");
                }}
                className="inline-flex items-center justify-center rounded-md font-medium transition-colors border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 text-xs"
              >
                Show all repositories
              </button>
            </div>
          )}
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
