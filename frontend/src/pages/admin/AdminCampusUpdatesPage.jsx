import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  ClipboardList,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { api, getErrorMessage } from "@/lib/api";

const EMPTY_FORM = {
  category: "exam_schedule",
  title: "",
  display_date: "",
  details: "",
  link_url: "",
  is_active: true,
};

const CATEGORY_META = {
  exam_schedule: {
    label: "Exam Schedule",
    icon: ClipboardList,
    badgeClass:
      "bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300",
  },
  upcoming_event: {
    label: "Upcoming Event",
    icon: CalendarDays,
    badgeClass:
      "bg-primary/15 text-primary border-primary/30",
  },
};

const AdminCampusUpdatesPage = () => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [filterCategory, setFilterCategory] = useState("all");

  const { data: response, isLoading } = useQuery({
    queryKey: ["admin-campus-updates"],
    queryFn: () => api.campusUpdates.list({ all: "true" }),
  });

  const updates = response?.data || [];
  const dataSource = response?.source;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-campus-updates"] });
    queryClient.invalidateQueries({ queryKey: ["campus-updates-public"] });
  };

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      if (editingId) {
        return api.campusUpdates.update(editingId, payload);
      }
      return api.campusUpdates.create(payload);
    },
    onSuccess: (res) => {
      toast.success(
        res?.message || (editingId ? "Update saved." : "Live update published.")
      );
      setForm(EMPTY_FORM);
      setEditingId(null);
      invalidate();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to save live update."));
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }) =>
      api.campusUpdates.update(id, { is_active }),
    onSuccess: () => {
      toast.success("Visibility updated.");
      invalidate();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to update visibility."));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.campusUpdates.delete(id),
    onSuccess: () => {
      toast.success("Live update deleted.");
      if (editingId) {
        setEditingId(null);
        setForm(EMPTY_FORM);
      }
      invalidate();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to delete live update."));
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error("Please enter a title for the update.");
      return;
    }
    saveMutation.mutate({
      ...form,
      title: form.title.trim(),
      display_date: form.display_date.trim(),
      details: form.details.trim(),
      link_url: form.link_url.trim(),
    });
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({
      category: item.category || "exam_schedule",
      title: item.title || "",
      display_date: item.display_date || "",
      details: item.details || "",
      link_url: item.link_url || "",
      is_active: item.is_active !== false,
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const filtered =
    filterCategory === "all"
      ? updates
      : updates.filter((item) => item.category === filterCategory);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-semibold text-foreground">
            Live Updates (Home Page Tickers)
          </h2>
          <p className="text-sm text-muted-foreground">
            Manage the scrolling Exam Schedules and Upcoming Events shown at the
            top of the Home page.
          </p>
        </div>
        {dataSource === "memory" && (
          <span className="inline-flex items-center rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-300">
            Using sample data — run backend/supabase/full_schema.sql in Supabase to
            persist.
          </span>
        )}
      </div>

      {/* Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-xs"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            {editingId ? (
              <>
                <Pencil className="h-4 w-4 text-primary" /> Edit Live Update
              </>
            ) : (
              <>
                <Plus className="h-4 w-4 text-primary" /> Add Live Update
              </>
            )}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" /> Cancel
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Category
            </label>
            <select
              value={form.category}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, category: e.target.value }))
              }
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="exam_schedule">Exam Schedule</option>
              <option value="upcoming_event">Upcoming Event</option>
            </select>
          </div>

          <div className="space-y-1.5 lg:col-span-2">
            <label className="text-xs font-medium text-muted-foreground">
              Title *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="e.g., B.Tech Mid-1 Timetable Released"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Date Badge (optional)
            </label>
            <input
              type="text"
              value={form.display_date}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, display_date: e.target.value }))
              }
              placeholder="e.g., Jan 18, 2027"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-medium text-muted-foreground">
              Short Details (optional)
            </label>
            <input
              type="text"
              value={form.details}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, details: e.target.value }))
              }
              placeholder="e.g., Check department notice boards for room allotments."
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-medium text-muted-foreground">
              Link URL (optional)
            </label>
            <input
              type="text"
              value={form.link_url}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, link_url: e.target.value }))
              }
              placeholder="https://... (PDF, notice, or registration link)"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, is_active: e.target.checked }))
              }
              className="h-4 w-4 rounded border-input accent-primary"
            />
            <span>Show live on Home page</span>
          </label>

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            {saveMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            <span>{editingId ? "Save Changes" : "Publish Update"}</span>
          </button>
        </div>
      </form>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: "all", label: `All (${updates.length})` },
          {
            id: "exam_schedule",
            label: `Exam Schedules (${
              updates.filter((i) => i.category === "exam_schedule").length
            })`,
          },
          {
            id: "upcoming_event",
            label: `Upcoming Events (${
              updates.filter((i) => i.category === "upcoming_event").length
            })`,
          },
        ].map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setFilterCategory(pill.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors border ${
              filterCategory === pill.id
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground border-border hover:text-foreground"
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* Updates List */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card/50 p-10 text-center text-sm text-muted-foreground">
          No updates in this category yet. Add one using the form above.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const meta =
              CATEGORY_META[item.category] || CATEGORY_META.exam_schedule;
            const Icon = meta.icon;
            return (
              <div
                key={item.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border bg-card p-4 transition-opacity ${
                  item.is_active === false ? "opacity-60" : ""
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                    >
                      <Icon className="h-3 w-3" aria-hidden="true" />
                      {meta.label}
                    </span>
                    {item.display_date && (
                      <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground/80">
                        {item.display_date}
                      </span>
                    )}
                    {item.is_active === false && (
                      <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                        Hidden
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-foreground break-words">
                    {item.title}
                  </p>
                  {item.details && (
                    <p className="text-xs text-muted-foreground break-words">
                      {item.details}
                    </p>
                  )}
                  {item.link_url && (
                    <a
                      href={item.link_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      Open link <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      toggleMutation.mutate({
                        id: item.id,
                        is_active: item.is_active === false,
                      })
                    }
                    title={item.is_active === false ? "Show on Home" : "Hide from Home"}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-input bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    {item.is_active === false ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    title="Edit update"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-input bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(item.id)}
                    title="Delete update"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-input bg-background text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminCampusUpdatesPage;
