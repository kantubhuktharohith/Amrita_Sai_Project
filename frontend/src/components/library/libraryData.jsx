import {
  Cpu,
  Network,
  Newspaper,
  Library,
  GraduationCap,
  PlayCircle,
} from "lucide-react";
import collegeLogo from "@/assets/college-logo.webp";

export const IeeeIllustration = () => (
  <div
    className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
    aria-hidden="true"
  >
    <Cpu className="h-6 w-6" />
  </div>
);

export const DelnetIllustration = () => (
  <div
    className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
    aria-hidden="true"
  >
    <Network className="h-6 w-6" />
  </div>
);

export const MagzterIllustration = () => (
  <div
    className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
    aria-hidden="true"
  >
    <Newspaper className="h-6 w-6" />
  </div>
);

export const NdlIllustration = () => (
  <div
    className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300"
    aria-hidden="true"
  >
    <Library className="h-6 w-6" />
  </div>
);

export const InflibnetIllustration = () => (
  <div
    className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300"
    aria-hidden="true"
  >
    <GraduationCap className="h-6 w-6" />
  </div>
);

export const NptelIllustration = () => (
  <div
    className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300"
    aria-hidden="true"
  >
    <PlayCircle className="h-6 w-6" />
  </div>
);

export const RealBooksIllustration = () => (
  <img
    src={collegeLogo}
    alt="Amrita Sai Library"
    width={64}
    height={64}
    loading="lazy"
    decoding="async"
    className="h-16 w-16 object-contain"
  />
);

export const LIBRARY_OVERVIEW_ITEMS = [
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
    id: "amrita-sai-library",
    title: "Amrita Sai Library",
    desc: "Search college library books, request from home, and collect your reserved book the next day.",
    href: "/amrita-sai-library",
    Illustration: RealBooksIllustration,
    tileClass:
      "bg-violet-50/90 border-violet-100/90 hover:border-violet-200 dark:bg-violet-950/30 dark:border-violet-800/40 dark:hover:border-violet-700/60",
  },
];

export const COLLEGE_RESOURCES = {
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
