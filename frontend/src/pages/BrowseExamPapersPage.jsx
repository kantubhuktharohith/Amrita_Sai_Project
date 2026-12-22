import { useState, useMemo, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import SearchBar from "@/components/SearchBar";
import FilterPanel from "@/components/FilterPanel";
import ExamPaperCard from "@/components/ExamPaperCard";
import { fetchExamPapersWithProfiles } from "@/lib/noteQueries";
import { X, SlidersHorizontal } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { useDebounce } from "@/hooks/useDebounce";
const SKELETON_IDS = ["ep1", "ep2", "ep3", "ep4", "ep5", "ep6", "ep7", "ep8"];
const BrowseExamPapersPage = () => {
    const isMobile = useIsMobile();
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebounce(search, 200);
    const [department, setDepartment] = useState("all");
    const [semester, setSemester] = useState("all");
    const { data: papers = [], isLoading } = useQuery({
        queryKey: ["exam-papers"],
        queryFn: ({ signal }) => fetchExamPapersWithProfiles({ status: "approved" }, { signal }),
    });
    const hasActiveFilters = Boolean(search || department !== "all" || semester !== "all");
    const clearFilters = useCallback(() => {
        setSearch("");
        setDepartment("all");
        setSemester("all");
    }, []);
    const filtered = useMemo(() => {
        const q = debouncedSearch.trim().toLowerCase();
        return papers
            .filter((p) => {
            if (!q)
                return true;
            return p.title.toLowerCase().includes(q) || p.subject.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q);
        })
            .filter((p) => department === "all" || p.department === department)
            .filter((p) => semester === "all" || p.semester === Number(semester));
    }, [papers, debouncedSearch, department, semester]);
    return (<div className="container py-8">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-semibold mb-1">Exam Papers</h1>
      </div>
      <div className="mb-6 space-y-4">
        <SearchBar value={search} onChange={setSearch} placeholder="Search exam papers..."/>
        <div className="flex items-center gap-2 md:hidden">
          <button type="button" onClick={() => setFiltersOpen(!filtersOpen)} className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5"/> Filters
            {hasActiveFilters && <span className="ml-1 h-2 w-2 rounded-full bg-primary"/>}
          </button>
          {hasActiveFilters && (<button type="button" onClick={clearFilters} className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 text-muted-foreground">
              <X className="h-3.5 w-3.5"/>
            </button>)}
        </div>
        {(filtersOpen || !isMobile) && (
          <div className="overflow-hidden animate-fade-in">
              <div className="flex flex-wrap items-center gap-3">
                <FilterPanel department={department} semester={semester} onDepartmentChange={setDepartment} onSemesterChange={setSemester} showYear={false}/>
                <div className="hidden md:flex md:items-center md:gap-3">
                  {hasActiveFilters && (<button type="button" onClick={clearFilters} className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 text-muted-foreground">
                      <X className="mr-1 h-3.5 w-3.5"/> Clear filters
                    </button>)}
                </div>
              </div>
            </div>)}
      </div>

      <p className="mb-4 min-h-5 text-sm text-muted-foreground" aria-live="polite">
        {!isLoading && filtered.length > 0 ? `${filtered.length} result${filtered.length !== 1 ? "s" : ""}` : "\u00A0"}
      </p>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true" aria-label="Loading exam papers">
          {SKELETON_IDS.map((sid) => (
            <div key={sid} className="rounded-lg border bg-card p-4 shadow-card h-[168px] animate-pulse flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div className="h-10 w-10 rounded-md bg-muted" />
                <div className="h-5 w-14 rounded-full bg-muted" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-5/6 rounded bg-muted" />
                <div className="h-3 w-1/2 rounded bg-muted" />
              </div>
              <div className="h-4 w-16 rounded-full bg-muted" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (<div className="py-16 text-center"><p className="text-muted-foreground">No exam papers found. Upload the first one!</p></div>) : (<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((paper) => (<ExamPaperCard key={paper.id} paper={paper}/>))}
        </div>)}
    </div>);
};
export default BrowseExamPapersPage;
