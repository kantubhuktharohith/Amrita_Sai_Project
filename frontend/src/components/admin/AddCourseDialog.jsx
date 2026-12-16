import { useState } from "react";
import { api } from "@/lib/api";
import { coursesStore } from "@/lib/coursesStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { DEPARTMENTS } from "./adminConstants";

export function AddCourseDialog({ open, onOpenChange, onSuccess }) {
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState(
    "Computer Science & Engineering",
  );
  const [level, setLevel] = useState("Core Course");
  const [topics, setTopics] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [description, setDescription] = useState("");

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
        description: description.trim(),
        level,
      });
      const data = res?.data;
      if (data) {
        if (!title.trim() && data.title) setTitle(data.title);
        if (Array.isArray(data.topics) && data.topics.length > 0) {
          setTopics(data.topics.join(", "));
        }
        if (!description.trim() && data.description) {
          setDescription(data.description);
        }
        toast.success(`Generated ${data.topics?.length || 0} modules from video!`);
      }
    } catch (err) {
      toast.error(err.message || "Failed to generate modules");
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
        dept: department,
        level,
        topics:
          topicsArray.length > 0
            ? topicsArray
            : ["Foundations", "Core Units", "Practical Applications"],
        youtube_url: youtubeUrl.trim(),
        description:
          description.trim() ||
          `${title} course covering core curriculum concepts and practicals.`,
      });

      toast.success("Course saved to database catalog!");
      onOpenChange(false);
      setTitle("");
      setTopics("");
      setYoutubeUrl("");
      setDescription("");
      onSuccess?.();
    } catch (err) {
      toast.error(err.message || "Failed to add course");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Course</DialogTitle>
          <DialogDescription>
            Add a new academic course to the syllabus directory.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3.5 mt-2">
          <div className="space-y-1">
            <Label className="text-xs font-medium">Course Title *</Label>
            <Input
              placeholder="e.g. Artificial Intelligence & Expert Systems"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">Department</Label>
              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENTS.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">Level</Label>
              <Select value={level} onValueChange={setLevel}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Core Course">Core Course</SelectItem>
                  <SelectItem value="NPTEL Video Course">
                    NPTEL Video Course
                  </SelectItem>
                  <SelectItem value="Elective Course">
                    Elective Course
                  </SelectItem>
                  <SelectItem value="Advanced Course">
                    Advanced Course
                  </SelectItem>
                  <SelectItem value="Foundation">Foundation</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-xs font-medium">
                YouTube Video / Playlist URL
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleGenerateModules}
                disabled={generating}
                className="h-7 text-[11px] gap-1 text-primary border-primary/40 hover:bg-primary/10"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3 w-3" />
                    Generate Modules (AI)
                  </>
                )}
              </Button>
            </div>
            <Input
              type="url"
              placeholder="https://www.youtube.com/watch?v=... or playlist URL"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-medium">
              Key Topics (comma separated)
            </Label>
            <Input
              placeholder="Search Algorithms, Knowledge Rep, Machine Learning, Heuristics"
              value={topics}
              onChange={(e) => setTopics(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-medium">Description</Label>
            <Textarea
              placeholder="Overview of the course and objectives..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create Course"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
