import { useState, useEffect } from "react";
import { Library, LogOut, BookOpen, ClipboardList } from "lucide-react";
import { toast } from "sonner";
import { api, getStoredToken, getGenericErrorMessage } from "@/lib/api";
import { useAuth } from "@/components/AuthContext";
import { LibraryAdminLoginGate } from "@/components/library/LibraryAdminLoginGate";
import { ImportBooksDialog } from "@/components/admin/ImportBooksDialog";
import { LibraryRequestsTab } from "@/components/library/LibraryRequestsTab";
import { LibraryBooksTab } from "@/components/library/LibraryBooksTab";
import {
  RejectRequestModal,
  AddBookModal,
} from "@/components/library/LibraryAdminModals";
import {
  AUTH_KEY,
  EMPTY_BOOK,
  STAT_CARDS,
} from "@/lib/libraryAdminConfig";

const LibraryAdminPage = () => {
  const { signOut } = useAuth();
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => sessionStorage.getItem(AUTH_KEY) === "true" && !!getStoredToken(),
  );
  const [activeTab, setActiveTab] = useState("requests");
  const [refreshKey, setRefreshKey] = useState(0);
  const refresh = () => setRefreshKey((n) => n + 1);

  const [stats, setStats] = useState({
    totalBooks: 0,
    pending: 0,
    ready: 0,
    collected: 0,
    returned: 0,
    overdue: 0,
  });
  const [requests, setRequests] = useState([]);
  const [isRequestsLoading, setIsRequestsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [requestSearch, setRequestSearch] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectNote, setRejectNote] = useState("");

  const [books, setBooks] = useState([]);
  const [booksTotal, setBooksTotal] = useState(0);
  const [bookSearch, setBookSearch] = useState("");
  const [isBooksLoading, setIsBooksLoading] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isAddBookOpen, setIsAddBookOpen] = useState(false);
  const [isSavingBook, setIsSavingBook] = useState(false);
  const [newBook, setNewBook] = useState(EMPTY_BOOK);

  useEffect(() => {
    if (!isAuthenticated) return;
    api.library
      .getAdminStats()
      .then((res) => res?.success && res.data && setStats(res.data))
      .catch(() => {});
  }, [isAuthenticated, refreshKey]);

  useEffect(() => {
    if (!isAuthenticated || activeTab !== "requests") return;
    const t = setTimeout(async () => {
      setIsRequestsLoading(true);
      try {
        const res = await api.library.getAdminRequests({
          status: statusFilter,
          q: requestSearch.trim(),
        });
        if (res?.success && Array.isArray(res.data)) setRequests(res.data);
      } catch (err) {
        if (err?.status === 401 || err?.status === 403) {
          setIsAuthenticated(false);
          sessionStorage.removeItem(AUTH_KEY);
        } else {
          toast.error(getGenericErrorMessage(err));
        }
      } finally {
        setIsRequestsLoading(false);
      }
    }, 150);
    return () => clearTimeout(t);
  }, [isAuthenticated, activeTab, statusFilter, requestSearch, refreshKey]);

  useEffect(() => {
    if (!isAuthenticated || activeTab !== "books") return;
    const t = setTimeout(async () => {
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
    }, 200);
    return () => clearTimeout(t);
  }, [isAuthenticated, activeTab, bookSearch, refreshKey]);

  const handleStatusAction = async (id, status, extra = {}) => {
    setUpdatingId(id);
    try {
      const res = await api.library.updateAdminRequest(id, { status, ...extra });
      if (res?.success) {
        toast.success(res.message || `Request updated to ${status}.`);
        refresh();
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
        setNewBook(EMPTY_BOOK);
        refresh();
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
    )
      return;
    try {
      await api.library.deleteCollegeBook(book.id);
      toast.success("Book deleted.");
      refresh();
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    }
  };

  const handleLogout = async () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem(AUTH_KEY);
    await signOut();
  };

  if (!isAuthenticated) {
    return (
      <LibraryAdminLoginGate onSuccess={() => setIsAuthenticated(true)} />
    );
  }

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="min-h-screen bg-background">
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
            <LogOut className="h-3.5 w-3.5" /> Logout
          </button>
        </div>
      </header>

      <div className="container mx-auto max-w-7xl px-4 py-6 space-y-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {STAT_CARDS.map(
            ({ key, label, icon: Icon, color, hover, tab, filter }) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setActiveTab(tab);
                  if (filter) setStatusFilter(filter);
                }}
                className={`rounded-xl border bg-card p-4 text-left ${hover} transition-colors ${
                  key === "totalBooks" && activeTab === "books"
                    ? "border-primary ring-1 ring-primary/30"
                    : ""
                }`}
              >
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Icon className={`h-4 w-4 ${color}`} /> {label}
                </div>
                <p className="mt-1 text-2xl font-bold">{stats[key]}</p>
              </button>
            ),
          )}
        </div>

        <div className="flex items-center gap-2 border-b">
          {[
            { id: "requests", label: "Book Requests", icon: ClipboardList },
            {
              id: "books",
              label: `Books Catalog (${stats.totalBooks})`,
              icon: BookOpen,
            },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
                activeTab === id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>

        {activeTab === "requests" && (
          <LibraryRequestsTab
            requests={requests}
            isRequestsLoading={isRequestsLoading}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            requestSearch={requestSearch}
            setRequestSearch={setRequestSearch}
            updatingId={updatingId}
            todayIso={todayIso}
            onStatusAction={handleStatusAction}
            onOpenReject={(r) => {
              setRejectTarget(r);
              setRejectNote("");
            }}
          />
        )}

        {activeTab === "books" && (
          <LibraryBooksTab
            books={books}
            booksTotal={booksTotal}
            bookSearch={bookSearch}
            setBookSearch={setBookSearch}
            isBooksLoading={isBooksLoading}
            onOpenAddBook={() => setIsAddBookOpen(true)}
            onOpenImport={() => setIsImportOpen(true)}
            onDeleteBook={handleDeleteBook}
          />
        )}
      </div>

      <RejectRequestModal
        target={rejectTarget}
        rejectNote={rejectNote}
        setRejectNote={setRejectNote}
        updatingId={updatingId}
        onClose={() => setRejectTarget(null)}
        onConfirm={async () => {
          await handleStatusAction(rejectTarget.id, "rejected", {
            admin_note: rejectNote.trim(),
          });
          setRejectTarget(null);
        }}
      />

      <AddBookModal
        open={isAddBookOpen}
        newBook={newBook}
        setNewBook={setNewBook}
        isSavingBook={isSavingBook}
        onClose={() => setIsAddBookOpen(false)}
        onSubmit={handleAddBook}
      />

      <ImportBooksDialog
        open={isImportOpen}
        onOpenChange={setIsImportOpen}
        onSuccess={refresh}
      />
    </div>
  );
};

export default LibraryAdminPage;
