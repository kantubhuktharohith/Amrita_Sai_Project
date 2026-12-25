import { Plus, Trash2, X } from "lucide-react";

export const ResumeExperienceSection = ({
  experience = [],
  onAddItem,
  onUpdateItem,
  onRemoveItem,
  onUpdateBullet,
  onAddBullet,
  onRemoveBullet,
}) => (
  <div className="space-y-3 mt-0">
    {experience.length === 0 && (
      <p className="text-xs text-muted-foreground text-center py-3">
        Add internships, part-time roles, or campus leadership positions.
      </p>
    )}
    {experience.map((exp, index) => (
      <div
        key={exp.id}
        className="rounded-xl border bg-muted/20 p-3.5 space-y-2.5"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-foreground">
            Experience #{index + 1}
          </span>
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-7 w-7 text-muted-foreground hover:text-destructive"
            onClick={() => onRemoveItem("experience", exp.id)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="Role / Title (e.g. SWE Intern)"
            value={exp.role}
            onChange={(e) =>
              onUpdateItem("experience", exp.id, "role", e.target.value)
            }
          />
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="Company / Organization"
            value={exp.company}
            onChange={(e) =>
              onUpdateItem("experience", exp.id, "company", e.target.value)
            }
          />
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="Duration (e.g. May 2025 – Jul 2025)"
            value={exp.duration}
            onChange={(e) =>
              onUpdateItem("experience", exp.id, "duration", e.target.value)
            }
          />
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="Location (e.g. Hyderabad / Remote)"
            value={exp.location}
            onChange={(e) =>
              onUpdateItem("experience", exp.id, "location", e.target.value)
            }
          />
        </div>
        <div className="space-y-1.5">
          <label className="font-medium leading-none text-[11px] text-muted-foreground">
            Key Contributions
          </label>
          {(exp.bullets || [""]).map((bullet, bIdx) => (
            <div key={bIdx} className="flex gap-1.5">
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="e.g. Developed 6 reusable React components..."
                value={bullet}
                onChange={(e) =>
                  onUpdateBullet("experience", exp.id, bIdx, e.target.value)
                }
              />
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                onClick={() => onRemoveBullet("experience", exp.id, bIdx)}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-7 px-2 text-xs text-primary"
            onClick={() => onAddBullet("experience", exp.id)}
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
        onAddItem("experience", () => ({
          id: `exp-${Date.now()}`,
          role: "",
          company: "",
          duration: "",
          location: "",
          bullets: [""],
        }))
      }
    >
      <Plus className="h-4 w-4" />
      Add Experience / Internship
    </button>
  </div>
);
