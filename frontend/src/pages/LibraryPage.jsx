import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { ArrowRight, ArrowLeft, BookOpen, Globe } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import {
  LIBRARY_OVERVIEW_ITEMS,
  COLLEGE_RESOURCES,
} from "@/components/library/libraryData";
import { LibraryCatalogTab } from "@/components/library/LibraryCatalogTab";
import { DigitalLibraryTab } from "@/components/library/DigitalLibraryTab";
import { LibraryResourceDetail } from "@/components/library/LibraryResourceDetail";

const LIBRARY_SUB_TABS = [
  { id: "catalog", label: "Book Search", icon: BookOpen },
  { id: "digital-library", label: "Digital Library", icon: Globe },
];

export const LibraryPage = () => {
  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "ieee" | "delnet" | "magzter" | "ndl" | "inflibnet" | "nptel" | "openlibrary"
  const [librarySubTab, setLibrarySubTab] = useState("catalog"); // "catalog" | "digital-library"
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("all");
  const [departments, setDepartments] = useState([]);
  const [totalBooks, setTotalBooks] = useState(0);
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 100;
  const [books, setBooks] = useState([]);
  const [isBooksLoading, setIsBooksLoading] = useState(false);

  // Digital Library links state
  const [digitalItems, setDigitalItems] = useState([]);
  const [isDigitalLoading, setIsDigitalLoading] = useState(false);
  const [digitalSearch, setDigitalSearch] = useState("");
  const [digitalDept, setDigitalDept] = useState("all");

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

  // Lazy-load college books when the user opens Amrita Sai Library Search -> Book Search
  useEffect(() => {
    if (activeTab !== "openlibrary" || librarySubTab !== "catalog") return;
    const timer = setTimeout(() => {
      hasLoadedBooksRef.current = true;
      fetchRealBooks(searchQuery, selectedDept, page);
    }, 200);
    return () => clearTimeout(timer);
  }, [activeTab, librarySubTab, searchQuery, selectedDept, page, fetchRealBooks]);

  // Lazy-load digital books links when the user opens Digital Library tab
  useEffect(() => {
    if (activeTab !== "openlibrary" || librarySubTab !== "digital-library") {
      return;
    }
    const controller = new AbortController();
    setIsDigitalLoading(true);
    api.library
      .list({}, { signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        if (res?.success && Array.isArray(res.data)) {
          setDigitalItems(res.data);
        } else {
          setDigitalItems([]);
        }
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        console.warn("Error fetching digital library items:", err);
        toast.error("Could not load digital library links.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsDigitalLoading(false);
      });
    return () => controller.abort();
  }, [activeTab, librarySubTab]);

  const digitalDepartments = useMemo(() => {
    const set = new Set();
    digitalItems.forEach((item) => {
      const dept = item.department?.trim();
      if (dept) set.add(dept);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [digitalItems]);

  const filteredDigitalItems = useMemo(() => {
    const q = digitalSearch.trim().toLowerCase();
    return digitalItems.filter((item) => {
      if (
        digitalDept !== "all" &&
        item.department !== digitalDept &&
        item.department !== "All Departments"
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = `${item.title || ""} ${item.author || ""} ${item.description || ""} ${item.category || ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [digitalItems, digitalSearch, digitalDept]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    fetchRealBooks(searchQuery, selectedDept, 0);
  };

  // Inside Amrita Sai Library Search: tabbed header matching ResourcesPage (Book Search + Digital Library)
  if (activeTab === "openlibrary") {
    return (
      <div className="min-h-screen bg-background">
        <div className="border-b border-border bg-card/50">
          <div className="container mx-auto max-w-7xl px-4 pt-6">
            <button
              type="button"
              onClick={() => {
                setActiveTab("overview");
                setLibrarySubTab("catalog");
              }}
              className="mb-2 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring hover:bg-accent hover:text-accent-foreground h-9 px-3 text-muted-foreground -ml-3"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Technical Bodies
            </button>

            <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground mb-4">
              Amrita Sai Library
            </h1>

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
      </div>
    );
  }

  return (
    <div
      className={`container mx-auto px-4 ${
        activeTab === "overview"
          ? "max-w-6xl py-8 sm:py-10"
          : "max-w-7xl py-4 space-y-4"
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
            <h1 className="font-display text-2xl font-semibold">
              Technical Bodies
            </h1>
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

      {/* TAB: Overview (Horizontal Pastel Tiles) */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {LIBRARY_OVERVIEW_ITEMS.map(
            ({ id, title, desc, Illustration, tileClass }) => (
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
            ),
          )}
        </div>
      )}

      {/* Institutional Digital Resource Details */}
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
