import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { roadmapsStore } from "@/lib/roadmapsStore";
import {
  CareerPathCard,
  CareerDetailModal,
  CareerQuizModal,
} from "@/components/CareerComponents";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Briefcase, HelpCircle, Search } from "lucide-react";
import { AnimatePresence } from "framer-motion";

const ALL_DEPARTMENTS_FILTER = "All Branches";

const CareerGuidancePage = () => {
    const navigate = useNavigate();
    const [selectedDept, setSelectedDept] = useState(ALL_DEPARTMENTS_FILTER);
    const [selectedCategory, setSelectedCategory] = useState("All Roadmaps");
    const [search, setSearch] = useState("");
    const [selectedCareer, setSelectedCareer] = useState(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);

    const handleOpenDetail = (career) => {
        navigate(`/roadmap/${career.id}`);
    };

    // Fetch career roadmaps from database
    const { data: allRoadmaps = [] } = useQuery({
      queryKey: ["database-roadmaps"],
      queryFn: () => roadmapsStore.fetchRoadmaps(),
      initialData: () => roadmapsStore.getRoadmaps(),
      refetchOnMount: "always",
    });

    const categories = useMemo(() => {
      const set = new Set(["All Roadmaps"]);
      allRoadmaps.forEach((r) => {
        if (r.category) set.add(r.category);
      });
      return Array.from(set);
    }, [allRoadmaps]);

    const filteredCareers = useMemo(() => {
        return allRoadmaps.filter((path) => {
            const matchesCategory =
                selectedCategory === "All Roadmaps" ||
                !path.category ||
                path.category === selectedCategory;

            const matchesBranch =
                selectedDept === ALL_DEPARTMENTS_FILTER ||
                !path.department ||
                path.department === "All Departments" ||
                path.department === selectedDept;

            const q = search.trim().toLowerCase();
            const matchesSearch =
                !q ||
                path.title?.toLowerCase().includes(q) ||
                path.category?.toLowerCase().includes(q) ||
                (path.coreSkills || path.primarySkills || []).some((s) =>
                    s.toLowerCase().includes(q)
                );

            return matchesCategory && matchesBranch && matchesSearch;
        });
    }, [selectedDept, selectedCategory, search, allRoadmaps]);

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
            {/* Category Filter Pills */}
            {categories.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <Button
                    key={cat}
                    size="sm"
                    variant={selectedCategory === cat ? "default" : "outline"}
                    onClick={() => setSelectedCategory(cat)}
                    className={`h-7 text-xs ${
                      selectedCategory === cat
                        ? "bg-hero-gradient text-white border-transparent"
                        : ""
                    }`}
                  >
                    {cat}
                  </Button>
                ))}
              </div>
            )}

            {/* Results Header */}
            <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
              <span>
                Showing{" "}
                <strong className="text-foreground">
                  {filteredCareers.length}
                </strong>{" "}
                roadmaps
                {search && ` matching "${search}"`}
                {selectedCategory !== "All Roadmaps" &&
                  ` in ${selectedCategory}`}
                {selectedDept !== ALL_DEPARTMENTS_FILTER &&
                  ` for ${selectedDept}`}
              </span>
              {(search ||
                selectedDept !== ALL_DEPARTMENTS_FILTER ||
                selectedCategory !== "All Roadmaps") && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setSelectedDept(ALL_DEPARTMENTS_FILTER);
                    setSelectedCategory("All Roadmaps");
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
                <AnimatePresence>
                  {filteredCareers.map((career) => (
                    <CareerPathCard
                      key={career.id}
                      career={career}
                      onSelect={handleOpenDetail}
                    />
                  ))}
                </AnimatePresence>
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
                {(search || selectedDept !== ALL_DEPARTMENTS_FILTER) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearch("");
                      setSelectedDept(ALL_DEPARTMENTS_FILTER);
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

      {/* Detail Modal */}
      <CareerDetailModal
        career={selectedCareer}
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
      />

      {/* Quiz Modal */}
      <CareerQuizModal
        isOpen={isQuizModalOpen}
        onClose={() => setIsQuizModalOpen(false)}
        onSelectCareer={handleOpenDetail}
      />
    </div>
  );
};

export default CareerGuidancePage;
