import { Search, Plus, Trash2, Upload } from "lucide-react";

const TABLE_HEADERS = [
  "Accession No.",
  "Title",
  "Author",
  "Department",
  "Copies",
];

export function LibraryBooksTab({
  books,
  booksTotal,
  bookSearch,
  setBookSearch,
  isBooksLoading,
  onOpenAddBook,
  onOpenImport,
  onDeleteBook,
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={bookSearch}
            onChange={(e) => setBookSearch(e.target.value)}
            placeholder="Search title, author, accession no., department..."
            className="flex h-9 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAddBook}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-3.5 w-3.5" /> Add Book
          </button>
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-input bg-card px-3 text-xs font-semibold hover:bg-accent"
          >
            <Upload className="h-3.5 w-3.5" /> Import Excel
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40">
              {TABLE_HEADERS.map((h) => (
                <th
                  key={h}
                  className="h-10 px-4 text-left text-xs font-semibold text-muted-foreground"
                >
                  {h}
                </th>
              ))}
              <th className="h-10 px-4 text-right text-xs font-semibold text-muted-foreground">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {isBooksLoading ? (
              <tr>
                <td
                  colSpan={6}
                  className="p-8 text-center text-xs text-muted-foreground"
                >
                  Loading books...
                </td>
              </tr>
            ) : books.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="p-8 text-center text-xs text-muted-foreground"
                >
                  No books found.
                </td>
              </tr>
            ) : (
              books.map((b) => (
                <tr
                  key={b.id}
                  className="border-b last:border-b-0 hover:bg-muted/30"
                >
                  <td className="px-4 py-2.5 font-mono text-xs">
                    {b.accession_number}
                  </td>
                  <td className="px-4 py-2.5 font-medium">{b.title}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">
                    {b.author || "—"}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium">
                      {b.department || "—"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-xs font-medium">
                    {b.available_copies ?? 1} / {b.total_copies ?? 1}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteBook(b)}
                      aria-label={`Delete ${b.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {booksTotal > books.length && (
        <p className="text-right text-xs text-muted-foreground">
          Showing first {books.length} of {booksTotal} books. Use search to
          narrow down.
        </p>
      )}
    </div>
  );
}
