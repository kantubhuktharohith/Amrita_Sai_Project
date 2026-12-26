import { BookOpen, Search, X, BookmarkPlus, Check } from "lucide-react";

export const LibraryCatalogTab = ({
  searchQuery,
  setSearchQuery,
  selectedDept,
  setSelectedDept,
  departments,
  totalBooks,
  page,
  setPage,
  pageSize,
  books,
  isBooksLoading,
  onSearchSubmit,
  onRequestBook,
  activeRequestedBookIds = new Set(),
}) => (
  <div className="space-y-4">
    {/* Search & Department Filter */}
    <form
      onSubmit={onSearchSubmit}
      className="flex flex-col sm:flex-row gap-3 items-stretch bg-card p-3 rounded-2xl border"
    >
      <div className="relative flex-1">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          placeholder="Search by Title, Author, Accession number, or Department..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setPage(0);
          }}
          className="flex h-10 w-full rounded-md border border-input bg-background/60 px-3 py-2 pl-9 pr-9 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setPage(0);
            }}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <select
        value={selectedDept}
        onChange={(e) => {
          setSelectedDept(e.target.value);
          setPage(0);
        }}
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
    </form>

    {/* Count Summary */}
    <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
      <span>
        {isBooksLoading
          ? "Searching catalog..."
          : `${totalBooks} book${totalBooks === 1 ? "" : "s"} found`}
      </span>
      {totalBooks > pageSize && (
        <span>
          Page {page + 1} of {Math.ceil(totalBooks / pageSize)}
        </span>
      )}
    </div>

    {/* Books Table List (No Images) */}
    {isBooksLoading ? (
      <div className="overflow-x-auto rounded-2xl border bg-card">
        <div className="p-6 space-y-3">
          {["sk-1", "sk-2", "sk-3", "sk-4", "sk-5"].map((sk) => (
            <div
              key={sk}
              className="h-8 w-full animate-pulse rounded bg-muted"
            />
          ))}
        </div>
      </div>
    ) : books.length > 0 ? (
      <div className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40">
              <th className="h-11 px-4 text-left font-semibold text-muted-foreground w-[72px]">
                S.No
              </th>
              <th className="h-11 px-4 text-left font-semibold text-muted-foreground w-[150px]">
                Accession No.
              </th>
              <th className="h-11 px-4 text-left font-semibold text-muted-foreground">
                Title
              </th>
              <th className="h-11 px-4 text-left font-semibold text-muted-foreground">
                Author
              </th>
              <th className="h-11 px-4 text-left font-semibold text-muted-foreground w-[120px]">
                Department
              </th>
              <th className="h-11 px-4 text-left font-semibold text-muted-foreground w-[115px]">
                Status
              </th>
              <th className="h-11 px-4 text-right font-semibold text-muted-foreground w-[120px]">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {books.map((book) => {
              const avail =
                book.available_copies !== undefined &&
                book.available_copies !== null
                  ? Number(book.available_copies)
                  : 1;
              const isAvailable = avail > 0;
              const alreadyRequested = activeRequestedBookIds.has(book.id);

              return (
                <tr
                  key={book.id}
                  className="border-b last:border-b-0 hover:bg-muted/40 transition-colors"
                >
                  <td className="px-4 py-3 text-muted-foreground">
                    {book.s_no ?? "—"}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-foreground">
                    {book.accession_number}
                  </td>
                  <td className="px-4 py-3 font-medium text-foreground">
                    {book.title}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {book.author || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-muted text-xs font-medium text-foreground">
                      {book.department || "—"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {isAvailable ? (
                      <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        Available ({avail})
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                        Reserved
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {alreadyRequested ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1.5 text-xs font-semibold text-primary">
                        <Check className="h-3.5 w-3.5" />
                        Requested
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => onRequestBook?.(book)}
                        className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        Request
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    ) : (
      <div className="text-center py-16 px-4 border rounded-3xl bg-card/40">
        <BookOpen className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
        <h3 className="text-base font-semibold text-foreground">
          No books found
        </h3>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
          Try searching by a different Title, Author, Accession number, or
          Department.
        </p>
        {(searchQuery || selectedDept !== "all") && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setSelectedDept("all");
              setPage(0);
            }}
            className="inline-flex items-center justify-center rounded-xl text-sm font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 mt-4"
          >
            Clear Filters
          </button>
        )}
      </div>
    )}

    {/* Pagination */}
    {totalBooks > pageSize && (
      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          disabled={page === 0}
          onClick={() => setPage((p) => Math.max(p - 1, 0))}
          className="inline-flex items-center justify-center rounded-lg border border-input bg-background hover:bg-accent px-3 h-9 text-xs font-medium disabled:opacity-50"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={(page + 1) * pageSize >= totalBooks}
          onClick={() => setPage((p) => p + 1)}
          className="inline-flex items-center justify-center rounded-lg border border-input bg-background hover:bg-accent px-3 h-9 text-xs font-medium disabled:opacity-50"
        >
          Next
        </button>
      </div>
    )}
  </div>
);
