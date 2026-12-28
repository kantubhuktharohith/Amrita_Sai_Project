import { useState } from "react";
import { studentPerksStore } from "@/lib/studentPerksStore";
import { toast } from "sonner";

export function AddStudentPerkDialog({ open, onOpenChange, onSuccess }) {
  const [name, setName] = useState("");
  const [provider, setProvider] = useState("");
  const [category, setCategory] = useState("ai");
  const [badge, setBadge] = useState("Free for Students");
  const [url, setUrl] = useState("");
  const [benefit, setBenefit] = useState("");
  const [howToClaim, setHowToClaim] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !url.trim()) {
      toast.error("Please enter Tool Name and Official URL.");
      return;
    }

    setSubmitting(true);
    try {
      await studentPerksStore.addStudentPerk({
        name: name.trim(),
        provider: provider.trim(),
        category,
        badge: badge.trim() || "Free for Students",
        url: url.trim(),
        benefit:
          benefit.trim() ||
          `${name.trim()} free student offer unlocked with your college email.`,
        how_to_claim:
          howToClaim.trim() ||
          "Sign up with your college email and verify student status.",
      });

      toast.success("Student perk added!");
      onOpenChange(false);
      setName("");
      setProvider("");
      setCategory("ai");
      setBadge("Free for Students");
      setUrl("");
      setBenefit("");
      setHowToClaim("");
      onSuccess?.();
    } catch (error) {
      toast.error("Something went wrong. Please try again.");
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
          <h2 className="text-lg font-semibold leading-none tracking-tight">
            Add Student Email Perk
          </h2>
          <p className="text-sm text-muted-foreground">
            Add a new free AI tool, cloud credit, or software offer available
            with a student email.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3.5 mt-2">
          <div className="space-y-1">
            <label className="leading-none text-xs font-medium">
              Tool / Offer Name *
            </label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="e.g. Windsurf Student Pro"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="leading-none text-xs font-medium">
                Provider
              </label>
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="e.g. Codeium / Google"
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="leading-none text-xs font-medium">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="ai">AI Tools</option>
                <option value="dev">Developer &amp; Coding</option>
                <option value="cloud">Cloud &amp; Hosting</option>
                <option value="design">Design &amp; Productivity</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="leading-none text-xs font-medium">
                Badge Label
              </label>
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="e.g. Free 1 Year"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="leading-none text-xs font-medium">
                Official Offer URL *
              </label>
              <input
                type="url"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="leading-none text-xs font-medium">
              What Students Get
            </label>
            <textarea
              rows={2}
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Short description of the free benefit..."
              value={benefit}
              onChange={(e) => setBenefit(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className="leading-none text-xs font-medium">
              How to Claim
            </label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="e.g. Verify your college email on the official student page"
              value={howToClaim}
              onChange={(e) => setHowToClaim(e.target.value)}
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 pt-2">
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
              {submitting ? "Saving..." : "Add Perk"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
