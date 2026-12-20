import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Search,
  ExternalLink,
  Layers,
  Bookmark,
  X,
  ArrowRight,
  ArrowLeft,
  Copy,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/api";
import collegeLogo from "@/assets/college-logo.webp";

const ACADEMIC_TOPICS = [
  {
    id: "computer_science",
    label: "Computer Science",
    query: "computer science",
  },
  {
    id: "data_structures",
    label: "Data Structures",
    query: "data structures algorithms",
  },
  {
    id: "operating_systems",
    label: "Operating Systems",
    query: "operating systems concepts",
  },
  {
    id: "artificial_intelligence",
    label: "AI & Machine Learning",
    query: "artificial intelligence machine learning",
  },
  {
    id: "database_systems",
    label: "Databases & SQL",
    query: "database system concepts",
  },
  {
    id: "electronics",
    label: "Electronics & Circuits",
    query: "electronic devices circuits",
  },
  {
    id: "engineering_math",
    label: "Engineering Mathematics",
    query: "higher engineering mathematics",
  },
  {
    id: "mechanical",
    label: "Mechanical & Thermal",
    query: "engineering thermodynamics",
  },
];

const IeeeIllustration = () => (
  <div className="flex flex-col items-center justify-center gap-1" aria-hidden="true">
    <svg viewBox="0 0 40 40" fill="none" className="h-11 w-11">
      <path
        d="M20 4L35 20L20 36L5 20L20 4Z"
        fill="#00629B"
      />
      <path
        d="M20 9.5V30.5M14 17.5C14 14.5 16.7 13 20 13C23.3 13 26 14.5 26 17.5C26 20.5 23.3 22 20 22C16.7 22 14 23.5 14 26.5"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M15 20H25"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
    <span className="text-[11px] font-extrabold tracking-wider text-[#00629B] dark:text-sky-400">
      IEEE
    </span>
  </div>
);

const DelnetIllustration = () => (
  <div className="flex flex-col items-center justify-center gap-1" aria-hidden="true">
    <svg viewBox="0 0 44 44" fill="none" className="h-11 w-11">
      <circle cx="22" cy="22" r="10" stroke="#1E3A5F" strokeWidth="1.8" />
      <ellipse cx="22" cy="22" rx="5" ry="10" stroke="#1E3A5F" strokeWidth="1.4" />
      <path d="M12 22h20" stroke="#1E3A5F" strokeWidth="1.4" />
      <circle cx="22" cy="6" r="2.2" fill="#0284C7" />
      <circle cx="36" cy="14" r="2.2" fill="#0284C7" />
      <circle cx="36" cy="30" r="2.2" fill="#0284C7" />
      <circle cx="22" cy="38" r="2.2" fill="#0284C7" />
      <circle cx="8" cy="30" r="2.2" fill="#0284C7" />
      <circle cx="8" cy="14" r="2.2" fill="#0284C7" />
      <path d="M22 8v4M34 15l-3.5 2M34 29l-3.5-2M22 36v-4M10 29l3.5-2M10 15l3.5 2" stroke="#0284C7" strokeWidth="1.4" />
    </svg>
    <span className="text-[10px] font-extrabold tracking-wider text-[#1E3A5F] dark:text-sky-400">
      DELNET
    </span>
  </div>
);

const MagzterIllustration = () => (
  <div className="flex flex-col items-center justify-center gap-1" aria-hidden="true">
    <svg viewBox="0 0 48 40" fill="none" className="h-10 w-12">
      <path
        d="M6 32L12 8h7l5 13 5-13h7l6 24h-7l-3.5-14-5.5 14h-4l-5.5-14L13 32H6Z"
        fill="#E11D48"
      />
    </svg>
    <span className="text-[10px] font-extrabold tracking-wider text-[#BE123C] dark:text-rose-400">
      MAGZTER
    </span>
  </div>
);

const NdlIllustration = () => (
  <div className="flex flex-col items-center justify-center gap-1" aria-hidden="true">
    <svg viewBox="0 0 44 44" fill="none" className="h-11 w-11">
      <circle cx="22" cy="22" r="16" stroke="#0F766E" strokeWidth="2" fill="#CCFBF1" fillOpacity="0.5" />
      <path d="M13 24c3-2 6-2 9 0 3-2 6-2 9 0v7c-3-2-6-2-9 0-3-2-6-2-9 0v-7Z" fill="#0F766E" />
      <circle cx="22" cy="14" r="3" fill="#0D9488" />
    </svg>
    <span className="text-[10px] font-extrabold tracking-wider text-[#0F766E] dark:text-teal-400">
      NDL INDIA
    </span>
  </div>
);

const InflibnetIllustration = () => (
  <div className="flex flex-col items-center justify-center gap-1" aria-hidden="true">
    <svg viewBox="0 0 44 44" fill="none" className="h-11 w-11">
      <circle cx="22" cy="13" r="7" stroke="#3730A3" strokeWidth="2" fill="#E0E7FF" />
      <ellipse cx="22" cy="13" rx="3.5" ry="7" stroke="#3730A3" strokeWidth="1.4" />
      <path d="M15 13h14" stroke="#3730A3" strokeWidth="1.4" />
      <rect x="17" y="21" width="10" height="14" rx="1.5" fill="#4338CA" />
      <path d="M14 35h16" stroke="#312E81" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
    <span className="text-[9.5px] font-extrabold tracking-wider text-[#3730A3] dark:text-indigo-400">
      INFLIBNET
    </span>
  </div>
);

const NptelIllustration = () => (
  <div className="flex flex-col items-center justify-center gap-1" aria-hidden="true">
    <svg viewBox="0 0 44 44" fill="none" className="h-11 w-11">
      <circle cx="22" cy="22" r="16" stroke="#D97706" strokeWidth="2.5" strokeDasharray="3 2" />
      <ellipse cx="22" cy="22" rx="11" ry="4.5" transform="rotate(30 22 22)" stroke="#B91C1C" strokeWidth="1.6" />
      <ellipse cx="22" cy="22" rx="11" ry="4.5" transform="rotate(-30 22 22)" stroke="#B91C1C" strokeWidth="1.6" />
      <ellipse cx="22" cy="22" rx="11" ry="4.5" transform="rotate(90 22 22)" stroke="#B91C1C" strokeWidth="1.6" />
      <circle cx="22" cy="22" r="2.5" fill="#B91C1C" />
    </svg>
    <span className="text-[11px] font-extrabold tracking-wider text-[#B91C1C] dark:text-rose-400">
      NPTEL
    </span>
  </div>
);

const RealBooksIllustration = () => (
  <img
    src={collegeLogo}
    alt="Amrita Sai Library Search"
    className="h-16 w-16 object-contain"
  />
);

const LIBRARY_OVERVIEW_ITEMS = [
  {
    id: "ieee",
    title: "IEEE Membership",
    desc: "E-Books & E-Journals — access peer-reviewed engineering journals, IEEE conference papers, and technical standards.",
    Illustration: IeeeIllustration,
    tileClass:
      "bg-emerald-50/90 border-emerald-100/90 hover:border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800/40 dark:hover:border-emerald-700/60",
  },
  {
    id: "delnet",
    title: "DELNET",
    desc: "E-Books & E-Journals — Developing Library Network discovery portal for engineering and academic resources.",
    Illustration: DelnetIllustration,
    tileClass:
      "bg-blue-50/90 border-blue-100/90 hover:border-blue-200 dark:bg-blue-950/30 dark:border-blue-800/40 dark:hover:border-blue-700/60",
  },
  {
    id: "magzter",
    title: "MAGZTER",
    desc: "10,000+ Magazines, Newspapers and Curated Premium Stories across science, technology, and current affairs.",
    Illustration: MagzterIllustration,
    tileClass:
      "bg-amber-50/90 border-amber-100/90 hover:border-amber-200 dark:bg-amber-950/30 dark:border-amber-800/40 dark:hover:border-amber-700/60",
  },
  {
    id: "ndl",
    title: "National Digital Library (NDL)",
    desc: "One Library... A Million Possibilities — Ministry of Education repository of textbooks, theses, and journals.",
    Illustration: NdlIllustration,
    tileClass:
      "bg-teal-50/90 border-teal-100/90 hover:border-teal-200 dark:bg-teal-950/30 dark:border-teal-800/40 dark:hover:border-teal-700/60",
  },
  {
    id: "inflibnet",
    title: "INFLIBNET (SHODH SINDHU)",
    desc: "e-ShodhSindhu consortium for academic e-journals, research databases, and scholarly publications.",
    Illustration: InflibnetIllustration,
    tileClass:
      "bg-indigo-50/90 border-indigo-100/90 hover:border-indigo-200 dark:bg-indigo-950/30 dark:border-indigo-800/40 dark:hover:border-indigo-700/60",
  },
  {
    id: "nptel",
    title: "SWAYAM NPTEL",
    desc: "Videos, Books & E-Journals — structured IIT & IISc video lectures, transcripts, and engineering courses.",
    Illustration: NptelIllustration,
    tileClass:
      "bg-rose-50/90 border-rose-100/90 hover:border-rose-200 dark:bg-rose-950/30 dark:border-rose-800/40 dark:hover:border-rose-700/60",
  },
  {
    id: "openlibrary",
    title: "Amrita Sai Library Search",
    desc: "Search thousands of reference textbooks and save books directly to your personal shelf.",
    Illustration: RealBooksIllustration,
    tileClass:
      "bg-violet-50/90 border-violet-100/90 hover:border-violet-200 dark:bg-violet-950/30 dark:border-violet-800/40 dark:hover:border-violet-700/60",
  },
];

const COLLEGE_RESOURCES = {
  ieee: {
    title: "IEEE Xplore",
    scope: "E-Books, E-Journals, Conference Papers & Technical Standards",
    primaryUrl: import.meta.env.VITE_IEEE_URL || "https://ieeexplore.ieee.org",
    primaryLabel: "Access IEEE",
    secondaryUrl: "https://www.ieee.org/membership",
    secondaryLabel: "Open IEEE Membership",
    hasCredentials: true,
  },
  delnet: {
    title: "DELNET",
    scope: "E-Books, E-Journals — Open: New discovery portal",
    primaryUrl: "http://www.delnet.in",
    primaryLabel: "Open DELNET Portal",
    secondaryUrl: "http://164.100.247.30",
    secondaryLabel: "Open Discovery Portal (164.100.247.30)",
    hasCredentials: true,
  },
  magzter: {
    title: "MAGZTER",
    scope: "10,000+ Magazines, Newspapers and Curated Premium Stories",
    primaryUrl: "https://www.magzter.com",
    primaryLabel: "Open Magzter",
    hasCredentials: true,
  },
  ndl: {
    title: "National Digital Library (NDL)",
    scope: "One Library... A Million Possibilities...",
    primaryUrl: "https://ndl.iitkgp.ac.in/account/registration",
    primaryLabel: "Open NDL Registration",
    secondaryUrl: "https://ndl.iitkgp.ac.in/",
    secondaryLabel: "Open NDL Portal",
    hasCredentials: true,
  },
  inflibnet: {
    title: "INFLIBNET (SHODH SINDHU)",
    scope: "Research Made Easy",
    primaryUrl: "https://www.inflibnet.ac.in",
    primaryLabel: "Open INFLIBNET",
    hasCredentials: true,
  },
  nptel: {
    title: "SWAYAM NPTEL",
    scope: "Videos, Books, E-Journals — Learn Anytime... Anywhere...",
    primaryUrl: "https://swayam.gov.in/nc_details/NPTEL",
    primaryLabel: "Open SWAYAM NPTEL",
    internalLink: "/courses?track=nptel",
    internalLabel: "Browse In-App NPTEL Courses",
    hasCredentials: false,
  },
};

export const LibraryPage = () => {
  const { user } = useAuth();
  const [portalCredentials, setPortalCredentials] = useState({});
  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "ieee" | "portals" | "nptel" | "openlibrary"
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("computer_science");
  const [books, setBooks] = useState([]);
  const [isBooksLoading, setIsBooksLoading] = useState(true);
  const [savedBookKeys, setSavedBookKeys] = useState(() => {
    try {
      const saved = localStorage.getItem("saved_library_books");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [copiedValue, setCopiedValue] = useState(null);
  const booksAbortRef = useRef(null);
  const hasLoadedBooksRef = useRef(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (booksAbortRef.current) booksAbortRef.current.abort();
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setPortalCredentials({});
      return;
    }
    const controller = new AbortController();
    api.library
      .getPortalCredentials({ signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted && res?.data && typeof res.data === "object") {
          setPortalCredentials(res.data);
        }
      })
      .catch(() => {});
    return () => {
      controller.abort();
    };
  }, [user]);

  const handleCopy = async (label, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedValue(value);
      toast.success(`${label} copied`);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedValue(null), 1800);
    } catch {
      toast.error("Failed to copy to clipboard");
    }
  };

  // Fetch real books via backend Google Books API proxy (with Open Library fallback)
  const fetchRealBooks = useCallback(async (queryText) => {
    if (booksAbortRef.current) {
      booksAbortRef.current.abort();
    }
    const controller = new AbortController();
    booksAbortRef.current = controller;

    setIsBooksLoading(true);
    const query = queryText?.trim() || "computer science";

    try {
      const apiRes = await fetch(
        `/api/library/books?q=${encodeURIComponent(query)}`,
        { signal: controller.signal },
      );
      if (apiRes.ok) {
        const apiData = await apiRes.json();
        if (controller.signal.aborted) return;
        if (apiData?.success && Array.isArray(apiData.data)) {
          setBooks(apiData.data);
          return;
        }
      }

      const res = await fetch(
        `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=18&mode=everything`,
        { signal: controller.signal },
      );
      if (!res.ok) throw new Error("Failed to fetch from Open Library");
      const data = await res.json();
      if (controller.signal.aborted) return;
      if (data && Array.isArray(data.docs)) {
        const formatted = data.docs.map((doc) => ({
          key: doc.key,
          title: doc.title,
          author: doc.author_name
            ? doc.author_name.slice(0, 3).join(", ")
            : "Various Authors",
          firstYear: doc.first_publish_year || "N/A",
          metaLabel: `${doc.edition_count || 1} editions`,
          coverUrl: doc.cover_i
            ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
            : "",
          subjects: doc.subject ? doc.subject.slice(0, 3) : [],
          readUrl: `https://openlibrary.org${doc.key}`,
        }));
        setBooks(formatted);
      }
    } catch (err) {
      if (err?.name === "AbortError") return;
      console.warn("Error fetching real books:", err);
      toast.error(
        "Could not load online library books. Check internet connection.",
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsBooksLoading(false);
      }
    }
  }, []);

  // Lazy-load default books only when the user opens the Library Search tab
  useEffect(() => {
    if (activeTab === "openlibrary" && !hasLoadedBooksRef.current) {
      hasLoadedBooksRef.current = true;
      fetchRealBooks("computer science");
    }
  }, [activeTab, fetchRealBooks]);

  const handleTopicClick = (topic) => {
    setSelectedTopic(topic.id);
    setSearchQuery("");
    fetchRealBooks(topic.query);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSelectedTopic("custom");
    fetchRealBooks(searchQuery.trim());
  };

  const toggleBookmark = (key, title) => {
    setSavedBookKeys((prev) => {
      const exists = prev.includes(key);
      const updated = exists
        ? prev.filter((item) => item !== key)
        : [...prev, key];
      try {
        localStorage.setItem("saved_library_books", JSON.stringify(updated));
      } catch {
        /* ignore storage errors */
      }
      if (exists) {
        toast.info(`Removed "${title}" from your shelf`);
      } else {
        toast.success(`Saved "${title}" to your personal shelf`);
      }
      return updated;
    });
  };

  return (
    <div
      className={`container mx-auto px-4 animate-fade-in ${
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
          <p className="mt-3 text-sm sm:text-base text-muted-foreground">
            Explore our curated academic resources and learning materials.
          </p>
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

      {/* TAB 1: Real Books Live from Open Library */}
      {activeTab === "openlibrary" && (
        <div className="space-y-6">
          {/* Real Search Input */}
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-col sm:flex-row gap-3 items-stretch bg-card p-3 rounded-2xl border"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                placeholder="Search real books by title"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background/60 px-3 py-2 pl-9 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    fetchRealBooks("computer science");
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>

          {/* Quick Academic Topics Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {ACADEMIC_TOPICS.map((topic) => (
              <button
                key={topic.id}
                type="button"
                onClick={() => handleTopicClick(topic)}
                className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium transition-all shrink-0 ${
                  selectedTopic === topic.id
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-card border text-muted-foreground hover:text-foreground hover:bg-accent"
                }`}
              >
                {topic.label}
              </button>
            ))}
          </div>

          {/* Books List Grid */}
          {isBooksLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {["book-sk-1", "book-sk-2", "book-sk-3", "book-sk-4", "book-sk-5", "book-sk-6"].map((sk) => (
                <div
                  key={sk}
                  className="p-4 rounded-2xl border bg-card flex gap-4"
                >
                  <div className="animate-pulse rounded-lg bg-muted w-20 h-28 shrink-0" />
                  <div className="space-y-2 flex-1">
                    <div className="animate-pulse rounded bg-muted h-4 w-3/4" />
                    <div className="animate-pulse rounded bg-muted h-3 w-1/2" />
                    <div className="animate-pulse rounded bg-muted h-3 w-full mt-4" />
                    <div className="animate-pulse rounded-lg bg-muted h-8 w-24 mt-2" />
                  </div>
                </div>
              ))}
            </div>
          ) : books.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {books.map((book) => {
                const isSaved = savedBookKeys.includes(book.key);
                return (
                  <div
                    key={book.key}
                    className="group relative flex flex-col justify-between rounded-2xl border bg-card p-5 hover:border-primary/40 hover:shadow-lg transition-all animate-fade-in"
                  >
                    <div className="flex gap-4">
                      {/* Real Book Cover or Fallback */}
                      <div className="w-20 h-28 shrink-0 rounded-lg overflow-hidden border bg-muted/40 flex items-center justify-center relative shadow-xs">
                        {book.coverUrl ? (
                          <img
                            src={book.coverUrl}
                            alt={`Book cover for ${book.title}`}
                            width={80}
                            height={112}
                            className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-300"
                            loading="lazy"
                            decoding="async"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          <BookOpen className="h-8 w-8 text-muted-foreground/40" />
                        )}
                      </div>

                      {/* Book Details */}
                      <div className="flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-1">
                          <h3 className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                            {book.title}
                          </h3>
                          <button
                            type="button"
                            onClick={() => toggleBookmark(book.key, book.title)}
                            className={`p-1.5 rounded-lg border shrink-0 transition-colors ${
                              isSaved
                                ? "bg-primary text-primary-foreground border-primary"
                                : "text-muted-foreground hover:text-foreground border-border"
                            }`}
                            title={isSaved ? "Saved" : "Save to shelf"}
                            aria-label={isSaved ? `Remove ${book.title} from shelf` : `Save ${book.title} to shelf`}
                          >
                            <Bookmark
                              className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`}
                            />
                          </button>
                        </div>

                        <p className="text-xs text-muted-foreground line-clamp-1">
                          By{" "}
                          <span className="text-foreground font-medium">
                            {book.author}
                          </span>
                        </p>

                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground pt-1">
                          <span>Published: {book.firstYear}</span>
                          <span>•</span>
                          <span>{book.metaLabel}</span>
                        </div>

                        {book.subjects && book.subjects.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1.5">
                            {book.subjects.slice(0, 2).map((s) => (
                              <span
                                key={s}
                                className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground line-clamp-1"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom Link Action */}
                    <div className="mt-4 pt-3 border-t flex items-center justify-between text-xs">
                      <span className="text-muted-foreground flex items-center gap-1 text-[11px]">
                        <Layers className="h-3 w-3" />
                        <span>Open Library Catalog</span>
                      </span>

                      <a
                        href={book.readUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground font-semibold text-xs transition-colors"
                      >
                        <span>View / Read</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16 px-4 border rounded-3xl bg-card/40">
              <BookOpen className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-foreground">
                No books found
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
                Try searching for a different textbook title, author, or
                keyword.
              </p>
              <button
                type="button"
                onClick={() => fetchRealBooks("computer science")}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 mt-4"
              >
                Reset to Computer Science
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB: Institutional Digital Resource Details (No Fake Data) */}
      {COLLEGE_RESOURCES[activeTab] && (() => {
        const res = COLLEGE_RESOURCES[activeTab];
        const creds = Array.isArray(portalCredentials[activeTab])
          ? portalCredentials[activeTab]
          : [];
        const overviewItem = LIBRARY_OVERVIEW_ITEMS.find((i) => i.id === activeTab);
        const Illustration = overviewItem?.Illustration;
        return (
          <div className="max-w-3xl rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              {Illustration && (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border bg-background p-2 shadow-xs">
                  <Illustration />
                </div>
              )}
              <div>
                <h2 className="font-display text-2xl font-semibold text-foreground">
                  {res.title}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">{res.scope}</p>
                {res.primaryUrl && (
                  <a
                    href={res.primaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline break-all"
                  >
                    <span>{res.primaryUrl}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                )}
              </div>
            </div>

            {res.hasCredentials && !user && (
              <div className="rounded-xl border border-border/70 bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
                Sign in with your college account to view Amrita Sai Institute access credentials.
              </div>
            )}

            {creds.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Amrita Sai Institute Access Credentials
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {creds.map((cred) => (
                    <div
                      key={cred.label}
                      className="flex items-center justify-between gap-3 rounded-xl border bg-muted/40 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          {cred.label}
                        </p>
                        <p className="text-sm font-semibold text-foreground break-all select-all">
                          {cred.value}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(cred.label, cred.value)}
                        aria-label={`Copy ${cred.label}`}
                        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground shrink-0 h-8 w-8"
                      >
                        {copiedValue === cred.value ? (
                          <Check className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Copy className="h-4 w-4 text-muted-foreground" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {res.primaryUrl && (
                <a
                  href={res.primaryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
                >
                  <span>{res.primaryLabel}</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
              {res.secondaryUrl && (
                <a
                  href={res.secondaryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
                >
                  <span>{res.secondaryLabel}</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
              {res.internalLink && (
                <Link
                  to={res.internalLink}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
                >
                  <span>{res.internalLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default LibraryPage;
