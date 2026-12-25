import { Plus, Trash2, X } from "lucide-react";

export const ResumeProjectsSection = ({
  projects = [],
  onAddItem,
  onUpdateItem,
  onRemoveItem,
  onUpdateBullet,
  onAddBullet,
  onRemoveBullet,
}) => (
  <div className="space-y-3 mt-0">
    {projects.map((proj, index) => (
      <div
        key={proj.id}
        className="rounded-xl border bg-muted/20 p-3.5 space-y-2.5"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-foreground">
            Project #{index + 1}
          </span>
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-7 w-7 text-muted-foreground hover:text-destructive"
            onClick={() => onRemoveItem("projects", proj.id)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="Project Title"
            value={proj.title}
            onChange={(e) =>
              onUpdateItem("projects", proj.id, "title", e.target.value)
            }
          />
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="Tech Stack (e.g. React, Node.js)"
            value={proj.techStack}
            onChange={(e) =>
              onUpdateItem("projects", proj.id, "techStack", e.target.value)
            }
          />
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="Duration (e.g. Jan 2026 – Mar 2026)"
            value={proj.duration}
            onChange={(e) =>
              onUpdateItem("projects", proj.id, "duration", e.target.value)
            }
          />
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="GitHub / Live URL"
            value={proj.link}
            onChange={(e) =>
              onUpdateItem("projects", proj.id, "link", e.target.value)
            }
          />
        </div>
        <div className="space-y-1.5">
          <label className="font-medium leading-none text-[11px] text-muted-foreground">
            Impact Bullet Points (start with action verbs)
          </label>
          {(proj.bullets || [""]).map((bullet, bIdx) => (
            <div key={bIdx} className="flex gap-1.5">
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="e.g. Built REST APIs reducing latency by 35%..."
                value={bullet}
                onChange={(e) =>
                  onUpdateBullet("projects", proj.id, bIdx, e.target.value)
                }
              />
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                onClick={() => onRemoveBullet("projects", proj.id, bIdx)}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-7 px-2 text-xs text-primary"
            onClick={() => onAddBullet("projects", proj.id)}
          >
            <Plus className="h-3 w-3 mr-1" />
            Add bullet
          </button>
        </div>
      </div>
    ))}
    <button
      type="button"
      className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 w-full gap-1.5"
      onClick={() =>
        onAddItem("projects", () => ({
          id: `proj-${Date.now()}`,
          title: "",
          techStack: "",
          duration: "",
          link: "",
          bullets: [""],
        }))
      }
    >
      <Plus className="h-4 w-4" />
      Add Project
    </button>
  </div>
);
