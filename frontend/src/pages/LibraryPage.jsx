import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Search,
  ExternalLink,
  X,
  ArrowRight,
  ArrowLeft,
  Cpu,
  Network,
  Newspaper,
  Library,
  GraduationCap,
  PlayCircle,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import collegeLogo from "@/assets/college-logo.webp";

const IeeeIllustration = () => (
  <div
    className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
    aria-hidden="true"
  >
    <Cpu className="h-6 w-6" />
  </div>
);

const DelnetIllustration = () => (
  <div
    className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
    aria-hidden="true"
  >
    <Network className="h-6 w-6" />
  </div>
);

const MagzterIllustration = () => (
  <div
    className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
    aria-hidden="true"
  >
    <Newspaper className="h-6 w-6" />
  </div>
);

const NdlIllustration = () => (
  <div
    className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300"
    aria-hidden="true"
  >
    <Library className="h-6 w-6" />
  </div>
);

const InflibnetIllustration = () => (
  <div
    className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300"
    aria-hidden="true"
  >
    <GraduationCap className="h-6 w-6" />
  </div>
);

const NptelIllustration = () => (
  <div
    className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300"
    aria-hidden="true"
  >
    <PlayCircle className="h-6 w-6" />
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
    primaryUrl: import.meta.env.VITE_IEEE_URL || "https://ieeexplore.ieee.org/browse/books/title",
    primaryLabel: "Access IEEE",
    secondaryUrl: "https://www.ieee.org/membership",
    secondaryLabel: "Open IEEE Membership",
    benefits: [
      "Find peer-reviewed base papers and reference architectures for mini and final-year projects.",
      "Read IEEE e-books and journals covering AI, IoT, Cybersecurity, ECE, EEE, and core engineering.",
      "Learn IEEE paper formatting and publish research in recognized conferences and journals.",
      "Explore real-world technical standards (like Wi-Fi/802.11, networking, and power systems).",
      "Strengthen resumes for placements, technical interviews, and MS/M.Tech applications.",
    ],
  },
  delnet: {
    title: "DELNET",
    scope: "E-Books, E-Journals — Open: New discovery portal",
    primaryUrl: "http://www.delnet.in",
    primaryLabel: "Open DELNET Portal",
    secondaryUrl: "http://164.100.247.30",
    secondaryLabel: "Open Discovery Portal (164.100.247.30)",
    benefits: [
      "Search a nationwide union catalog of books, journals, and theses across partner college libraries.",
      "Borrow hard-to-find reference books through Inter-Library Loan (ILL) when not available on campus.",
      "Download full-text e-journals, articles, and academic papers for seminars and assignments.",
      "Support literature surveys for project documentation and postgraduate entrance prep.",
    ],
  },
  magzter: {
    title: "MAGZTER",
    scope: "10,000+ Magazines, Newspapers and Curated Premium Stories",
    primaryUrl: "https://www.magzter.com",
    primaryLabel: "Open Magzter",
    benefits: [
      "Read daily newspapers and current affairs magazines to prepare for Group Discussions and HR interviews.",
      "Follow technology, business, startup, and science magazines to stay updated on industry trends.",
      "Build reading comprehension and vocabulary useful for GATE, GRE, CAT, and placement aptitude tests.",
      "Access curated premium stories anytime on mobile or desktop without buying print subscriptions.",
    ],
  },
  ndl: {
    title: "National Digital Library (NDL)",
    scope: "One Library... A Million Possibilities...",
    primaryUrl: "https://ndl.iitkgp.ac.in/account/registration",
    primaryLabel: "Open NDL Registration",
    secondaryUrl: "https://ndl.iitkgp.ac.in/",
    secondaryLabel: "Open NDL Portal",
    benefits: [
      "Free Ministry of Education repository with textbooks, video lectures, question papers, and solutions.",
      "Filter study material by engineering branch, subject, academic level, and preferred language.",
      "Prepare effectively for semester exams, GATE, and competitive exams using verified Indian academic content.",
      "Explore theses, dissertations, and reference documents for final-year research and seminars.",
    ],
  },
  inflibnet: {
    title: "INFLIBNET (SHODH SINDHU)",
    scope: "Research Made Easy",
    primaryUrl: "https://www.inflibnet.ac.in",
    primaryLabel: "Open INFLIBNET",
    benefits: [
      "Access high-impact scholarly e-journals and research databases through the e-ShodhSindhu consortium.",
      "Discover Indian theses and dissertations via Shodhganga to avoid duplicating project ideas.",
      "Get reliable citations and academic literature for technical seminars, labs, and paper writing.",
      "Especially valuable for honors students, final-year teams, and those planning higher studies.",
    ],
  },
  nptel: {
    title: "SWAYAM NPTEL",
    scope: "Videos, Books, E-Journals — Learn Anytime... Anywhere...",
    primaryUrl: "https://swayam.gov.in/nc_details/NPTEL",
    primaryLabel: "Open SWAYAM NPTEL",
    internalLink: "/courses?track=nptel",
    internalLabel: "Browse In-App NPTEL Courses",
    benefits: [
      "Learn core and emerging engineering subjects directly from IIT and IISc professors for free.",
      "Use video lectures, PDF transcripts, and weekly assignments to clarify tough semester topics.",
      "Earn nationally recognized proctored certificates to add weight to your resume and academic credits.",
      "Build strong fundamentals for GATE, technical interviews, and specialized career tracks.",
    ],
  },
};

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
        <div className="space-y-4">
          {/* Search & Department Filter */}
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-col sm:flex-row gap-3 items-stretch bg-card p-3 rounded-2xl border"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                placeholder="Search by Title, Author, Accession number, or Department..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(0);
                }}
                className="flex h-10 w-full rounded-md border border-input bg-background/60 px-3 py-2 pl-9 pr-9 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setPage(0);
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <select
              value={selectedDept}
              onChange={(e) => {
                setSelectedDept(e.target.value);
                setPage(0);
              }}
              aria-label="Filter by Department"
              className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-52"
            >
              <option value="all">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </form>

          {/* Count Summary */}
          <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
            <span>
              {isBooksLoading
                ? "Searching catalog..."
                : `${totalBooks} book${totalBooks === 1 ? "" : "s"} found`}
            </span>
            {totalBooks > PAGE_SIZE && (
              <span>
                Page {page + 1} of {Math.ceil(totalBooks / PAGE_SIZE)}
              </span>
            )}
          </div>

          {/* Books Table List (No Images) */}
          {isBooksLoading ? (
            <div className="overflow-x-auto rounded-2xl border bg-card">
              <div className="p-6 space-y-3">
                {["sk-1", "sk-2", "sk-3", "sk-4", "sk-5"].map((sk) => (
                  <div
                    key={sk}
                    className="h-8 w-full animate-pulse rounded bg-muted"
                  />
                ))}
              </div>
            </div>
          ) : books.length > 0 ? (
            <div className="overflow-x-auto rounded-2xl border bg-card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40">
                    <th className="h-11 px-4 text-left font-semibold text-muted-foreground w-[72px]">
                      S.No
                    </th>
                    <th className="h-11 px-4 text-left font-semibold text-muted-foreground w-[150px]">
                      Accession No.
                    </th>
                    <th className="h-11 px-4 text-left font-semibold text-muted-foreground">
                      Title
                    </th>
                    <th className="h-11 px-4 text-left font-semibold text-muted-foreground">
                      Author
                    </th>
                    <th className="h-11 px-4 text-left font-semibold text-muted-foreground w-[130px]">
                      Department
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {books.map((book) => (
                    <tr
                      key={book.id}
                      className="border-b last:border-b-0 hover:bg-muted/40 transition-colors"
                    >
                      <td className="px-4 py-3 text-muted-foreground">
                        {book.s_no ?? "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-foreground">
                        {book.accession_number}
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">
                        {book.title}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {book.author || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-muted text-xs font-medium text-foreground">
                          {book.department || "—"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-16 px-4 border rounded-3xl bg-card/40">
              <BookOpen className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-foreground">
                No books found
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
                Try searching by a different Title, Author, Accession number, or
                Department.
              </p>
              {(searchQuery || selectedDept !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedDept("all");
                    setPage(0);
                  }}
                  className="inline-flex items-center justify-center rounded-xl text-sm font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 mt-4"
                >
                  Clear Filters
                </button>
              )}
            </div>
          )}

          {/* Pagination */}
          {totalBooks > PAGE_SIZE && (
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(p - 1, 0))}
                className="inline-flex items-center justify-center rounded-lg border border-input bg-background hover:bg-accent px-3 h-9 text-xs font-medium disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={(page + 1) * PAGE_SIZE >= totalBooks}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center justify-center rounded-lg border border-input bg-background hover:bg-accent px-3 h-9 text-xs font-medium disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB: Institutional Digital Resource Details (No Fake Data) */}
      {COLLEGE_RESOURCES[activeTab] && (() => {
        const res = COLLEGE_RESOURCES[activeTab];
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

            {Array.isArray(res.benefits) && res.benefits.length > 0 && (
              <div className="rounded-xl border border-border/60 bg-muted/30 p-4 sm:p-5 space-y-3">
                <h3 className="text-sm font-semibold text-foreground">
                  How this helps students
                </h3>
                <ul className="space-y-2.5">
                  {res.benefits.map((benefit) => (
                    <li
                      key={benefit}
                      className="flex items-start gap-2.5 text-sm text-muted-foreground leading-relaxed"
                    >
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="rounded-lg border border-amber-200/80 bg-amber-50/80 px-4 py-2.5 text-sm font-medium text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
              For membership, please visit the college library to get ID and password.
            </p>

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
