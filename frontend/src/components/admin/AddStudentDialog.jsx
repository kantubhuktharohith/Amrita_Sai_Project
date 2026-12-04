import { useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { DEPARTMENTS } from "./adminConstants";

const INITIAL_FORM = {
  rollNumber: "",
  fullName: "",
  email: "",
  phoneNumber: "",
  department: "Computer Science & Engineering",
  year: "1",
  enrolledCourses: "",
};

export function AddStudentDialog({ open, onOpenChange, onSuccess }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.rollNumber.trim()) {
      toast.error("Please enter the student's roll number.");
      return;
    }
    if (!form.fullName.trim()) {
      toast.error("Please enter the student's name.");
      return;
    }

    setSubmitting(true);
    try {
      await api.admin.createStudent({
        rollNumber: form.rollNumber.trim().toUpperCase(),
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim(),
        department: form.department === "none" ? "" : form.department,
        year: form.year === "none" ? null : Number(form.year),
        enrolledCourses: form.enrolledCourses
          .split(",")
          .map((c) => c.trim())
          .filter(Boolean),
      });

      toast.success("Student details added successfully!");
      setForm(INITIAL_FORM);
      onOpenChange(false);
      onSuccess?.();
    } catch (err) {
      toast.error(err.message || "Failed to add student");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" />
            Add Student Details
          </DialogTitle>
          <DialogDescription>
            Manually enter student details for the Student Search directory.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="student-roll">Roll Number *</Label>
              <Input
                id="student-roll"
                placeholder="e.g., 22A51A0501"
                value={form.rollNumber}
                onChange={(e) => updateField("rollNumber", e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="student-name">Full Name *</Label>
              <Input
                id="student-name"
                placeholder="e.g., Priya Sharma"
                value={form.fullName}
                onChange={(e) => updateField("fullName", e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="student-email">Email Address</Label>
              <Input
                id="student-email"
                type="email"
                placeholder="e.g., priya@amritasai.edu.in"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="student-phone">Phone Number</Label>
              <Input
                id="student-phone"
                type="tel"
                placeholder="e.g., +91 9876543210"
                value={form.phoneNumber}
                onChange={(e) => updateField("phoneNumber", e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select
                value={form.department}
                onValueChange={(v) => updateField("department", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENTS.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                  <SelectItem value="none">Other / Unassigned</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Year</Label>
              <Select
                value={form.year}
                onValueChange={(v) => updateField("year", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select year" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Year 1</SelectItem>
                  <SelectItem value="2">Year 2</SelectItem>
                  <SelectItem value="3">Year 3</SelectItem>
                  <SelectItem value="4">Year 4</SelectItem>
                  <SelectItem value="none">Not specified</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="student-courses">
              Enrolled Courses{" "}
              <span className="text-xs text-muted-foreground">(comma-separated)</span>
            </Label>
            <Input
              id="student-courses"
              placeholder="e.g., Data Structures, DBMS, Operating Systems"
              value={form.enrolledCourses}
              onChange={(e) => updateField("enrolledCourses", e.target.value)}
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
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" /> Add Student
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
