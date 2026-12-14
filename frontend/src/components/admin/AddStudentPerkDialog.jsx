import { useState } from "react";
import { studentPerksStore } from "@/lib/studentPerksStore";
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
    } catch (err) {
      toast.error(err.message || "Failed to add student perk");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Student Email Perk</DialogTitle>
          <DialogDescription>
            Add a new free AI tool, cloud credit, or software offer available with a student email.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3.5 mt-2">
          <div className="space-y-1">
            <Label className="text-xs font-medium">Tool / Offer Name *</Label>
            <Input
              placeholder="e.g. Windsurf Student Pro"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">Provider</Label>
              <Input
                placeholder="e.g. Codeium / Google"
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ai">AI Tools</SelectItem>
                  <SelectItem value="dev">Developer &amp; Coding</SelectItem>
                  <SelectItem value="cloud">Cloud &amp; Hosting</SelectItem>
                  <SelectItem value="design">Design &amp; Productivity</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">Badge Label</Label>
              <Input
                placeholder="e.g. Free 1 Year"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">Official Offer URL *</Label>
              <Input
                type="url"
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-medium">What Students Get</Label>
            <Textarea
              rows={2}
              placeholder="Short description of the free benefit..."
              value={benefit}
              onChange={(e) => setBenefit(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-medium">How to Claim</Label>
            <Input
              placeholder="e.g. Verify your college email on the official student page"
              value={howToClaim}
              onChange={(e) => setHowToClaim(e.target.value)}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Add Perk"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
