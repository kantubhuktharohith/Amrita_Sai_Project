import { useState, useEffect, useCallback } from "react";
import {
  Library,
  LogOut,
  Search,
  Clock,
  CheckCircle2,
  BookCheck,
  AlertTriangle,
  RotateCcw,
  XCircle,
  Plus,
  Trash2,
  Upload,
  BookOpen,
  ClipboardList,
  Ticket,
  X,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { api, getStoredToken, getGenericErrorMessage } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { LibraryAdminLoginGate } from "@/components/library/LibraryAdminLoginGate";
import { ImportBooksDialog } from "@/components/admin/ImportBooksDialog";

const STATUS_FILTERS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "ready", label: "Ready for Pickup" },
  { id: "collected", label: "Issued" },
  { id: "overdue", label: "Overdue" },
  { id: "returned", label: "Returned" },
  { id: "rejected", label: "Rejected" },
  { id: "cancelled", label: "Cancelled" },
];

const STATUS_BADGE = {
  pending:
    "bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-300",
  ready:
    "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-300",
  collected:
    "bg-blue-500/10 text-blue-700 border-blue-500/30 dark:text-blue-300",
  returned: "bg-muted text-muted-foreground border-border",
  rejected: "bg-destructive/10 text-destructive border-destructive/30",
  cancelled: "bg-muted text-muted-foreground border-border",
};

function formatDate(dateStr) {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

const LibraryAdminPage = () => {
  const { signOut } = useAuth();
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return (
      sessionStorage.getItem("campusorbit_library_admin_auth") === "true" &&
      !!getStoredToken()
    );
  });

  const [activeTab, setActiveTab] = useState("requests"); // "requests" | "books"
  const [stats, setStats] = useState({
    totalBooks: 0,
    pending: 0,
    ready: 0,
    collected: 0,
    returned: 0,
    overdue: 0,
  });

  // Requests state
  const [requests, setRequests] = useState([]);
  const [isRequestsLoading, setIsRequestsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [requestSearch, setRequestSearch] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  // Reject note modal
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectNote, setRejectNote] = useState("");

  // Catalog state
  const [books, setBooks] = useState([]);
  const [booksTotal, setBooksTotal] = useState(0);
  const [bookSearch, setBookSearch] = useState("");
  const [isBooksLoading, setIsBooksLoading] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);

  // Add single book modal
  const [isAddBookOpen, setIsAddBookOpen] = useState(false);
  const [isSavingBook, setIsSavingBook] = useState(false);
  const [newBook, setNewBook] = useState({
    accession_number: "",
    title: "",
    author: "",
    department: "",
    total_copies: "1",
  });

  const fetchStats = useCallback(async () => {
    try {
      const res = await api.library.getAdminStats();
      if (res?.success && res.data) {
        setStats(res.data);
      }
    } catch {
      // ignore
    }
  }, []);

  const fetchRequests = useCallback(async () => {
    setIsRequestsLoading(true);
    try {
      const res = await api.library.getAdminRequests({
        status: statusFilter,
        q: requestSearch.trim(),
      });
      if (res?.success && Array.isArray(res.data)) {
        setRequests(res.data);
      }
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        setIsAuthenticated(false);
        sessionStorage.removeItem("campusorbit_library_admin_auth");
      } else {
        toast.error(getGenericErrorMessage(err));
      }
    } finally {
      setIsRequestsLoading(false);
    }
  }, [statusFilter, requestSearch]);

  const fetchBooks = useCallback(async () => {
    setIsBooksLoading(true);
    try {
      const res = await api.library.getCollegeBooks({
        q: bookSearch.trim(),
        limit: 100,
      });
      if (res?.success) {
        setBooks(res.data || []);
        setBooksTotal(res.total ?? (res.data?.length || 0));
      }
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setIsBooksLoading(false);
    }
  }, [bookSearch]);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchStats();
  }, [isAuthenticated, fetchStats]);

  useEffect(() => {
    if (!isAuthenticated || activeTab !== "requests") return;
    const t = setTimeout(() => fetchRequests(), 150);
    return () => clearTimeout(t);
  }, [isAuthenticated, activeTab, fetchRequests]);

  useEffect(() => {
    if (!isAuthenticated || activeTab !== "books") return;
    const t = setTimeout(() => fetchBooks(), 200);
    return () => clearTimeout(t);
  }, [isAuthenticated, activeTab, fetchBooks]);

  const handleStatusAction = async (id, status, extra = {}) => {
    setUpdatingId(id);
    try {
      const res = await api.library.updateAdminRequest(id, {
        status,
        ...extra,
      });
      if (res?.success) {
        toast.success(res.message || `Request updated to ${status}.`);
        await Promise.all([fetchRequests(), fetchStats()]);
      }
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAddBook = async (e) => {
    e.preventDefault();
    setIsSavingBook(true);
    try {
      const res = await api.library.addCollegeBook({
        accession_number: newBook.accession_number.trim(),
        title: newBook.title.trim(),
        author: newBook.author.trim(),
        department: newBook.department.trim(),
        total_copies: Number(newBook.total_copies) || 1,
      });
      if (res?.success) {
        toast.success("Book added to catalog.");
        setIsAddBookOpen(false);
        setNewBook({
          accession_number: "",
          title: "",
          author: "",
          department: "",
          total_copies: "1",
        });
        await Promise.all([fetchBooks(), fetchStats()]);
      }
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setIsSavingBook(false);
    }
  };

  const handleDeleteBook = async (book) => {
    if (
      !window.confirm(
        `Delete "${book.title}" (${book.accession_number}) from the library catalog?`,
      )
    ) {
      return;
    }
    try {
      await api.library.deleteCollegeBook(book.id);
      toast.success("Book deleted.");
      await Promise.all([fetchBooks(), fetchStats()]);
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    }
  };

  const handleLogout = async () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem("campusorbit_library_admin_auth");
    await signOut();
  };

  if (!isAuthenticated) {
    return (
      <LibraryAdminLoginGate onSuccess={() => setIsAuthenticated(true)} />
    );
  }

  const todayIso = getTodayIso();

  return (
    <div className="min-h-screen bg-background">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur-md">
        <div className="container mx-auto max-w-7xl flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Library className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-semibold leading-tight text-foreground">
                Amrita Sai Library Admin
              </h1>
              <p className="text-[11px] text-muted-foreground">
                Book Requests, Pickup Counter & Catalog Management
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-input bg-background px-3 text-xs font-medium hover:bg-accent"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </header>

      <div className="container mx-auto max-w-7xl px-4 py-6 space-y-6">
        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <button
            type="button"
            onClick={() => setActiveTab("books")}
            className={`rounded-xl border bg-card p-4 text-left hover:border-primary/50 transition-colors ${
              activeTab === "books" ? "border-primary ring-1 ring-primary/30" : ""
            }`}
          >
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <BookOpen className="h-4 w-4 text-primary" /> Total Books
            </div>
            <p className="mt-1 text-2xl font-bold">{stats.totalBooks}</p>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("requests");
              setStatusFilter("pending");
            }}
            className="rounded-xl border bg-card p-4 text-left hover:border-amber-500/50 transition-colors"
          >
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="h-4 w-4 text-amber-500" /> Pending
            </div>
            <p className="mt-1 text-2xl font-bold">{stats.pending}</p>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("requests");
              setStatusFilter("ready");
            }}
            className="rounded-xl border bg-card p-4 text-left hover:border-emerald-500/50 transition-colors"
          >
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Ready
            </div>
            <p className="mt-1 text-2xl font-bold">{stats.ready}</p>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("requests");
              setStatusFilter("collected");
            }}
            className="rounded-xl border bg-card p-4 text-left hover:border-blue-500/50 transition-colors"
          >
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <BookCheck className="h-4 w-4 text-blue-500" /> Issued
            </div>
            <p className="mt-1 text-2xl font-bold">{stats.collected}</p>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("requests");
              setStatusFilter("overdue");
            }}
            className="rounded-xl border bg-card p-4 text-left hover:border-destructive/50 transition-colors"
          >
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <AlertTriangle className="h-4 w-4 text-destructive" /> Overdue
            </div>
            <p className="mt-1 text-2xl font-bold">{stats.overdue}</p>
          </button>
        </div>

        {/* Main Tabs */}
        <div className="flex items-center gap-2 border-b">
          <button
            type="button"
            onClick={() => setActiveTab("requests")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === "requests"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <ClipboardList className="h-4 w-4" />
            Book Requests
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("books")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === "books"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            Books Catalog ({stats.totalBooks})
          </button>
        </div>

        {/* TAB 1: BOOK REQUESTS */}
        {activeTab === "requests" && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
              <div className="flex flex-wrap gap-1.5">
                {STATUS_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      statusFilter === f.id
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  value={requestSearch}
                  onChange={(e) => setRequestSearch(e.target.value)}
                  placeholder="Search pickup code, student, book..."
                  className="flex h-9 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
            </div>

            {isRequestsLoading ? (
              <div className="space-y-3">
                {["a", "b", "c"].map((k) => (
                  <div
                    key={k}
                    className="h-24 w-full animate-pulse rounded-xl bg-muted"
                  />
                ))}
              </div>
            ) : requests.length === 0 ? (
              <div className="rounded-2xl border bg-card/40 py-14 text-center">
                <ClipboardList className="mx-auto h-10 w-10 text-muted-foreground/40 mb-2" />
                <p className="text-sm font-medium text-foreground">
                  No requests found
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Try switching status filters or clearing your search.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {requests.map((r) => {
                  const isOverdue =
                    r.status === "collected" &&
                    r.due_date &&
                    r.due_date < todayIso;
                  const busy = updatingId === r.id;

                  return (
                    <div
                      key={r.id}
                      className="rounded-2xl border bg-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              STATUS_BADGE[r.status] || STATUS_BADGE.pending
                            }`}
                          >
                            {r.status === "ready"
                              ? "Ready for Pickup"
                              : r.status === "collected"
                                ? "Issued"
                                : r.status}
                          </span>
                          {isOverdue && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-destructive text-destructive-foreground px-2 py-0.5 text-[10px] font-semibold">
                              <AlertTriangle className="h-3 w-3" /> Overdue
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 font-mono text-xs font-bold text-primary">
                            <Ticket className="h-3 w-3" />
                            {r.pickup_code}
                          </span>
                        </div>

                        <h3 className="text-sm font-semibold text-foreground">
                          {r.book_title}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Acc:{" "}
                          <span className="font-mono text-foreground">
                            {r.accession_number}
                          </span>
                          {r.book_author ? ` • ${r.book_author}` : ""}
                          {r.book_department ? ` • ${r.book_department}` : ""}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Student:{" "}
                          <strong className="text-foreground">
                            {r.student_name || "Student"}
                          </strong>
                          {r.roll_number ? ` (${r.roll_number})` : ""}
                          {r.student_email ? ` • ${r.student_email}` : ""}
                          {r.student_department
                            ? ` • ${r.student_department}`
                            : ""}
                        </p>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                          <span>
                            Pickup:{" "}
                            <strong className="text-foreground">
                              {formatDate(r.pickup_date)}
                            </strong>
                          </span>
                          {r.due_date && (
                            <span>
                              Due:{" "}
                              <strong
                                className={
                                  isOverdue
                                    ? "text-destructive"
                                    : "text-foreground"
                                }
                              >
                                {formatDate(r.due_date)}
                              </strong>
                            </span>
                          )}
                          <span>Requested: {formatDate(r.requested_at)}</span>
                        </div>
                        {r.student_note && (
                          <p className="text-xs bg-muted/60 rounded-lg px-2.5 py-1 text-muted-foreground inline-block">
                            Student note: {r.student_note}
                          </p>
                        )}
                        {r.admin_note && (
                          <p className="text-xs bg-primary/5 border border-primary/20 rounded-lg px-2.5 py-1 text-muted-foreground inline-block ml-1">
                            Librarian note: {r.admin_note}
                          </p>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {r.status === "pending" && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleStatusAction(r.id, "ready")}
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Ready for Pickup
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setRejectTarget(r);
                                setRejectNote("");
                              }}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-destructive/30 px-3 text-xs font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-50"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </>
                        )}

                        {r.status === "ready" && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleStatusAction(r.id, "collected")
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                              <BookCheck className="h-3.5 w-3.5" />
                              Mark Collected
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleStatusAction(r.id, "cancelled")
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-input px-3 text-xs font-medium hover:bg-accent disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </>
                        )}

                        {r.status === "collected" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleStatusAction(r.id, "returned")}
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Mark Returned
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: BOOKS CATALOG */}
        {activeTab === "books" && (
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
                  onClick={() => setIsAddBookOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Book
                </button>
                <button
                  type="button"
                  onClick={() => setIsImportOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-input bg-card px-3 text-xs font-semibold hover:bg-accent"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Import Excel
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border bg-card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40">
                    <th className="h-10 px-4 text-left text-xs font-semibold text-muted-foreground">
                      Accession No.
                    </th>
                    <th className="h-10 px-4 text-left text-xs font-semibold text-muted-foreground">
                      Title
                    </th>
                    <th className="h-10 px-4 text-left text-xs font-semibold text-muted-foreground">
                      Author
                    </th>
                    <th className="h-10 px-4 text-left text-xs font-semibold text-muted-foreground">
                      Department
                    </th>
                    <th className="h-10 px-4 text-left text-xs font-semibold text-muted-foreground">
                      Copies
                    </th>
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
                            onClick={() => handleDeleteBook(b)}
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
                Showing first {books.length} of {booksTotal} books. Use search
                to narrow down.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Reject Note Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border bg-card p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Reject Request</h2>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-lg p-1 hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              Rejecting <strong>{rejectTarget.book_title}</strong> (
              {rejectTarget.pickup_code}) for{" "}
              <strong>{rejectTarget.student_name}</strong>.
            </p>
            <textarea
              rows={3}
              placeholder="Optional reason (e.g. Book under binding/repair)"
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="h-9 rounded-lg border px-3 text-xs font-medium hover:bg-accent"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updatingId === rejectTarget.id}
                onClick={async () => {
                  await handleStatusAction(rejectTarget.id, "rejected", {
                    admin_note: rejectNote.trim(),
                  });
                  setRejectTarget(null);
                }}
                className="h-9 rounded-lg bg-destructive px-3 text-xs font-semibold text-destructive-foreground hover:bg-destructive/90"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Book Modal */}
      {isAddBookOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border bg-card p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Add New Book</h2>
              <button
                type="button"
                onClick={() => setIsAddBookOpen(false)}
                className="rounded-lg p-1 hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddBook} className="space-y-3">
              <div>
                <label className="text-xs font-semibold">Accession No. *</label>
                <input
                  required
                  value={newBook.accession_number}
                  onChange={(e) =>
                    setNewBook({ ...newBook, accession_number: e.target.value })
                  }
                  placeholder="e.g. A1024"
                  className="mt-1 flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Book Title *</label>
                <input
                  required
                  value={newBook.title}
                  onChange={(e) =>
                    setNewBook({ ...newBook, title: e.target.value })
                  }
                  placeholder="e.g. Introduction to Algorithms"
                  className="mt-1 flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Author</label>
                <input
                  value={newBook.author}
                  onChange={(e) =>
                    setNewBook({ ...newBook, author: e.target.value })
                  }
                  placeholder="e.g. Thomas H. Cormen"
                  className="mt-1 flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold">Department</label>
                  <input
                    value={newBook.department}
                    onChange={(e) =>
                      setNewBook({ ...newBook, department: e.target.value })
                    }
                    placeholder="e.g. CSE"
                    className="mt-1 flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">Total Copies</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={newBook.total_copies}
                    onChange={(e) =>
                      setNewBook({ ...newBook, total_copies: e.target.value })
                    }
                    className="mt-1 flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddBookOpen(false)}
                  className="h-9 rounded-lg border px-3 text-xs font-medium hover:bg-accent"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingBook}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {isSavingBook && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Save Book
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ImportBooksDialog
        open={isImportOpen}
        onOpenChange={setIsImportOpen}
        onSuccess={async () => {
          await Promise.all([fetchBooks(), fetchStats()]);
        }}
      />
    </div>
  );
};

export default LibraryAdminPage;
