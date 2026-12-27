import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, BookOpen, Globe, ClipboardList } from "lucide-react";
import { toast } from "sonner";
import { api, getGenericErrorMessage } from "@/lib/api";
import { LibraryCatalogTab } from "@/components/library/LibraryCatalogTab";
import { DigitalLibraryTab } from "@/components/library/DigitalLibraryTab";
import { BookRequestModal } from "@/components/library/BookRequestModal";
import { MyBookRequestsTab } from "@/components/library/MyBookRequestsTab";

const PAGE_SIZE = 100;
const ACTIVE_STATUSES = ["pending", "ready", "collected"];

const LIBRARY_SUB_TABS = [
  { id: "catalog", label: "Book Search", icon: BookOpen },
  { id: "my-requests", label: "My Requests", icon: ClipboardList },
  { id: "digital-library", label: "Digital Library", icon: Globe },
];

export const AmritaSaiLibraryPage = () => {
  // Tabs & refresh trigger
  const [librarySubTab, setLibrarySubTab] = useState("catalog");
  const [refreshKey, setRefreshKey] = useState(0);
  const refresh = () => setRefreshKey((n) => n + 1);

  // Catalog state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("all");
  const [departments, setDepartments] = useState([]);
  const [books, setBooks] = useState([]);
  const [totalBooks, setTotalBooks] = useState(0);
  const [page, setPage] = useState(0);
  const [isBooksLoading, setIsBooksLoading] = useState(false);

  // Digital library state
  const [digitalItems, setDigitalItems] = useState([]);
  const [isDigitalLoading, setIsDigitalLoading] = useState(false);
  const [digitalSearch, setDigitalSearch] = useState("");
  const [digitalDept, setDigitalDept] = useState("all");

  // Book requests state
  const [myRequests, setMyRequests] = useState([]);
  const [isRequestsLoading, setIsRequestsLoading] = useState(false);
  const [requestingBook, setRequestingBook] = useState(null);
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  // 1. Fetch catalog books (debounced, cancels stale requests)
  useEffect(() => {
    if (librarySubTab !== "catalog") return;
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setIsBooksLoading(true);
      try {
        const res = await api.library.getCollegeBooks(
          {
            q: searchQuery.trim(),
            department: selectedDept !== "all" ? selectedDept : "",
            limit: PAGE_SIZE,
            offset: page * PAGE_SIZE,
          },
          { signal: controller.signal },
        );
        if (res?.success && Array.isArray(res.data)) {
          setBooks(res.data);
          setTotalBooks(res.total ?? res.data.length);
          if (Array.isArray(res.departments)) setDepartments(res.departments);
        } else {
          setBooks([]);
          setTotalBooks(0);
        }
      } catch (err) {
        if (err?.name !== "AbortError") {
          toast.error("Could not load college library books.");
        }
      } finally {
        if (!controller.signal.aborted) setIsBooksLoading(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [librarySubTab, searchQuery, selectedDept, page, refreshKey]);

  // 2. Fetch student's book requests
  useEffect(() => {
    if (librarySubTab !== "my-requests" && librarySubTab !== "catalog") return;
    let active = true;

    setIsRequestsLoading(true);
    api.library
      .getMyRequests()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setMyRequests(res.data);
        }
      })
      .catch((err) => console.warn("Error fetching book requests:", err))
      .finally(() => active && setIsRequestsLoading(false));

    return () => {
      active = false;
    };
  }, [librarySubTab, refreshKey]);

  // 3. Fetch digital library links
  useEffect(() => {
    if (librarySubTab !== "digital-library") return;
    const controller = new AbortController();

    setIsDigitalLoading(true);
    api.library
      .list({}, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) {
          setDigitalItems(res?.success && Array.isArray(res.data) ? res.data : []);
        }
      })
      .catch((err) => {
        if (err?.name !== "AbortError") {
          toast.error("Could not load digital library links.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsDigitalLoading(false);
      });

    return () => controller.abort();
  }, [librarySubTab]);

  // Derived data (computed lists)
  const activeRequestedBookIds = useMemo(
    () =>
      new Set(
        myRequests
          .filter((r) => ACTIVE_STATUSES.includes(r.status))
          .map((r) => r.book_id),
      ),
    [myRequests],
  );

  const digitalDepartments = useMemo(() => {
    const depts = digitalItems.map((i) => i.department?.trim()).filter(Boolean);
    return [...new Set(depts)].sort((a, b) => a.localeCompare(b));
  }, [digitalItems]);

  const filteredDigitalItems = useMemo(() => {
    const q = digitalSearch.trim().toLowerCase();
    return digitalItems.filter((item) => {
      const deptMatch =
        digitalDept === "all" ||
        item.department === digitalDept ||
        item.department === "All Departments";
      const text = `${item.title || ""} ${item.author || ""} ${item.description || ""} ${item.category || ""}`.toLowerCase();
      return deptMatch && (!q || text.includes(q));
    });
  }, [digitalItems, digitalSearch, digitalDept]);

  // User actions
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    refresh();
  };

  const handleSubmitBookRequest = async (payload) => {
    setIsSubmittingRequest(true);
    try {
      const res = await api.library.requestBook(payload);
      if (res?.success) {
        toast.success(res.message || "Book requested! Check My Requests for your pickup code.");
        setRequestingBook(null);
        refresh();
      }
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  const handleCancelRequest = async (requestId) => {
    setCancellingId(requestId);
    try {
      const res = await api.library.cancelRequest(requestId);
      if (res?.success) {
        toast.success("Book request cancelled.");
        refresh();
      }
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-card/50">
        <div className="container mx-auto max-w-7xl px-4 pt-6">
          <Link
            to="/library"
            className="mb-2 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground h-9 px-3 text-muted-foreground -ml-3"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Library
          </Link>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground mb-1">
            Amrita Sai Library
          </h1>
          <p className="text-sm text-muted-foreground mb-4">
            Search college library books, request from home, and collect at the library counter the next day.
          </p>

          <div className="flex gap-2 overflow-x-auto scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {LIBRARY_SUB_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = librarySubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLibrarySubTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
                    active
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="container mx-auto max-w-7xl px-4 py-6 space-y-4">
        {librarySubTab === "catalog" ? (
          <LibraryCatalogTab
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            selectedDept={selectedDept}
            setSelectedDept={setSelectedDept}
            departments={departments}
            totalBooks={totalBooks}
            page={page}
            setPage={setPage}
            pageSize={PAGE_SIZE}
            books={books}
            isBooksLoading={isBooksLoading}
            onSearchSubmit={handleSearchSubmit}
            onRequestBook={(book) => setRequestingBook(book)}
            activeRequestedBookIds={activeRequestedBookIds}
          />
        ) : librarySubTab === "my-requests" ? (
          <MyBookRequestsTab
            requests={myRequests}
            isLoading={isRequestsLoading}
            onCancel={handleCancelRequest}
            cancellingId={cancellingId}
            onBrowseBooks={() => setLibrarySubTab("catalog")}
          />
        ) : (
          <DigitalLibraryTab
            items={filteredDigitalItems}
            isLoading={isDigitalLoading}
            searchQuery={digitalSearch}
            setSearchQuery={setDigitalSearch}
            selectedDept={digitalDept}
            setSelectedDept={setDigitalDept}
            departments={digitalDepartments}
          />
        )}
      </div>

      <BookRequestModal
        book={requestingBook}
        onClose={() => !isSubmittingRequest && setRequestingBook(null)}
        onSubmit={handleSubmitBookRequest}
        isSubmitting={isSubmittingRequest}
      />
    </div>
  );
};

export default AmritaSaiLibraryPage;
