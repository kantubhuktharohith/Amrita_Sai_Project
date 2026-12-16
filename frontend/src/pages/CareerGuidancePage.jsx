import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { roadmapsStore } from "@/lib/roadmapsStore";
import { CareerPathCard } from "@/components/CareerComponents";
import { BRANCH_PILLS } from "@/data/academicConstants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

          {/* Search & Interview Prep Link */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search roadmaps, roles, or skills..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 text-xs bg-card border-border/80"
              />
            </div>
            
          </div>
        </div>

        <div className="space-y-6">
            {/* Department Filter Pills */}
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              <Button
                size="sm"
                variant={selectedDept === "All" ? "default" : "outline"}
                onClick={() => setSelectedDept("All")}
                className={`text-xs rounded-xl ${
                  selectedDept === "All"
                    ? "bg-hero-gradient text-white border-transparent shadow-sm"
                    : ""
                }`}
              >
                All
              </Button>
              {BRANCH_PILLS.map((b) => (
                <Button
                  key={b.value}
                  size="sm"
                  variant={selectedDept === b.value ? "default" : "outline"}
                  onClick={() => setSelectedDept(b.value)}
                  className={`text-xs rounded-xl ${
                    selectedDept === b.value
                      ? "bg-hero-gradient text-white border-transparent shadow-sm"
                      : ""
                  }`}
                >
                  {b.label}
                </Button>
              ))}
            </div>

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
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setSelectedDept("All");
                  }}
                  className="h-7 text-xs text-amber-500 hover:bg-amber-500/10 font-medium"
                >
                  Clear Filters
                </Button>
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
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearch("");
                      setSelectedDept("All");
                    }}
                    className="text-xs"
                  >
                    Show all pathways
                  </Button>
                )}
              </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default CareerGuidancePage;
