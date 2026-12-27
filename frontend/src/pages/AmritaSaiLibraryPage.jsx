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
  const [catalog, setCatalog] = useState({
    searchQuery: "",
    selectedDept: "all",
    departments: [],
    books: [],
    totalBooks: 0,
    page: 0,
    isLoading: false,
  });
  const updateCatalog = (patch) => setCatalog((prev) => ({ ...prev, ...patch }));

  // Digital library state
  const [digital, setDigital] = useState({
    items: [],
    isLoading: false,
    searchQuery: "",
    selectedDept: "all",
  });
  const updateDigital = (patch) => setDigital((prev) => ({ ...prev, ...patch }));

  // Book requests state
  const [requests, setRequests] = useState({
    items: [],
    isLoading: false,
    requestingBook: null,
    isSubmitting: false,
    cancellingId: null,
  });
  const updateRequests = (patch) => setRequests((prev) => ({ ...prev, ...patch }));

  // 1. Fetch catalog books (debounced, cancels stale requests)
  useEffect(() => {
    if (librarySubTab !== "catalog") return;
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      updateCatalog({ isLoading: true });
      try {
        const res = await api.library.getCollegeBooks(
          {
            q: catalog.searchQuery.trim(),
            department: catalog.selectedDept !== "all" ? catalog.selectedDept : "",
            limit: PAGE_SIZE,
            offset: catalog.page * PAGE_SIZE,
          },
          { signal: controller.signal },
        );
        if (res?.success && Array.isArray(res.data)) {
          updateCatalog({
            books: res.data,
            totalBooks: res.total ?? res.data.length,
            ...(Array.isArray(res.departments) ? { departments: res.departments } : {}),
          });
        } else {
          updateCatalog({ books: [], totalBooks: 0 });
        }
      } catch (err) {
        if (err?.name !== "AbortError") {
          toast.error("Could not load college library books.");
        }
      } finally {
        if (!controller.signal.aborted) updateCatalog({ isLoading: false });
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [librarySubTab, catalog.searchQuery, catalog.selectedDept, catalog.page, refreshKey]);

  // 2. Fetch student's book requests
  useEffect(() => {
    if (librarySubTab !== "my-requests" && librarySubTab !== "catalog") return;
    let active = true;

    updateRequests({ isLoading: true });
    api.library
      .getMyRequests()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          updateRequests({ items: res.data });
        }
      })
      .catch((err) => console.warn("Error fetching book requests:", err))
      .finally(() => active && updateRequests({ isLoading: false }));

    return () => {
      active = false;
    };
  }, [librarySubTab, refreshKey]);

  // 3. Fetch digital library links
  useEffect(() => {
    if (librarySubTab !== "digital-library") return;
    const controller = new AbortController();

    updateDigital({ isLoading: true });
    api.library
      .list({}, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) {
          updateDigital({ items: res?.success && Array.isArray(res.data) ? res.data : [] });
        }
      })
      .catch((err) => {
        if (err?.name !== "AbortError") {
          toast.error("Could not load digital library links.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) updateDigital({ isLoading: false });
      });

    return () => controller.abort();
  }, [librarySubTab]);

  // Derived data (computed lists)
  const activeRequestedBookIds = useMemo(
    () =>
      new Set(
        requests.items
          .filter((r) => ACTIVE_STATUSES.includes(r.status))
          .map((r) => r.book_id),
      ),
    [requests.items],
  );

  const digitalDepartments = useMemo(() => {
    const depts = digital.items.map((i) => i.department?.trim()).filter(Boolean);
    return [...new Set(depts)].sort((a, b) => a.localeCompare(b));
  }, [digital.items]);

  const filteredDigitalItems = useMemo(() => {
    const q = digital.searchQuery.trim().toLowerCase();
    return digital.items.filter((item) => {
      const deptMatch =
        digital.selectedDept === "all" ||
        item.department === digital.selectedDept ||
        item.department === "All Departments";
      const text = `${item.title || ""} ${item.author || ""} ${item.description || ""} ${item.category || ""}`.toLowerCase();
      return deptMatch && (!q || text.includes(q));
    });
  }, [digital.items, digital.searchQuery, digital.selectedDept]);

  // User actions
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateCatalog({ page: 0 });
    refresh();
  };

  const handleSubmitBookRequest = async (payload) => {
    updateRequests({ isSubmitting: true });
    try {
      const res = await api.library.requestBook(payload);
      if (res?.success) {
        toast.success(res.message || "Book requested! Check My Requests for your pickup code.");
        updateRequests({ requestingBook: null });
        refresh();
      }
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      updateRequests({ isSubmitting: false });
    }
  };

  const handleCancelRequest = async (requestId) => {
    updateRequests({ cancellingId: requestId });
    try {
      const res = await api.library.cancelRequest(requestId);
      if (res?.success) {
        toast.success("Book request cancelled.");
        refresh();
      }
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      updateRequests({ cancellingId: null });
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
            searchQuery={catalog.searchQuery}
            setSearchQuery={(v) => updateCatalog({ searchQuery: v })}
            selectedDept={catalog.selectedDept}
            setSelectedDept={(v) => updateCatalog({ selectedDept: v })}
            departments={catalog.departments}
            totalBooks={catalog.totalBooks}
            page={catalog.page}
            setPage={(p) =>
              setCatalog((prev) => ({
                ...prev,
                page: typeof p === "function" ? p(prev.page) : p,
              }))
            }
            pageSize={PAGE_SIZE}
            books={catalog.books}
            isBooksLoading={catalog.isLoading}
            onSearchSubmit={handleSearchSubmit}
            onRequestBook={(book) => updateRequests({ requestingBook: book })}
            activeRequestedBookIds={activeRequestedBookIds}
          />
        ) : librarySubTab === "my-requests" ? (
          <MyBookRequestsTab
            requests={requests.items}
            isLoading={requests.isLoading}
            onCancel={handleCancelRequest}
            cancellingId={requests.cancellingId}
            onBrowseBooks={() => setLibrarySubTab("catalog")}
          />
        ) : (
          <DigitalLibraryTab
            items={filteredDigitalItems}
            isLoading={digital.isLoading}
            searchQuery={digital.searchQuery}
            setSearchQuery={(v) => updateDigital({ searchQuery: v })}
            selectedDept={digital.selectedDept}
            setSelectedDept={(v) => updateDigital({ selectedDept: v })}
            departments={digitalDepartments}
          />
        )}
      </div>

      <BookRequestModal
        book={requests.requestingBook}
        onClose={() => !requests.isSubmitting && updateRequests({ requestingBook: null })}
        onSubmit={handleSubmitBookRequest}
        isSubmitting={requests.isSubmitting}
      />
    </div>
  );
};

export default AmritaSaiLibraryPage;
