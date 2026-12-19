import { useState } from "react";
import { api } from "@/lib/api";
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

  const handleClose = () => {
    if (!submitting) {
      resetForm();
      onOpenChange(false);
    }
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={handleClose}
        >
          <div
            className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border bg-card p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col space-y-1.5 text-center sm:text-left mb-4">
              <h2 className="text-lg font-semibold leading-none tracking-tight flex items-center gap-2">
                <Presentation className="h-5 w-5 text-primary" />
                Add Visual Representation
              </h2>
              <p className="text-sm text-muted-foreground">
                Enter a title and resource URL to display on the Visual Represent page.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="vis-title" className="text-sm font-medium leading-none">
                  Title *
                </label>
                <input
                  id="vis-title"
                  placeholder="e.g. Binary Search Tree Visualizer"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="vis-url" className="text-sm font-medium leading-none">
                  Resource URL *
                </label>
                <input
                  id="vis-url"
                  type="url"
                  placeholder="https://visualgo.net/en/bst"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  required
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2 mt-2 sm:mt-0"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Add Visual
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
