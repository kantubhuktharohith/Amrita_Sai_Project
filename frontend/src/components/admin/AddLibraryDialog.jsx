import { useState } from "react";
import { libraryStore } from "@/lib/libraryStore";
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
import { toast } from "sonner";
import { DEPARTMENTS } from "./adminConstants";

export function AddLibraryDialog({ open, onOpenChange, onSuccess }) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [resourceType, setResourceType] = useState("book");
  const [department, setDepartment] = useState("All Departments");
  const [badge, setBadge] = useState("Standard Textbook");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) {
      toast.error("Please enter Resource Title and Access URL.");
      return;
    }

    setSubmitting(true);
    try {
      await libraryStore.addLibraryItem({
        title: title.trim(),
        author: author.trim(),
        resource_type: resourceType,
        department,
        category: "General",
        badge: badge.trim(),
        url: url.trim(),
        description: description.trim() || `${title} educational reference resource.`,
      });

      toast.success("Library resource saved to database!");
      onOpenChange(false);
      setTitle("");
      setAuthor("");
      setUrl("");
      setDescription("");
      onSuccess?.();
    } catch (err) {
      toast.error(err.message || "Failed to add library resource");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Library Resource</DialogTitle>
          <DialogDescription>
            Add an academic book, national digital portal, or open research repository to the database.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3.5 mt-2">
          <div className="space-y-1">
            <Label className="text-xs font-medium">Resource Title *</Label>
            <Input
              placeholder="e.g. Introduction to Algorithms (CLRS)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">Author / Institution</Label>
              <Input
                placeholder="e.g. Cormen, Leiserson or IIT Kharagpur"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">Resource Type</Label>
              <Select value={resourceType} onValueChange={setResourceType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="book">Textbook / Book</SelectItem>
                  <SelectItem value="portal">National / Global Portal</SelectItem>
                  <SelectItem value="paper">Research Paper / Journal</SelectItem>
                  <SelectItem value="syllabus">Curriculum Handout</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">Department</Label>
              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All Departments">All Departments</SelectItem>
                  {DEPARTMENTS.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">Badge / Tag</Label>
              <Input
                placeholder="e.g. Govt of India, Recommended"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-medium">Access / Reading URL *</Label>
            <Input
              type="url"
              placeholder="https://..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-medium">Description</Label>
            <Textarea
              placeholder="Brief description of the textbook or digital repository..."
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
              {submitting ? "Saving..." : "Save to Database"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
