import { ExternalLink, Search, X } from "lucide-react";

export const DigitalLibraryTab = ({
  items,
  isLoading,
  searchQuery,
  setSearchQuery,
  selectedDept,
  setSelectedDept,
  departments,
}) => (
  <div className="space-y-4">
    {/* Search & Department Filter */}
    <div className="flex flex-col sm:flex-row gap-3 items-stretch bg-card p-3 rounded-2xl border">
      <div className="relative flex-1">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          placeholder="Search digital books by title, author, or description..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex h-10 w-full rounded-md border border-input bg-background/60 px-3 py-2 pl-9 pr-9 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {departments.length > 0 && (
        <select
          value={selectedDept}
          onChange={(e) => setSelectedDept(e.target.value)}
          aria-label="Filter by Department"
          className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-52"
        >
          <option value="all">All Departments</option>
          {departments.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>
      )}
    </div>

    {/* Count Summary */}
    <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
      <span>
        {isLoading
          ? "Loading digital books..."
          : `${items.length} digital book${items.length === 1 ? "" : "s"} found`}
      </span>
    </div>

    {/* Digital Books Link List */}
    {isLoading ? (
      <div className="overflow-x-auto rounded-2xl border bg-card">
        <div className="p-6 space-y-3">
          {["sk-1", "sk-2", "sk-3", "sk-4"].map((sk) => (
            <div
              key={sk}
              className="h-10 w-full animate-pulse rounded bg-muted"
            />
          ))}
        </div>
      </div>
    ) : items.length > 0 ? (
      <div className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40">
              <th className="h-11 px-4 text-left font-semibold text-muted-foreground w-[72px]">
                S.No
              </th>
              <th className="h-11 px-4 text-left font-semibold text-muted-foreground">
                Title
              </th>
              <th className="h-11 px-4 text-left font-semibold text-muted-foreground">
                Author
              </th>
              <th className="h-11 px-4 text-left font-semibold text-muted-foreground w-[140px]">
                Department
              </th>
              <th className="h-11 px-4 text-right font-semibold text-muted-foreground w-[120px]">
                Link
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr
                key={item.id || `${item.title}-${idx}`}
                className="border-b last:border-b-0 hover:bg-muted/40 transition-colors"
              >
                <td className="px-4 py-3 text-muted-foreground">{idx + 1}</td>
                <td className="px-4 py-3">
                  <div className="font-medium text-foreground">
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-primary hover:underline"
                      >
                        {item.title}
                      </a>
                    ) : (
                      item.title
                    )}
                  </div>
                  {item.description && (
                    <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                      {item.description}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {item.author || "—"}
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-muted text-foreground">
                    {item.department || "All Departments"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      <span>Open</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <div className="rounded-2xl border bg-card p-10 text-center space-y-2">
        <p className="text-sm font-medium text-foreground">
          No digital books found
        </p>
        <p className="text-xs text-muted-foreground">
          {searchQuery || selectedDept !== "all"
            ? "Try adjusting your search or department filter."
            : "Digital book links added to the library will appear here."}
        </p>
        {(searchQuery || selectedDept !== "all") && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setSelectedDept("all");
            }}
            className="inline-flex items-center justify-center rounded-xl text-sm font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 mt-2"
          >
            Clear filters
          </button>
        )}
      </div>
    )}
  </div>
);
