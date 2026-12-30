import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { ArrowRight, ExternalLink, FolderOpen, HardDrive } from "lucide-react";

function normalizeYear1Entry(val) {
  if (typeof val === "string") {
    return { sem1: val.trim(), sem2: "" };
  }
  if (val && typeof val === "object") {
    return {
      sem1: typeof val.sem1 === "string" ? val.sem1.trim() : "",
      sem2: typeof val.sem2 === "string" ? val.sem2.trim() : "",
    };
  }
  return { sem1: "", sem2: "" };
}

const YEAR_CARDS = [
  {
    key: "year1",
    title: "1st Year",
    subtitle: "Common first year notes, lab manuals & study materials",
    badge: "2 Semesters",
    hasBranches: false,
  },
  {
    key: "year2",
    title: "2nd Year",
    subtitle: "Open to choose your branch / course folder",
    badge: "Sub-Branches",
    hasBranches: true,
  },
  {
    key: "year3",
    title: "3rd Year",
    subtitle: "Open to choose your branch / course folder",
    badge: "Sub-Branches",
    hasBranches: true,
  },
  {
    key: "year4",
    title: "4th Year",
    subtitle: "Open to choose your branch / course folder",
    badge: "Sub-Branches",
    hasBranches: true,
  },
];

const DriveLinksPage = () => {
  const { data: driveData, isLoading } = useQuery({
    queryKey: ["notes-drive-link"],
    queryFn: ({ signal }) => api.notes.getDriveLink({ signal }),
  });

  const yearLinks = driveData?.yearLinks || {};
  const branchLinks = driveData?.branchLinks || {};

  return (
    <div className="container mx-auto px-4 py-6 sm:py-8 max-w-7xl space-y-6">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-semibold mb-1">Drive Links</h1>
        <p className="text-sm text-muted-foreground">
          Open 1st Year directly, or select 2nd, 3rd, or 4th Year to browse your branch Drive folders.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {YEAR_CARDS.map((card) => {
          const year1Entry = !card.hasBranches ? normalizeYear1Entry(yearLinks[card.key]) : { sem1: "", sem2: "" };
          const year1SemButtons = [
            { key: "sem1", label: "Sem 1 (1-1)", link: year1Entry.sem1 },
            { key: "sem2", label: "Sem 2 (1-2)", link: year1Entry.sem2 },
          ];
          const yearBranchMap = branchLinks[card.key] || {};
          const configuredCount = Object.values(yearBranchMap).filter((v) => {
            if (typeof v === "string") return Boolean(v.trim());
            if (v && typeof v === "object") {
              return Boolean((v.sem1 || "").trim() || (v.sem2 || "").trim());
            }
            return false;
          }).length;

          return (
            <div
              key={card.key}
              className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-xs transition-all hover:border-emerald-500/50 hover:shadow-md"
            >
              <div>
                <div className="mb-3 flex items-center justify-end">
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                    {card.hasBranches && configuredCount > 0
                      ? `${configuredCount} branch${configuredCount !== 1 ? "es" : ""}`
                      : card.badge}
                  </span>
                </div>

                <h2 className="font-display text-xl font-semibold text-foreground">
                  {card.title}
                </h2>
                <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
                  {card.subtitle}
                </p>
              </div>

              <div className="mt-6">
                {card.hasBranches ? (
                  <Link
                    to={`/drive-links/${card.key}`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-emerald-700"
                  >
                    <FolderOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>View Branches</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Link>
                ) : (
                  <div className="flex flex-col gap-2">
                    {year1SemButtons.map((sem) =>
                      sem.link ? (
                        <a
                          key={sem.key}
                          href={sem.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-emerald-700"
                        >
                          <HardDrive className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{sem.label}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      ) : (
                        <button
                          key={sem.key}
                          type="button"
                          disabled
                          title={`Admin has not added a Drive link for 1st Year (${sem.label}) yet`}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600/45 px-3.5 py-2 text-sm font-medium text-white opacity-80 cursor-not-allowed"
                        >
                          <HardDrive className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{isLoading ? "Loading..." : `${sem.label} — Not Added`}</span>
                        </button>
                      ),
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DriveLinksPage;
