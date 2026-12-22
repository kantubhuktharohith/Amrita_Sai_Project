import { useState } from "react";
import { api, getGenericErrorMessage } from "@/lib/api";
import { coursesStore } from "@/lib/coursesStore";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export function AddCourseDialog({ open, onOpenChange, onSuccess }) {
  const [title, setTitle] = useState("");
  const [topics, setTopics] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [generating, setGenerating] = useState(false);

  const handleGenerateModules = async () => {
    if (!youtubeUrl.trim() && !title.trim()) {
      toast.error("Enter a YouTube URL or Course Title first.");
      return;
    }
    setGenerating(true);
    try {
      const res = await api.courses.generateModules({
        youtube_url: youtubeUrl.trim(),
        title: title.trim(),
      });
      const data = res?.data;
      if (data) {
        if (!title.trim() && data.title) setTitle(data.title);
        if (Array.isArray(data.topics) && data.topics.length > 0) {
          setTopics(data.topics.join(", "));
        }
        toast.success(`Generated ${data.topics?.length || 0} modules from video!`);
      }
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Please enter Course Title.");
      return;
    }

    setSubmitting(true);
    try {
      const topicsArray = topics
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      await coursesStore.addCourse({
        title: title.trim(),
        topics:
          topicsArray.length > 0
            ? topicsArray
            : ["Foundations", "Core Units", "Practical Applications"],
        youtube_url: youtubeUrl.trim(),
      });

      toast.success("Course saved to database catalog!");
      onOpenChange(false);
      setTitle("");
      setTopics("");
      setYoutubeUrl("");
      onSuccess?.();
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur p-4"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="relative w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border bg-card p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col space-y-1.5 text-center sm:text-left">
          <h2 className="text-lg font-semibold leading-none tracking-tight">Add New Course</h2>
          <p className="text-sm text-muted-foreground">
            Add a new academic course to the syllabus directory.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3.5 mt-2">
          <div className="space-y-1">
            <label className="leading-none text-xs font-medium">Course Title *</label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="e.g. Artificial Intelligence & Expert Systems"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="leading-none text-xs font-medium">
                YouTube Video / Playlist URL
              </label>
              <button
                type="button"
                onClick={handleGenerateModules}
                disabled={generating}
                className="inline-flex items-center justify-center whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:text-accent-foreground h-9 rounded-md px-3 h-7 text-[11px] gap-1 text-primary border-primary/40 hover:bg-primary/10"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Generating...
                  </>
                ) : (
                  "Generate Modules (AI)"
                )}
              </button>
            </div>
            <input
              type="url"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="https://www.youtube.com/watch?v=... or playlist URL"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <label className="leading-none text-xs font-medium">
              Key Topics (comma separated)
            </label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Search Algorithms, Knowledge Rep, Machine Learning, Heuristics"
              value={topics}
              onChange={(e) => setTopics(e.target.value)}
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
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
            >
              {submitting ? "Creating..." : "Create Course"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
