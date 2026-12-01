import { useState } from "react";
import { api } from "@/lib/api";
import { roadmapsStore } from "@/lib/roadmapsStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CheckCircle2, Cpu, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

export function AddRoadmapDialog({ open, onOpenChange, onSuccess }) {
  const [aiTopic, setAiTopic] = useState("");
  const [aiFocusArea, setAiFocusArea] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Software & IT");
  const [skills, setSkills] = useState("");
  const [summary, setSummary] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [generatedData, setGeneratedData] = useState(null);

  const [submitting, setSubmitting] = useState(false);

  const applyGeneratedResult = (data) => {
    if (!data) return;
    setGeneratedData(data);
    if (data.title) setTitle(data.title);
    if (data.category) setCategory(data.category);
    if (Array.isArray(data.primarySkills) && data.primarySkills.length > 0) {
      setSkills(data.primarySkills.join(", "));
    }
    if (data.summary) setSummary(data.summary);
  };

  const runRealtimeAiGeneration = async () => {
    const topicText = aiTopic.trim() || title.trim();
    if (!topicText) {
      toast.error("Enter a role or topic (e.g. 'Cloud & DevOps 2026' or 'GenAI Engineer').");
      return;
    }
    setAnalyzing(true);
    try {
      const res = await api.career.generateRoadmap({
        topic: topicText,
        category,
        focusArea: aiFocusArea.trim() || undefined,
      });
      const data = res?.data;
      if (data) {
        applyGeneratedResult(data);
        const modeLabel = ["gemini", "groq", "openai", "openrouter"].includes(data.analysisMode)
          ? `AI Model (${data.analysisMode})`
          : "Curated Blueprint";
        toast.success(
          `Generated ${data.roadmapSteps?.length || 0} stages & real-time skills using ${modeLabel}!`
        );
      }
    } catch (err) {
      toast.error(err.message || "AI generation failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    let activeGenerated = generatedData;
    const candidateTopic = title.trim() || aiTopic.trim();

    if (!candidateTopic && !activeGenerated?.title) {
      toast.error("Please enter a role or topic.");
      return;
    }

    setSubmitting(true);
    try {
      if (!activeGenerated && candidateTopic) {
        const genRes = await api.career.generateRoadmap({
          topic: candidateTopic,
          category,
          focusArea: aiFocusArea.trim() || undefined,
        });
        if (genRes?.data) {
          activeGenerated = genRes.data;
          applyGeneratedResult(genRes.data);
        }
      }

      const resolvedTitle = title.trim() || activeGenerated?.title || aiTopic.trim();
      const skillsArray = skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      await roadmapsStore.addRoadmap({
        title: resolvedTitle,
        category: activeGenerated?.category || category,
        summary:
          summary.trim() ||
          activeGenerated?.summary ||
          `Step-by-step career and skills roadmap for aspiring ${resolvedTitle}.`,
        coreSkills:
          skillsArray.length > 0
            ? skillsArray
            : activeGenerated?.primarySkills || ["Fundamentals", "Core Technologies", "Projects"],
        secondarySkills: activeGenerated?.secondarySkills || [],
        toolsAndFrameworks: activeGenerated?.toolsAndFrameworks || [],
        topRecruiters: activeGenerated?.topRecruiters || [
          "Industry Leaders",
          "Product Startups",
          "Global Tech Firms",
        ],
        recommendedCoursesInCollege: activeGenerated?.recommendedCoursesInCollege || [],
        projectIdeas: activeGenerated?.projectIdeas || [],
        roadmapSteps: activeGenerated?.roadmapSteps || [],
        analysisMode: activeGenerated?.analysisMode || null,
      });

      toast.success("Career roadmap generated & published to Roadmaps page!");
      onOpenChange(false);
      setAiTopic("");
      setAiFocusArea("");
      setTitle("");
      setSkills("");
      setSummary("");
      setGeneratedData(null);
      onSuccess?.();
    } catch (err) {
      toast.error(err.message || "Failed to publish roadmap");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" /> Generate & Publish Career Roadmap
          </DialogTitle>
          <DialogDescription>
            Generate real-time industry skills and stages using AI.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3.5 mt-2">
          <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 space-y-2.5">
            <Label className="text-xs font-semibold flex items-center gap-1.5 text-primary">
              <Cpu className="h-3.5 w-3.5" />
              AI Real-Time Industry Skills Generator
            </Label>
            <Input
              placeholder="Enter role or skill (e.g. GenAI Engineer, Full Stack Next.js, Kubernetes)"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              className="text-xs bg-background"
            />
            <div className="flex items-center gap-2">
              <Input
                placeholder="Optional focus (e.g. 2026 placement stack, system design, AWS)"
                value={aiFocusArea}
                onChange={(e) => setAiFocusArea(e.target.value)}
                className="text-xs bg-background"
              />
              <Button
                type="button"
                size="sm"
                disabled={analyzing}
                onClick={runRealtimeAiGeneration}
                className="shrink-0 text-xs gap-1.5 bg-hero-gradient text-white"
              >
                {analyzing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {analyzing ? "Generating..." : "Generate"}
              </Button>
            </div>
            {analyzing && (
              <div className="flex items-center gap-2 text-xs text-primary font-medium py-1">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Querying AI model for real-time skills & roadmap stages...
              </div>
            )}
          </div>

          {generatedData?.roadmapSteps?.length > 0 && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  Generated {generatedData.roadmapSteps.length} Interactive Roadmap Stages
                </span>
                <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/15">
                  {["gemini", "groq", "openai", "openrouter"].includes(generatedData.analysisMode)
                    ? `AI (${generatedData.analysisMode})`
                    : generatedData.analysisMode === "ocr"
                      ? "OCR Parser"
                      : "Blueprint"}
                </span>
              </div>
              <div className="max-h-28 overflow-y-auto space-y-1.5 pr-1">
                {generatedData.roadmapSteps.map((st, idx) => (
                  <div key={idx} className="text-[11px] bg-background/80 rounded border px-2.5 py-1.5">
                    <span className="font-semibold text-foreground">
                      {st.stepNumber || idx + 1}. {st.title}
                    </span>
                    {st.topics?.length > 0 && (
                      <span className="text-muted-foreground ml-1.5">
                        ({st.topics.slice(0, 4).map((t) => t.name).join(", ")}
                        {st.topics.length > 4 ? ` +${st.topics.length - 4}` : ""})
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Role / Roadmap Title *
              </Label>
              <Input
                placeholder="e.g. Cloud & DevOps Architect"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required={!aiTopic.trim()}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Software & IT">Software & IT</SelectItem>
                  <SelectItem value="AI & Data">AI & Data</SelectItem>
                  <SelectItem value="Cyber & Cloud">Cyber & Cloud</SelectItem>
                  <SelectItem value="Hardware & Core">
                    Hardware & Core
                  </SelectItem>
                  <SelectItem value="Civil & Structural">
                    Civil & Structural
                  </SelectItem>
                  <SelectItem value="Government & Higher Studies">
                    Government & Higher Studies
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-medium">
              Key Skills (comma separated)
            </Label>
            <Input
              placeholder="Docker, Kubernetes, AWS, Terraform, CI/CD, Linux"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-medium">Role Summary</Label>
            <Textarea
              placeholder="Describe what an engineer in this role builds..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={2}
            />
          </div>
          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || analyzing} className="gap-1.5">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? "Publishing..." : "Publish to Roadmaps Page"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
