import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import SearchBar from "@/components/SearchBar";
import FilterPanel from "@/components/FilterPanel";
import NoteCard from "@/components/NoteCard";
import { fetchNotesWithProfiles } from "@/lib/noteQueries";
import { Loader2, ArrowUpDown, X, SlidersHorizontal } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
const BrowsePage = () => {
    const isMobile = useIsMobile();
    const [searchParams] = useSearchParams();
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [search, setSearch] = useState(searchParams.get("search") || "");
    // Sync search state when URL search param changes (e.g. from roadmap links)
    useEffect(() => {
        const urlSearch = searchParams.get("search");
        if (urlSearch)
            setSearch(urlSearch);
    }, [searchParams]);
    const [department, setDepartment] = useState("all");
    const [semester, setSemester] = useState("all");
    const [year, setYear] = useState("all");
    const [sort, setSort] = useState("newest");
    const { data: notes = [], isLoading } = useQuery({
        queryKey: ["notes"],
        queryFn: () => fetchNotesWithProfiles({ status: "approved" }),
    });
    const hasActiveFilters = search || department !== "all" || semester !== "all" || year !== "all";
    const clearFilters = () => {
        setSearch("");
        setDepartment("all");
        setSemester("all");
        setYear("all");
    };
    const filtered = useMemo(() => {
        const result = notes
            .filter((n) => {
            if (!search)
                return true;
            const q = search.toLowerCase();
            const content = `${n.title} ${n.subject} ${n.description || ""}`.toLowerCase();
            // Exact match
            if (content.includes(q))
                return true;
            // Smart token match for long roadmap phrases
            const qTokens = q.split(/[\s,()]+/).filter(w => w.length > 2 && !["and", "the", "for", "with", "learn", "basic", "basics", "master", "use"].includes(w));
            if (qTokens.length > 0) {
                return qTokens.some(token => {
                    const cleanToken = token.replace(/[0-9]+$/, ''); // html5 -> html
                    return content.includes(token) || (cleanToken.length > 2 && content.includes(cleanToken));
                });
            }
            return false;
        })
            .filter((n) => department === "all" || n.department === department)
            .filter((n) => semester === "all" || n.semester === Number(semester))
            .filter((n) => year === "all" || n.year === Number(year));
        switch (sort) {
            case "newest": return result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
            case "oldest": return result.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
            case "most-downloaded": return result.sort((a, b) => b.downloads - a.downloads);
            case "title-az": return result.sort((a, b) => a.title.localeCompare(b.title));
            case "title-za": return result.sort((a, b) => b.title.localeCompare(a.title));
            default: return result;
        }
    }, [notes, search, department, semester, year, sort]);
    return (<div className="container py-8">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold mb-1">Browse Notes</h1>
        
      </div>
      <div className="mb-6 space-y-4">
        <SearchBar value={search} onChange={setSearch}/>
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={() => setFiltersOpen(!filtersOpen)}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3"
          >
            <SlidersHorizontal className="h-3.5 w-3.5"/> Filters
            {hasActiveFilters && <span className="ml-1 h-2 w-2 rounded-full bg-primary"/>}
          </button>
          <div className="relative w-[150px]">
            <ArrowUpDown className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground"/>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort by"
              className="flex h-10 w-full rounded-md border border-input bg-card pl-8 pr-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="most-downloaded">Most Downloaded</option>
              <option value="title-az">Title A → Z</option>
              <option value="title-za">Title Z → A</option>
            </select>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 px-3 text-muted-foreground"
            >
              <X className="h-3.5 w-3.5"/>
            </button>
          )}
        </div>
        {(filtersOpen || !isMobile) && (
          <div className="overflow-hidden animate-fade-in">
              <div className="flex flex-wrap items-center gap-3">
                <FilterPanel department={department} semester={semester} year={year} onDepartmentChange={setDepartment} onSemesterChange={setSemester} onYearChange={setYear}/>
                <div className="hidden md:flex md:items-center md:gap-3">
                  <div className="relative w-[170px]">
                    <ArrowUpDown className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground"/>
                    <select
                      value={sort}
                      onChange={(e) => setSort(e.target.value)}
                      aria-label="Sort by"
                      className="flex h-10 w-full rounded-md border border-input bg-card pl-8 pr-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="newest">Newest First</option>
                      <option value="oldest">Oldest First</option>
                      <option value="most-downloaded">Most Downloaded</option>
                      <option value="title-az">Title A → Z</option>
                      <option value="title-za">Title Z → A</option>
                    </select>
                  </div>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 px-3 text-muted-foreground"
                    >
                      <X className="mr-1 h-3.5 w-3.5"/> Clear filters
                    </button>
                  )}
                </div>
              </div>
            </div>)}
      </div>

      {!isLoading && filtered.length > 0 && (<p className="mb-4 text-sm text-muted-foreground">{filtered.length} result{filtered.length !== 1 ? "s" : ""}</p>)}

      {isLoading ? (<div className="py-16 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary"/></div>) : filtered.length === 0 ? (<div className="py-16 text-center"><p className="text-muted-foreground">No notes found. Try adjusting your filters or upload the first one!</p></div>) : (<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((note) => (<NoteCard key={note.id} note={note}/>))}
        </div>)}
    </div>);
};
export default BrowsePage;
