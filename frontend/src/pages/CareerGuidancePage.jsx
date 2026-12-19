import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { roadmapsStore } from "@/lib/roadmapsStore";
import { CareerPathCard } from "@/components/CareerComponents";
import { BRANCH_PILLS } from "@/data/academicConstants";
import { HelpCircle, Search } from "lucide-react";

const CareerGuidancePage = () => {
    const navigate = useNavigate();
    const [search, setSearch] = useState("");
    const [selectedDept, setSelectedDept] = useState("All");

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
    });

    const filteredCareers = useMemo(() => {
        const q = search.trim().toLowerCase();
        return allRoadmaps.filter((path) => {
            const matchesDept =
                selectedDept === "All" ||
                path.department === selectedDept;
            const matchesSearch =
                !q ||
                path.title?.toLowerCase().includes(q) ||
                (path.coreSkills || path.primarySkills || []).some((s) =>
                    s.toLowerCase().includes(q)
                );
            return matchesDept && matchesSearch;
        });
    }, [search, selectedDept, allRoadmaps]);

  return (
    <div className="min-h-screen pb-16">
      {/* Main Content Area */}
      <div className="container mt-8 max-w-7xl mx-auto px-4">
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            
            <h1 className="font-display text-2xl md:text-3xl font-extrabold text-foreground mt-2">
              Developer & Learning Roadmaps
            </h1>
            
          </div>

          {/* Search & Department Dropdown */}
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

            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              aria-label="All Departments"
              className="flex rounded-md border px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 w-full sm:w-56 h-9 text-xs bg-card border-border/80"
            >
              <option value="All">All Departments</option>
              {BRANCH_PILLS.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>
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
              {(search || selectedDept !== "All") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setSelectedDept("All");
                  }}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 px-3 h-7 text-xs text-amber-500 hover:bg-amber-500/10 font-medium"
                >
                  Clear Filters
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
                {(search || selectedDept !== "All") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setSelectedDept("All");
                    }}
                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 text-xs"
                  >
                    Show all pathways
                  </button>
                )}
              </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default CareerGuidancePage;
