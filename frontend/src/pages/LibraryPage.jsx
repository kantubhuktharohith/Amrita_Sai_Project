import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowRight, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import {
  LIBRARY_OVERVIEW_ITEMS,
  COLLEGE_RESOURCES,
} from "@/components/library/libraryData";
import { LibraryCatalogTab } from "@/components/library/LibraryCatalogTab";
import { LibraryResourceDetail } from "@/components/library/LibraryResourceDetail";

export const LibraryPage = () => {
  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "ieee" | "portals" | "nptel" | "openlibrary"
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("all");
  const [departments, setDepartments] = useState([]);
  const [totalBooks, setTotalBooks] = useState(0);
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 100;
  const [books, setBooks] = useState([]);
  const [isBooksLoading, setIsBooksLoading] = useState(false);

  const booksAbortRef = useRef(null);
  const hasLoadedBooksRef = useRef(false);

  useEffect(() => {
    return () => {
      if (booksAbortRef.current) booksAbortRef.current.abort();
    };
  }, []);

  // Fetch college library books from Supabase via backend API (no images, list view)
  const fetchRealBooks = useCallback(
    async (queryText = "", dept = "all", pageIdx = 0) => {
      if (booksAbortRef.current) {
        booksAbortRef.current.abort();
      }
      const controller = new AbortController();
      booksAbortRef.current = controller;

      setIsBooksLoading(true);
      try {
        const res = await api.library.getCollegeBooks(
          {
            q: queryText.trim(),
            department: dept !== "all" ? dept : "",
            limit: PAGE_SIZE,
            offset: pageIdx * PAGE_SIZE,
          },
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        if (res?.success && Array.isArray(res.data)) {
          setBooks(res.data);
          setTotalBooks(res.total ?? res.data.length);
          if (Array.isArray(res.departments)) {
            setDepartments(res.departments);
          }
        } else {
          setBooks([]);
          setTotalBooks(0);
        }
      } catch (err) {
        if (err?.name === "AbortError") return;
        console.warn("Error fetching college library books:", err);
        toast.error("Could not load college library books.");
      } finally {
        if (!controller.signal.aborted) {
          setIsBooksLoading(false);
        }
      }
    },
    [],
  );

  // Lazy-load college books when the user opens the Library Search tab or changes filters
  useEffect(() => {
    if (activeTab !== "openlibrary") return;
    const timer = setTimeout(() => {
      hasLoadedBooksRef.current = true;
      fetchRealBooks(searchQuery, selectedDept, page);
    }, 200);
    return () => clearTimeout(timer);
  }, [activeTab, searchQuery, selectedDept, page, fetchRealBooks]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    fetchRealBooks(searchQuery, selectedDept, 0);
  };

  return (
    <div
      className={`container mx-auto px-4 ${
        activeTab === "overview" ? "max-w-6xl py-8 sm:py-10" : "max-w-7xl py-4 space-y-4"
      }`}
    >
      {/* Header Banner */}
      {activeTab === "overview" ? (
        <div className="mb-7">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
            Technical Bodies
          </h1>
          <div className="mt-1.5 h-1 w-10 rounded-full bg-indigo-600 dark:bg-indigo-400" />
          
        </div>
      ) : (
        <>
          <div>
            <h1 className="font-display text-2xl font-semibold">Technical Bodies</h1>
          </div>
          <div>
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 px-3 text-muted-foreground -ml-2"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Technical Bodies
            </button>
          </div>
        </>
      )}

      {/* TAB: Overview (2x2 Horizontal Pastel Tiles) */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {LIBRARY_OVERVIEW_ITEMS.map(({ id, title, desc, Illustration, tileClass }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`group flex items-center gap-4 sm:gap-5 rounded-2xl border p-5 sm:p-6 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${tileClass}`}
            >
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-card/90 p-2 shadow-xs">
                <Illustration />
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-foreground leading-snug">
                  {title}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-muted-foreground leading-relaxed">
                  {desc}
                </p>
              </div>

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white dark:bg-card/90 text-slate-700 dark:text-foreground shadow-xs transition-transform duration-200 group-hover:translate-x-1">
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </div>
            </button>
          ))}
        </div>
      )}

      {/* TAB: Amrita Sai College Library Catalog (List View, No Images) */}
      {activeTab === "openlibrary" && (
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
        />
      )}

      {/* TAB: Institutional Digital Resource Details (No Fake Data) */}
      {COLLEGE_RESOURCES[activeTab] && (
        <LibraryResourceDetail
          resource={COLLEGE_RESOURCES[activeTab]}
          overviewItem={LIBRARY_OVERVIEW_ITEMS.find((i) => i.id === activeTab)}
        />
      )}
    </div>
  );
};

export default LibraryPage;
