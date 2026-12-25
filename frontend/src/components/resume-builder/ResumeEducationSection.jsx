import { Plus, Trash2 } from "lucide-react";

export const ResumeEducationSection = ({
  education = [],
  onAddItem,
  onUpdateItem,
  onRemoveItem,
}) => (
  <div className="space-y-3 mt-0">
    {education.map((edu, index) => (
      <div
        key={edu.id}
        className="rounded-xl border bg-muted/20 p-3.5 space-y-2.5"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-foreground">
            Education #{index + 1}
          </span>
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-7 w-7 text-muted-foreground hover:text-destructive"
            onClick={() => onRemoveItem("education", edu.id)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="Institution / College Name"
            value={edu.institution}
            onChange={(e) =>
              onUpdateItem("education", edu.id, "institution", e.target.value)
            }
          />
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="Degree & Branch (e.g. B.Tech CSE)"
            value={edu.degree}
            onChange={(e) =>
              onUpdateItem("education", edu.id, "degree", e.target.value)
            }
          />
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="Duration (e.g. 2022 – 2026)"
            value={edu.duration}
            onChange={(e) =>
              onUpdateItem("education", edu.id, "duration", e.target.value)
            }
          />
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="CGPA / Percentage (e.g. 8.85 CGPA)"
            value={edu.score}
            onChange={(e) =>
              onUpdateItem("education", edu.id, "score", e.target.value)
            }
          />
        </div>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          placeholder="Relevant Coursework (optional, e.g. DSA, DBMS, OS)"
          value={edu.coursework}
          onChange={(e) =>
            onUpdateItem("education", edu.id, "coursework", e.target.value)
          }
        />
      </div>
    ))}
    <button
      type="button"
      className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 w-full gap-1.5"
      onClick={() =>
        onAddItem("education", () => ({
          id: `edu-${Date.now()}`,
          institution: "",
          degree: "",
          duration: "",
          score: "",
          coursework: "",
        }))
      }
    >
      <Plus className="h-4 w-4" />
      Add Education
    </button>
  </div>
);
