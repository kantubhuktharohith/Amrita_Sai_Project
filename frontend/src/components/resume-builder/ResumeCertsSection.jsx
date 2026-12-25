import { Plus, Trash2 } from "lucide-react";

export const ResumeCertsSection = ({
  certifications = [],
  onAddItem,
  onUpdateItem,
  onRemoveItem,
}) => (
  <div className="space-y-3 mt-0">
    {certifications.length === 0 && (
      <p className="text-xs text-muted-foreground text-center py-3">
        Add NPTEL, AWS, Coursera, hackathon wins, or coding achievements.
      </p>
    )}
    {certifications.map((cert, index) => (
      <div
        key={cert.id}
        className="rounded-xl border bg-muted/20 p-3 space-y-2"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-foreground">
            Certification #{index + 1}
          </span>
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-7 w-7 text-muted-foreground hover:text-destructive"
            onClick={() => onRemoveItem("certifications", cert.id)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          placeholder="Certificate / Achievement Title"
          value={cert.title}
          onChange={(e) =>
            onUpdateItem("certifications", cert.id, "title", e.target.value)
          }
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="Issuer (e.g. NPTEL, AWS)"
            value={cert.issuer}
            onChange={(e) =>
              onUpdateItem("certifications", cert.id, "issuer", e.target.value)
            }
          />
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="Year (e.g. 2025)"
            value={cert.year}
            onChange={(e) =>
              onUpdateItem("certifications", cert.id, "year", e.target.value)
            }
          />
        </div>
      </div>
    ))}
    <button
      type="button"
      className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 w-full gap-1.5"
      onClick={() =>
        onAddItem("certifications", () => ({
          id: `cert-${Date.now()}`,
          title: "",
          issuer: "",
          year: "",
        }))
      }
    >
      <Plus className="h-4 w-4" />
      Add Certification / Achievement
    </button>
  </div>
);
