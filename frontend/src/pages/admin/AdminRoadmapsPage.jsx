import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api, getGenericErrorMessage } from "@/lib/api";
import { roadmapsStore } from "@/lib/roadmapsStore";
import { AddRoadmapDialog } from "@/components/admin/AddRoadmapDialog";
import { ExternalLink, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

const AdminRoadmapsPage = () => {
  const { roadmapsList, setRoadmapsList, setDeleteConfirm } = useOutletContext();
  const [isAddRoadmapOpen, setIsAddRoadmapOpen] = useState(false);
  const [refreshingRoadmapId, setRefreshingRoadmapId] = useState(null);
  const queryClient = useQueryClient();

  const handleRefreshRoadmapWithAI = async (roadmap) => {
    setRefreshingRoadmapId(roadmap.id);
    try {
      const res = await api.career.generateRoadmap({
        topic: roadmap.title,
        category: roadmap.category,
      });
      const generated = res?.data;
      if (!generated) throw new Error("No roadmap data returned");

      await roadmapsStore.updateRoadmap(roadmap.id, {
        summary: generated.summary || roadmap.summary,
        primarySkills: generated.primarySkills || roadmap.primarySkills,
        secondarySkills: generated.secondarySkills || roadmap.secondarySkills,
        toolsAndFrameworks:
          generated.toolsAndFrameworks || roadmap.toolsAndFrameworks,
        topRecruiters: generated.topRecruiters || roadmap.topRecruiters,
        recommendedCoursesInCollege:
          generated.recommendedCoursesInCollege || [],
        projectIdeas: generated.projectIdeas || roadmap.projectIdeas,
        roadmapSteps: generated.roadmapSteps || [],
        analysisMode: generated.analysisMode || null,
      });

      const updated = await roadmapsStore.fetchRoadmaps();
      setRoadmapsList(updated);
      queryClient.invalidateQueries({ queryKey: ["database-roadmaps"] });
      toast.success(
        `Updated "${roadmap.title}" with ${generated.roadmapSteps?.length || 0} real-time skills stages (${generated.analysisMode})!`,
      );
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setRefreshingRoadmapId(null);
    }
  };

  const handleDeleteRoadmap = async (roadmapId) => {
    try {
      await roadmapsStore.deleteRoadmap(roadmapId);
      setRoadmapsList((prev) => prev.filter((r) => r.id !== roadmapId));
      const updated = await roadmapsStore.fetchRoadmaps();
      setRoadmapsList(updated);
      queryClient.invalidateQueries({ queryKey: ["database-roadmaps"] });
      toast.success("Roadmap deleted successfully.");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Open Source & Software Repository</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAddRoadmapOpen(true)}
            className="inline-flex items-center justify-center whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary hover:bg-primary/90 h-9 rounded-md px-3 gap-1.5 text-xs bg-hero-gradient text-white"
          >
            AI Generate Roadmap
          </button>
        </div>
      </div>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b transition-colors hover:bg-muted/50">
              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                Role Title
              </th>
              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                Category
              </th>
              <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                Roadmap Steps
              </th>
              <th className="h-12 px-4 align-middle font-medium text-muted-foreground text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {roadmapsList.map((r) => (
              <tr key={r.id} className="border-b transition-colors hover:bg-muted/50">
                <td className="p-4 align-middle font-medium max-w-[220px] truncate">
                  {r.title}
                </td>
                <td className="p-4 align-middle text-sm">
                  <span className="inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                    {r.category || "Engineering"}
                  </span>
                </td>
                <td className="p-4 align-middle text-sm">
                  {Array.isArray(r.roadmapSteps) && r.roadmapSteps.length > 0 ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {r.roadmapSteps.length} Steps
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      No steps yet
                    </span>
                  )}
                </td>
                <td className="p-4 align-middle text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      disabled={refreshingRoadmapId === r.id}
                      className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-8 w-8 text-amber-600 hover:bg-amber-500/10"
                      title="Generate / Refresh Real-Time AI Skills Roadmap"
                      onClick={() => handleRefreshRoadmapWithAI(r)}
                    >
                      {refreshingRoadmapId === r.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4" />
                      )}
                    </button>
                    <Link
                      to={`/roadmap/${r.id}`}
                      target="_blank"
                      className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-8 w-8 text-muted-foreground hover:text-foreground"
                      title="View on Roadmaps Page"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteConfirm({
                          title: `Delete "${r.title}"?`,
                          description:
                            "This will remove this roadmap from the career guidance portal.",
                          destructive: false,
                          onConfirm: () => handleDeleteRoadmap(r.id),
                        })
                      }
                      className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-8 w-8 text-destructive hover:bg-destructive/10"
                      title="Delete Roadmap"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AddRoadmapDialog
        open={isAddRoadmapOpen}
        onOpenChange={setIsAddRoadmapOpen}
        onSuccess={async () => {
          const updated = await roadmapsStore.fetchRoadmaps();
          setRoadmapsList(updated);
          queryClient.invalidateQueries({ queryKey: ["database-roadmaps"] });
        }}
      />
    </div>
  );
};

export default AdminRoadmapsPage;
