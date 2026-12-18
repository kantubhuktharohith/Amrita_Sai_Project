import { useState } from "react";
import { api } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Presentation } from "lucide-react";
import { toast } from "sonner";

export function AddVisualRepresentDialog({ open, onOpenChange, onSuccess }) {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setTitle("");
    setUrl("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) {
      toast.error("Title and Resource URL are required.");
      return;
    }

    setSubmitting(true);
    try {
      await api.visualRepresent.create({
        title: title.trim(),
        url: url.trim(),
      });
      toast.success("Visual representation added!");
      resetForm();
      onOpenChange(false);
      onSuccess?.();
    } catch (err) {
      toast.error(err.message || "Failed to add visual representation.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!submitting) {
          if (!nextOpen) resetForm();
          onOpenChange(nextOpen);
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Presentation className="h-5 w-5 text-primary" />
            Add Visual Representation
          </DialogTitle>
          <DialogDescription>
            Enter a title and resource URL to display on the Visual Represent page.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="vis-title">Title *</Label>
            <Input
              id="vis-title"
              placeholder="e.g. Binary Search Tree Visualizer"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="vis-url">Resource URL *</Label>
            <Input
              id="vis-url"
              type="url"
              placeholder="https://visualgo.net/en/bst"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting} className="gap-1.5">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Add Visual
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
