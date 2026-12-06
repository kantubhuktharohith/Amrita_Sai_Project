import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Search,
  ExternalLink,
  Layers,
  Bookmark,
  FileText,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { fetchNotesWithProfiles } from "@/lib/noteQueries";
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

export const LibraryPage = () => {
  const [activeTab, setActiveTab] = useState("openlibrary"); // "openlibrary" | "campus" | "portals"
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

  // Fetch real approved study notes & materials from CampusOrbit database
  const { data: campusNotes = [], isLoading: isCampusLoading } = useQuery({
    queryKey: ["campus-library-materials"],
    queryFn: () => fetchNotesWithProfiles({ status: "approved", limit: 30 }),
    staleTime: 5 * 60 * 1000,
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

  // Fetch real books live from Open Library public API
  const fetchRealBooks = useCallback(async (queryText) => {
    setIsBooksLoading(true);
    try {
      const query = queryText?.trim() || "computer science";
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
          editionCount: doc.edition_count || 1,
          coverId: doc.cover_i,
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
    <div className="container max-w-7xl mx-auto px-4 py-5 space-y-8 animate-fade-in">
      {/* Header Banner */}

      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold">Academic Library</h1>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b gap-2 pb-px overflow-x-auto scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          onClick={() => setActiveTab("openlibrary")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "openlibrary"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>Real Books & Textbooks ({books.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("campus")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "campus"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>Campus Approved Materials ({campusNotes.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("portals")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
            activeTab === "portals"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>National & Global Repositories ({displayPortals.length})</span>
        </button>
      </div>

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
                        {book.coverId ? (
                          <img
                            src={`https://covers.openlibrary.org/b/id/${book.coverId}-M.jpg`}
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
                          <span>First published: {book.firstYear}</span>
                          <span>•</span>
                          <span>{book.editionCount} editions</span>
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

      {/* TAB 2: Campus Approved Study Materials from Database */}
      {activeTab === "campus" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Official lecture notes, handouts, and textbooks approved by Amrita
              Sai faculty.
            </p>
            <Link to="/browse">
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl text-xs gap-1.5"
              >
                <span>Browse All Notes</span>
                <ExternalLink className="h-3 w-3" />
              </Button>
            </Link>
          </div>

          {isCampusLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Skeleton key={i} className="h-32 rounded-2xl" />
              ))}
            </div>
          ) : campusNotes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {campusNotes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-2xl border bg-card p-5 flex flex-col justify-between hover:border-primary/40 hover:shadow-md transition-all"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary" className="text-[10px]">
                        Semester {note.semester || "All"}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground">
                        {note.department || "General"}
                      </span>
                    </div>

                    <h3 className="font-bold text-sm text-foreground line-clamp-2">
                      {note.title}
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {note.description ||
                        "Campus uploaded syllabus reference material."}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t flex items-center justify-between text-xs">
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <FileText className="h-3 w-3" />
                      <span>{note.subject || "Study Notes"}</span>
                    </span>

                    <Link
                      to={`/note/${note.id}`}
                      className="inline-flex items-center gap-1 text-primary hover:underline font-semibold text-xs"
                    >
                      <span>Read Material</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 border rounded-2xl bg-card/40">
              <FileText className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                No approved campus notes available yet.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: National & Global Digital Repositories */}
      {activeTab === "portals" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayPortals.map((portal) => {
            const title = portal.title || portal.name;
            const desc = portal.description || portal.desc;
            const badge =
              portal.badge || portal.category || "Academic Resource";
            return (
              <a
                key={portal.id || portal.name || portal.title}
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group p-5 rounded-2xl border bg-card/60 hover:bg-card hover:border-primary/40 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <Badge
                      variant="secondary"
                      className="text-[10px] font-semibold"
                    >
                      {badge}
                    </Badge>
                    <ExternalLink className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                  <h3 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors mb-1">
                    {title}
                  </h3>
                  {portal.author && (
                    <p className="text-[11px] text-muted-foreground font-medium mb-1.5">
                      By {portal.author}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {desc}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t text-[11px] font-semibold text-primary flex items-center gap-1">
                  Open Repository / Book <ExternalLink className="h-3 w-3" />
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
