import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getGenericErrorMessage } from "@/lib/api";
import { BRANCH_PILLS } from "@/data/academicConstants";
import { ExternalLink, FolderOpen, HardDrive, Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

const SUB_BRANCHES = BRANCH_PILLS.filter((b) => b.value !== "S&H");
const BRANCH_YEARS = [
  { key: "year2", label: "2nd Year", sem1Label: "Sem 3 (2-1)", sem2Label: "Sem 4 (2-2)" },
  { key: "year3", label: "3rd Year", sem1Label: "Sem 5 (3-1)", sem2Label: "Sem 6 (3-2)" },
  { key: "year4", label: "4th Year", sem1Label: "Sem 7 (4-1)", sem2Label: "Sem 8 (4-2)" },
];

function normalizeBranchEntry(val) {
  if (typeof val === "string") {
    return { sem1: val.trim(), sem2: "" };
  }
  if (val && typeof val === "object") {
    return {
      sem1: typeof val.sem1 === "string" ? val.sem1 : "",
      sem2: typeof val.sem2 === "string" ? val.sem2 : "",
    };
  }
  return { sem1: "", sem2: "" };
}

function normalizeYearMap(rawYearMap) {
  const out = {};
  if (rawYearMap && typeof rawYearMap === "object") {
    for (const [branch, val] of Object.entries(rawYearMap)) {
      out[branch] = normalizeBranchEntry(val);
    }
  }
  return out;
}

function hasAnyLink(val) {
  const entry = normalizeBranchEntry(val);
  return Boolean(entry.sem1.trim() || entry.sem2.trim());
}

const AdminDriveLinksPage = () => {
  const queryClient = useQueryClient();
  const [selectedYear, setSelectedYear] = useState("year2");
  const [year1Inputs, setYear1Inputs] = useState({ sem1: "", sem2: "" });
  const [branchInputs, setBranchInputs] = useState({
    year2: {},
    year3: {},
    year4: {},
  });

  const { data: driveData, isLoading } = useQuery({
    queryKey: ["notes-drive-link"],
    queryFn: () => api.notes.getDriveLink(),
  });

  const savedYear1Entry = normalizeBranchEntry(driveData?.yearLinks?.year1);
  const savedBranchLinks = driveData?.branchLinks || {};

  useEffect(() => {
    setYear1Inputs(normalizeBranchEntry(driveData?.yearLinks?.year1));
    setBranchInputs({
      year2: normalizeYearMap(savedBranchLinks.year2),
      year3: normalizeYearMap(savedBranchLinks.year3),
      year4: normalizeYearMap(savedBranchLinks.year4),
    });
  }, [driveData]);

  const saveMutation = useMutation({
    mutationFn: (payload) => api.notes.updateDriveLink(payload),
    onSuccess: (res) => {
      queryClient.setQueryData(["notes-drive-link"], res);
      queryClient.invalidateQueries({ queryKey: ["notes-drive-link"] });
      toast.success("All Google Drive links saved.");
    },
    onError: (err) => {
      toast.error(getGenericErrorMessage(err));
    },
  });

  const handleBranchSemChange = (yearKey, branchLabel, semKey, value) => {
    setBranchInputs((prev) => {
      const yearMap = prev[yearKey] || {};
      const existing = normalizeBranchEntry(yearMap[branchLabel]);
      return {
        ...prev,
        [yearKey]: {
          ...yearMap,
          [branchLabel]: {
            ...existing,
            [semKey]: value,
          },
        },
      };
    });
  };

  const handleSaveAll = (e) => {
    e.preventDefault();
    saveMutation.mutate({
      yearLinks: {
        year1: {
          sem1: year1Inputs.sem1.trim(),
          sem2: year1Inputs.sem2.trim(),
        },
      },
      branchLinks: branchInputs,
    });
  };

  const activeYearMeta =
    BRANCH_YEARS.find((y) => y.key === selectedYear) || BRANCH_YEARS[0];
  const currentYearMap = branchInputs[selectedYear] || {};
  const savedCurrentYearMap = savedBranchLinks[selectedYear] || {};

  return (
    <form onSubmit={handleSaveAll} className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
            <HardDrive className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Drive Links Manager</h2>
            <p className="text-xs text-muted-foreground">
              Manage the 1st Year direct link and semester-wise branch links for 2nd–4th Year.
            </p>
          </div>
        </div>
        <button
          type="submit"
          disabled={isLoading || saveMutation.isPending}
          className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-600 text-white hover:bg-emerald-700 h-9 px-4 text-sm font-medium transition-colors disabled:opacity-50"
        >
          {saveMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save All Links
        </button>
      </div>

      {/* 1st Year Semester Links */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            1st Year Drive Links (Common — 2 Semesters)
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Add separate Google Drive folders for Semester 1 and Semester 2.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { key: "sem1", label: "Sem 1 (1-1)", val: year1Inputs.sem1, saved: savedYear1Entry.sem1 },
            { key: "sem2", label: "Sem 2 (1-2)", val: year1Inputs.sem2, saved: savedYear1Entry.sem2 },
          ].map((sem) => (
            <div key={sem.key} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-muted-foreground">
                  {sem.label}
                </label>
                {sem.saved && (
                  <a
                    href={sem.saved}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:underline"
                  >
                    Open <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={sem.val}
                  onChange={(e) =>
                    setYear1Inputs((prev) => ({ ...prev, [sem.key]: e.target.value }))
                  }
                  placeholder={`https://drive.google.com/drive/folders/... (${sem.label})`}
                  disabled={isLoading || saveMutation.isPending}
                  className="flex h-9 flex-1 rounded-md border border-input bg-background px-3 py-1 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                />
                {sem.val && (
                  <button
                    type="button"
                    onClick={() =>
                      setYear1Inputs((prev) => ({ ...prev, [sem.key]: "" }))
                    }
                    className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-9 px-2.5 text-muted-foreground"
                    title="Clear"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2nd–4th Year Sub-Branch Semester Links */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-semibold text-foreground">
              Year-wise Sub-Branch Links (2 Semesters per Branch)
            </h3>
          </div>

          <div className="inline-flex rounded-md bg-muted p-1 gap-1">
            {BRANCH_YEARS.map((y) => {
              const count = Object.values(branchInputs[y.key] || {}).filter(hasAnyLink).length;
              const active = selectedYear === y.key;
              return (
                <button
                  key={y.key}
                  type="button"
                  onClick={() => setSelectedYear(y.key)}
                  className={`rounded-sm px-3 py-1 text-xs font-semibold transition-all ${
                    active
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {y.label} ({count}/{SUB_BRANCHES.length})
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {SUB_BRANCHES.map((branch) => {
            const entry = normalizeBranchEntry(currentYearMap[branch.label]);
            const savedEntry = normalizeBranchEntry(savedCurrentYearMap[branch.label]);
            const semFields = [
              { key: "sem1", label: activeYearMeta.sem1Label, val: entry.sem1, saved: savedEntry.sem1 },
              { key: "sem2", label: activeYearMeta.sem2Label, val: entry.sem2, saved: savedEntry.sem2 },
            ];

            return (
              <div
                key={branch.label}
                className="rounded-lg border border-border/80 bg-muted/20 p-3.5 space-y-3"
              >
                <div className="text-sm font-semibold text-foreground">
                  {branch.label}
                </div>

                {semFields.map((sem) => (
                  <div key={sem.key} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-medium text-muted-foreground">
                        {sem.label}
                      </label>
                      {sem.saved && (
                        <a
                          href={sem.saved}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:underline"
                        >
                          Open <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={sem.val}
                        onChange={(e) =>
                          handleBranchSemChange(selectedYear, branch.label, sem.key, e.target.value)
                        }
                        placeholder={`https://drive.google.com/drive/folders/... (${sem.label})`}
                        disabled={isLoading || saveMutation.isPending}
                        className="flex h-9 flex-1 rounded-md border border-input bg-background px-3 py-1 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                      />
                      {sem.val && (
                        <button
                          type="button"
                          onClick={() =>
                            handleBranchSemChange(selectedYear, branch.label, sem.key, "")
                          }
                          className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-9 px-2.5 text-muted-foreground"
                          title="Clear"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </form>
  );
};

export default AdminDriveLinksPage;
