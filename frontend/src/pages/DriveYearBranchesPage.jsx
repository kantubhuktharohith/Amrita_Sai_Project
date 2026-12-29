import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { BRANCH_PILLS } from "@/data/academicConstants";
import { ArrowLeft, ExternalLink, HardDrive } from "lucide-react";

const YEAR_META = {
  year2: { title: "2nd Year", badge: "Year 2", sem1Label: "Sem 3 (2-1)", sem2Label: "Sem 4 (2-2)" },
  year3: { title: "3rd Year", badge: "Year 3", sem1Label: "Sem 5 (3-1)", sem2Label: "Sem 6 (3-2)" },
  year4: { title: "4th Year", badge: "Year 4", sem1Label: "Sem 7 (4-1)", sem2Label: "Sem 8 (4-2)" },
};

function normalizeBranchEntry(val) {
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

// S&H is 1st year only, so show the engineering branch cards for 2nd–4th year.
const SUB_BRANCHES = BRANCH_PILLS.filter((b) => b.value !== "S&H");

const DriveYearBranchesPage = () => {
  const { year } = useParams();
  const meta = YEAR_META[year];

  const { data: driveData, isLoading } = useQuery({
    queryKey: ["notes-drive-link"],
    queryFn: ({ signal }) => api.notes.getDriveLink({ signal }),
  });

  if (!meta) {
    return (
      <div className="container mx-auto px-4 py-12 max-w-2xl text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold">Year Not Found</h1>
        <p className="text-sm text-muted-foreground">
          Please select 2nd Year, 3rd Year, or 4th Year from Drive Links.
        </p>
        <Link
          to="/academics?tab=drive-links"
          className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Drive Links
        </Link>
      </div>
    );
  }

  const branchLinks = driveData?.branchLinks?.[year] || {};

  return (
    <div className="container mx-auto px-4 py-6 sm:py-8 max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 border-b border-border pb-5">
        <div>
          <Link
            to="/academics?tab=drive-links"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Drive Links</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-semibold text-foreground">
            {meta.title} — Branch Drive Links
          </h1>
          <span className="rounded-full bg-emerald-500/10 px-3 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {meta.badge}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Choose your branch / course below to open its Google Drive folder directly.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {SUB_BRANCHES.map((branch) => {
          const entry = normalizeBranchEntry(branchLinks[branch.label] ?? branchLinks[branch.value]);
          const semButtons = [
            { key: "sem1", label: meta.sem1Label, link: entry.sem1 },
            { key: "sem2", label: meta.sem2Label, link: entry.sem2 },
          ];
          return (
            <div
              key={branch.label}
              className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-xs transition-all hover:border-emerald-500/50 hover:shadow-md"
            >
              <div>
                <h2 className="font-display text-base font-semibold text-foreground">
                  {branch.label}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                  {branch.value}
                </p>
              </div>

              <div className="mt-5 flex flex-col gap-2">
                {semButtons.map((sem) =>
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
                      title={`Admin has not added a Drive link for ${meta.title} ${branch.label} (${sem.label}) yet`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600/45 px-3.5 py-2 text-sm font-medium text-white opacity-80 cursor-not-allowed"
                    >
                      <HardDrive className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{isLoading ? "Loading..." : `${sem.label} — Not Added`}</span>
                    </button>
                  ),
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DriveYearBranchesPage;
