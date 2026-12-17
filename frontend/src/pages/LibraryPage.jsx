import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  Search,
  ExternalLink,
  Layers,
  Bookmark,
  X,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { libraryStore } from "@/lib/libraryStore";

// Verified National & Global Digital Repositories
const DIGITAL_PORTALS = [
  {
    name: "National Digital Library of India (NDLI)",
    desc: "Ministry of Education repository with 70M+ textbooks, thesis, journals, and questions.",
    url: "https://ndl.iitkgp.ac.in/",
    badge: "Govt of India",
  },
  {
    name: "NPTEL / Swayam Library",
    desc: "Free video lectures, lecture notes, and downloadable course handouts from top IITs and IISc.",
    url: "https://nptel.ac.in/",
    badge: "IITs / IISc",
  },
  {
    name: "IEEE Xplore Open Access",
    desc: "Peer-reviewed engineering research articles, international standards, and conference papers.",
    url: "https://ieeexplore.ieee.org/",
    badge: "Research",
  },
  {
    name: "Directory of Open Access Books (DOAB)",
    desc: "Over 80,000 academic peer-reviewed open access books and scholarly monographs.",
    url: "https://www.doabooks.org/",
    badge: "Open Access",
  },
  {
    name: "arXiv Open Science Repository",
    desc: "Free open-access distribution service for 2M+ scholarly articles in computer science, physics, and AI.",
    url: "https://arxiv.org/",
    badge: "Cornell / STEM",
  },
  {
    name: "Internet Archive / Open Library",
    desc: "Over 3 million open public digital books, reference editions, and historical research volumes.",
    url: "https://openlibrary.org/",
    badge: "Global Library",
  },
];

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

const LIBRARY_OVERVIEW_CARDS = [
  {
    id: "ieee",
    tag: "IEEE XPLORE",
    title: "IEEE",
    desc: "Access peer-reviewed engineering journals, IEEE conference papers, and technical standards.",
    action: "Explore IEEE",
    image: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80",
  },
  {
    id: "portals",
    tag: "DIGITAL REPOSITORIES",
    title: "Online Resources",
    desc: "Discover NDLI, DOAB, MIT OpenCourseWare, and curated open-access academic portals.",
    action: "Explore Online Resources",
    image: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&auto=format&fit=crop&q=80",
  },
  {
    id: "nptel",
    tag: "IITs & IISc",
    title: "NPTEL",
    desc: "Watch structured IIT & IISc video lectures, transcripts, and SWAYAM engineering courses.",
    action: "Explore NPTEL",
    image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80",
  },
  {
    id: "openlibrary",
    tag: "OPEN LIBRARY",
    title: "Real Books & Textbooks",
    desc: "Search thousands of reference textbooks and save books directly to your personal shelf.",
    action: "Search textbooks",
    image: "https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=800&auto=format&fit=crop&q=80",
  },
];

export const LibraryPage = () => {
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

  // Fetch verified digital repositories & textbooks from database
  const { data: dbLibraryItems = [] } = useQuery({
    queryKey: ["database-library-items"],
    queryFn: () => libraryStore.fetchLibraryItems(),
    initialData: () => libraryStore.getLibraryItems(),
    staleTime: 5 * 60 * 1000,
  });

  const displayPortals =
    dbLibraryItems && dbLibraryItems.length > 0
      ? dbLibraryItems
      : DIGITAL_PORTALS;

  // Fetch real books via backend Google Books API proxy (with Open Library fallback)
  const fetchRealBooks = useCallback(async (queryText) => {
    setIsBooksLoading(true);
    const query = queryText?.trim() || "computer science";

    try {
      const apiRes = await fetch(
        `/api/library/books?q=${encodeURIComponent(query)}`,
      );
      if (apiRes.ok) {
        const apiData = await apiRes.json();
        if (apiData?.success && Array.isArray(apiData.data)) {
          setBooks(apiData.data);
          return;
        }
      }

      const res = await fetch(
        `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=18&mode=everything`,
      );
      if (!res.ok) throw new Error("Failed to fetch from Open Library");
      const data = await res.json();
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
      console.warn("Error fetching real books:", err);
      toast.error(
        "Could not load online library books. Check internet connection.",
      );
    } finally {
      setIsBooksLoading(false);
    }
  }, []);

  // Initial load with default topic
  useEffect(() => {
    fetchRealBooks("computer science");
  }, [fetchRealBooks]);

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
    <div className="container max-w-7xl mx-auto px-4 py-4 space-y-4 animate-fade-in">
      {/* Header Banner */}

      <div>
        <h1 className="font-display text-2xl font-bold">Academic Library</h1>
      </div>

      {activeTab !== "overview" && (
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setActiveTab("overview")}
            className="gap-1.5 text-muted-foreground hover:text-foreground -ml-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Library
          </Button>
        </div>
      )}

      {/* TAB: Overview (2x2 Category Cards) */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {LIBRARY_OVERVIEW_CARDS.map((card, idx) => (
            <button
              key={card.id}
              type="button"
              onClick={() => setActiveTab(card.id)}
              className="group text-left flex flex-col h-full rounded-xl border border-border/70 bg-card overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-300/80 dark:hover:border-emerald-600/50 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="relative h-28 sm:h-32 w-full overflow-hidden bg-muted">
                <img
                  src={card.image}
                  alt={card.title}
                  className="h-full w-full object-cover group-hover:scale-103 transition-transform duration-300"
                  loading={idx < 2 ? "eager" : "lazy"}
                />
                <div className="absolute top-2.5 left-2.5">
                  <span className="rounded-md bg-white/95 dark:bg-black/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-foreground shadow-xs backdrop-blur-xs">
                    {card.tag}
                  </span>
                </div>
              </div>

              <div className="p-3.5 flex flex-col justify-between flex-1 w-full">
                <div>
                  <h2 className="font-display text-base font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
                    {card.title}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1 leading-snug line-clamp-2">
                    {card.desc}
                  </p>
                </div>

                <div className="pt-3 mt-auto flex items-center justify-between text-xs font-semibold text-foreground group-hover:text-primary transition-colors w-full">
                  <span>{card.action}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transform group-hover:translate-x-1 transition-transform"
                    aria-hidden="true"
                  />
                </div>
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
              <Input
                placeholder="Search real books by title"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-background/60"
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
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="p-4 rounded-2xl border bg-card flex gap-4"
                >
                  <Skeleton className="w-20 h-28 rounded-lg shrink-0" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-3/4 rounded" />
                    <Skeleton className="h-3 w-1/2 rounded" />
                    <Skeleton className="h-3 w-full rounded mt-4" />
                    <Skeleton className="h-8 w-24 rounded-lg mt-2" />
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
                          <h3 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors line-clamp-2 leading-snug">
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
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchRealBooks("computer science")}
                className="mt-4 rounded-xl"
              >
                Reset to Computer Science
              </Button>
            </div>
          )}
        </div>
      )}

      {/* TAB: IEEE */}
      {activeTab === "ieee" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <a
            href="https://ieeexplore.ieee.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col h-full rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-300/80 dark:hover:border-emerald-600/50 transition-all duration-200"
          >
            <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-muted">
              <img
                src="https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80"
                alt="IEEE Xplore Digital Library"
                className="h-full w-full object-cover group-hover:scale-103 transition-transform duration-300"
              />
              <div className="absolute top-3 left-3">
                <span className="rounded-md bg-white/95 dark:bg-black/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-foreground shadow-xs backdrop-blur-xs">
                  IEEE XPLORE
                </span>
              </div>
            </div>
            <div className="p-5 flex flex-col justify-between flex-1">
              <div>
                <h3 className="font-display text-lg font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
                  IEEE Xplore Digital Library
                </h3>
                <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                  Search peer-reviewed engineering journals, IEEE conference
                  papers, and international technical standards.
                </p>
              </div>
              <div className="pt-5 mt-auto flex items-center justify-between text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                <span>Access IEEE Xplore</span>
                <ArrowRight className="h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </a>

          <a
            href="https://ieeexplore.ieee.org/browse/periodicals/title"
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col h-full rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-300/80 dark:hover:border-emerald-600/50 transition-all duration-200"
          >
            <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-muted">
              <img
                src="https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&auto=format&fit=crop&q=80"
                alt="IEEE Open Access Journals"
                className="h-full w-full object-cover group-hover:scale-103 transition-transform duration-300"
              />
              <div className="absolute top-3 left-3">
                <span className="rounded-md bg-white/95 dark:bg-black/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-foreground shadow-xs backdrop-blur-xs">
                  OPEN ACCESS
                </span>
              </div>
            </div>
            <div className="p-5 flex flex-col justify-between flex-1">
              <div>
                <h3 className="font-display text-lg font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
                  IEEE Open Access Journals &amp; Transactions
                </h3>
                <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                  Browse open-access IEEE Access articles across AI, VLSI, Power
                  Systems, IoT, Cybersecurity, and Communications.
                </p>
              </div>
              <div className="pt-5 mt-auto flex items-center justify-between text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                <span>Browse IEEE journals</span>
                <ArrowRight className="h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </a>
        </div>
      )}

      {/* TAB: NPTEL */}
      {activeTab === "nptel" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <a
            href="https://nptel.ac.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col h-full rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-300/80 dark:hover:border-emerald-600/50 transition-all duration-200"
          >
            <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-muted">
              <img
                src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80"
                alt="NPTEL Official Portal"
                className="h-full w-full object-cover group-hover:scale-103 transition-transform duration-300"
              />
              <div className="absolute top-3 left-3">
                <span className="rounded-md bg-white/95 dark:bg-black/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-foreground shadow-xs backdrop-blur-xs">
                  IITs &amp; IISc
                </span>
              </div>
            </div>
            <div className="p-5 flex flex-col justify-between flex-1">
              <div>
                <h3 className="font-display text-lg font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
                  NPTEL Official Portal
                </h3>
                <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                  Access free video lectures, lecture transcripts, and
                  downloadable course handouts from IITs and IISc.
                </p>
              </div>
              <div className="pt-5 mt-auto flex items-center justify-between text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                <span>Open NPTEL portal</span>
                <ArrowRight className="h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </a>

          <Link
            to="/courses?track=nptel"
            className="group flex flex-col h-full rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-300/80 dark:hover:border-emerald-600/50 transition-all duration-200"
          >
            <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-muted">
              <img
                src="https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=800&auto=format&fit=crop&q=80"
                alt="CampusOrbit NPTEL Video Courses"
                className="h-full w-full object-cover group-hover:scale-103 transition-transform duration-300"
              />
              <div className="absolute top-3 left-3">
                <span className="rounded-md bg-white/95 dark:bg-black/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-foreground shadow-xs backdrop-blur-xs">
                  IN-APP COURSES
                </span>
              </div>
            </div>
            <div className="p-5 flex flex-col justify-between flex-1">
              <div>
                <h3 className="font-display text-lg font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
                  CampusOrbit NPTEL Video Courses
                </h3>
                <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                  Watch curated NPTEL &amp; SWAYAM course playlists directly
                  inside CampusOrbit and track your progress.
                </p>
              </div>
              <div className="pt-5 mt-auto flex items-center justify-between text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                <span>Browse NPTEL courses</span>
                <ArrowRight className="h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </Link>
        </div>
      )}

      {/* TAB 2: National & Global Digital Repositories */}
      {activeTab === "portals" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayPortals.map((portal, idx) => {
            const title = portal.title || portal.name;
            const desc = portal.description || portal.desc;
            const badge =
              portal.badge || portal.category || "Academic Resource";
            const portalImages = [
              "https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=800&auto=format&fit=crop&q=80",
              "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80",
              "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&auto=format&fit=crop&q=80",
              "https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80",
            ];
            const cardImage = portalImages[idx % portalImages.length];
            return (
              <a
                key={portal.id || portal.name || portal.title}
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col h-full rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-300/80 dark:hover:border-emerald-600/50 transition-all duration-200"
              >
                <div className="relative h-40 w-full overflow-hidden bg-muted">
                  <img
                    src={cardImage}
                    alt={title}
                    className="h-full w-full object-cover group-hover:scale-103 transition-transform duration-300"
                    loading="lazy"
                  />
                  <div className="absolute top-3 left-3">
                    <span className="rounded-md bg-white/95 dark:bg-black/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-foreground shadow-xs backdrop-blur-xs">
                      {badge}
                    </span>
                  </div>
                </div>

                <div className="p-5 flex flex-col justify-between flex-1">
                  <div>
                    <h3 className="font-display text-lg font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
                      {title}
                    </h3>
                    {portal.author && (
                      <p className="text-[11px] text-muted-foreground font-medium mt-1">
                        By {portal.author}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                      {desc}
                    </p>
                  </div>
                  <div className="pt-5 mt-auto flex items-center justify-between text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                    <span>Access resource</span>
                    <ArrowRight className="h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default LibraryPage;
