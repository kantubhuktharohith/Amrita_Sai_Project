import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getGenericErrorMessage } from "@/lib/api";
import { BRANCH_PILLS } from "@/data/academicConstants";
import { ExternalLink, FolderOpen, HardDrive, Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

const SUB_BRANCHES = BRANCH_PILLS.filter((b) => b.value !== "S&H");
const BRANCH_YEARS = [
  { key: "year2", label: "2nd Year" },
  { key: "year3", label: "3rd Year" },
  { key: "year4", label: "4th Year" },
];

const AdminDriveLinksPage = () => {
  const queryClient = useQueryClient();
  const [selectedYear, setSelectedYear] = useState("year2");
  const [year1Input, setYear1Input] = useState("");
  const [branchInputs, setBranchInputs] = useState({
    year2: {},
    year3: {},
    year4: {},
  });

  const { data: driveData, isLoading } = useQuery({
    queryKey: ["notes-drive-link"],
    queryFn: () => api.notes.getDriveLink(),
  });

  const savedYear1Url = driveData?.yearLinks?.year1 || "";
  const savedBranchLinks = driveData?.branchLinks || {};

  useEffect(() => {
    setYear1Input(savedYear1Url);
    setBranchInputs({
      year2: { ...(savedBranchLinks.year2 || {}) },
      year3: { ...(savedBranchLinks.year3 || {}) },
      year4: { ...(savedBranchLinks.year4 || {}) },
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

  const handleBranchChange = (yearKey, branchLabel, value) => {
    setBranchInputs((prev) => ({
      ...prev,
      [yearKey]: {
        ...(prev[yearKey] || {}),
        [branchLabel]: value,
      },
    }));
  };

  const handleSaveAll = (e) => {
    e.preventDefault();
    saveMutation.mutate({
      yearLinks: {
        year1: year1Input.trim(),
      },
      branchLinks: branchInputs,
    });
  };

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
              Manage the 1st Year direct link and branch-wise links for 2nd–4th Year.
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

      {/* 1st Year Direct Link */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-foreground">
              1st Year Drive Link (Direct — no sub-branches)
            </label>
            {savedYear1Url && (
              <a
                href={savedYear1Url}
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
              value={year1Input}
              onChange={(e) => setYear1Input(e.target.value)}
              placeholder="https://drive.google.com/drive/folders/..."
              disabled={isLoading || saveMutation.isPending}
              className="flex h-9 flex-1 rounded-md border border-input bg-background px-3 py-1 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            />
            {year1Input && (
              <button
                type="button"
                onClick={() => setYear1Input("")}
                className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-9 px-2.5 text-muted-foreground"
                title="Clear"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2nd–4th Year Sub-Branch Links */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-semibold text-foreground">
              Year-wise Sub-Branch Links
            </h3>
          </div>

          <div className="inline-flex rounded-md bg-muted p-1 gap-1">
            {BRANCH_YEARS.map((y) => {
              const count = Object.values(branchInputs[y.key] || {}).filter((v) =>
                String(v || "").trim(),
              ).length;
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
            const val = currentYearMap[branch.label] || "";
            const savedVal = savedCurrentYearMap[branch.label] || "";
            return (
              <div key={branch.label} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-foreground">
                    {branch.label}
                  </label>
                  {savedVal && (
                    <a
                      href={savedVal}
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
                    value={val}
                    onChange={(e) =>
                      handleBranchChange(selectedYear, branch.label, e.target.value)
                    }
                    placeholder={`https://drive.google.com/drive/folders/... (${branch.label})`}
                    disabled={isLoading || saveMutation.isPending}
                    className="flex h-9 flex-1 rounded-md border border-input bg-background px-3 py-1 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                  />
                  {val && (
                    <button
                      type="button"
                      onClick={() =>
                        handleBranchChange(selectedYear, branch.label, "")
                      }
                      className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-9 px-2.5 text-muted-foreground"
                      title="Clear"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </form>
  );
};

export default AdminDriveLinksPage;
