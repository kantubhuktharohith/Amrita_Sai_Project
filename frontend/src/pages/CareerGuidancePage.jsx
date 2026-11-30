import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { roadmapsStore } from "@/lib/roadmapsStore";
import {
  CareerPathCard,
  CareerDetailModal,
  CareerQuizModal,
  BranchInterviewPrepView,
} from "@/components/CareerComponents";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sparkles, Compass, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
const ALL_DEPARTMENTS_FILTER = "All Branches";
const CareerGuidancePage = () => {
    const [selectedDept, setSelectedDept] = useState(ALL_DEPARTMENTS_FILTER);
    const [activeTab, setActiveTab] = useState("roles");
    const [selectedCareer, setSelectedCareer] = useState(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
    const handleOpenDetail = (career) => {
        setSelectedCareer(career);
        setIsDetailModalOpen(true);
    };
    // Fetch career roadmaps from database
    const { data: allRoadmaps = [] } = useQuery({
      queryKey: ["database-roadmaps"],
      queryFn: () => roadmapsStore.fetchRoadmaps(),
      initialData: () => roadmapsStore.getRoadmaps(),
    });

    const filteredCareers = useMemo(() => {
        return allRoadmaps.filter((path) => {
            const matchesBranch = selectedDept === ALL_DEPARTMENTS_FILTER ||
                path.department === selectedDept ||
                path.department === "All Departments";
            return matchesBranch;
        });
    }, [selectedDept, allRoadmaps]);
    return (<div className="min-h-screen pb-16">

      {/* Main Content Area */}
      <div className="container mt-8">
        <div className="mb-6">
          <h1 className="font-display text-3xl font-bold mb-1">Career Roadmaps</h1>
        </div>
        <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val)} className="w-full">
          
          {/* TAB 1: Role Explorer & Pathways */}
          <TabsContent value="roles" className="space-y-6">
            

            {/* Results Header */}
            <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
              <span>
                Showing{" "}
                <strong className="text-foreground">
                  {filteredCareers.length}
                </strong>{" "}
                career pathways
                {selectedDept !== ALL_DEPARTMENTS_FILTER &&
            ` for ${selectedDept}`}
              </span>
              {selectedDept !== ALL_DEPARTMENTS_FILTER && (<Button variant="ghost" size="sm" onClick={() => setSelectedDept(ALL_DEPARTMENTS_FILTER)} className="h-7 text-xs text-primary hover:bg-primary/10">
                  Show all branches
                </Button>)}
            </div>

            {/* Career Cards Grid */}
            {filteredCareers.length > 0 ? (<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence>
                  {filteredCareers.map((career) => (<CareerPathCard key={career.id} career={career} onSelect={handleOpenDetail}/>))}
                </AnimatePresence>
              </div>) : (<div className="rounded-xl border bg-card p-12 text-center">
                <HelpCircle className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-60"/>
                <h3 className="font-semibold text-base mb-1">
                  No career pathways found
                </h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto mb-4">
                  No career pathways found for this branch. Try selecting
                  another branch.
                </p>
                <Button variant="outline" size="sm" onClick={() => setSelectedDept(ALL_DEPARTMENTS_FILTER)} className="text-xs">
                  Show all branches
                </Button>
              </div>)}
          </TabsContent>

          {/* Interview & Placement Prep Hub */}
          <TabsContent value="interview" className="space-y-6">
            <BranchInterviewPrepView />
          </TabsContent>
        </Tabs>
      </div>

      {/* Detail Modal */}
      <CareerDetailModal career={selectedCareer} isOpen={isDetailModalOpen} onClose={() => setIsDetailModalOpen(false)}/>

      {/* Quiz Modal */}
      <CareerQuizModal isOpen={isQuizModalOpen} onClose={() => setIsQuizModalOpen(false)} onSelectCareer={handleOpenDetail}/>
    </div>);
};
export default CareerGuidancePage;
