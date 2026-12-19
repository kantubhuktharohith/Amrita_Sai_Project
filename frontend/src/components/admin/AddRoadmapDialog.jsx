import { useState } from "react";
import { api } from "@/lib/api";
import { roadmapsStore } from "@/lib/roadmapsStore";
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

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="relative w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border bg-card p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col space-y-1.5 text-center sm:text-left">
          <h2 className="text-lg font-semibold leading-none tracking-tight flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" /> Generate & Publish Career Roadmap
          </h2>
          <p className="text-sm text-muted-foreground">
            Generate real-time industry skills and stages using AI.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3.5 mt-2">
          <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 space-y-2.5">
            <label className="leading-none text-xs font-semibold flex items-center gap-1.5 text-primary">
              <Cpu className="h-3.5 w-3.5" />
              AI Real-Time Industry Skills Generator
            </label>
            <input
              placeholder="Enter role or skill (e.g. GenAI Engineer, Full Stack Next.js, Kubernetes)"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 text-xs"
            />
            <div className="flex items-center gap-2">
              <input
                placeholder="Optional focus (e.g. 2026 placement stack, system design, AWS)"
                value={aiFocusArea}
                onChange={(e) => setAiFocusArea(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 text-xs"
              />
              <button
                type="button"
                disabled={analyzing}
                onClick={runRealtimeAiGeneration}
                className="inline-flex items-center justify-center whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 rounded-md px-3 shrink-0 text-xs gap-1.5 bg-hero-gradient text-white"
              >
                {analyzing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {analyzing ? "Generating..." : "Generate"}
              </button>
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
              <label className="leading-none text-xs font-medium">
                Role / Roadmap Title *
              </label>
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="e.g. Cloud & DevOps Architect"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required={!aiTopic.trim()}
              />
            </div>
            <div className="space-y-1">
              <label className="leading-none text-xs font-medium">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="Software & IT">Software & IT</option>
                <option value="AI & Data">AI & Data</option>
                <option value="Cyber & Cloud">Cyber & Cloud</option>
                <option value="Hardware & Core">Hardware & Core</option>
                <option value="Civil & Structural">Civil & Structural</option>
                <option value="Government & Higher Studies">
                  Government & Higher Studies
                </option>
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <label className="leading-none text-xs font-medium">
              Key Skills (comma separated)
            </label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Docker, Kubernetes, AWS, Terraform, CI/CD, Linux"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <label className="leading-none text-xs font-medium">Role Summary</label>
            <textarea
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Describe what an engineer in this role builds..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={2}
            />
          </div>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 mt-4">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || analyzing}
              className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 gap-1.5"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? "Publishing..." : "Publish to Roadmaps Page"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
