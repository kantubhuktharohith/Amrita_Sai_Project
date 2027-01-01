import { FileText, BookOpen, Compass, Library, Award } from "lucide-react";

export const ADMIN_TABS = new Set([
  "notes",
  "drive-links",
  "papers",
  "question-bank",
  "courses",
  "roadmaps",
  "college-books",
  "student-perks",
  "visual-represent",
  "mock-viva",
  "live-updates",
  "student-search",
]);

export const getAdminStatsCards = ({
  allNotesCount,
  examPapersCount,
  coursesCount,
  roadmapsCount,
  collegeBooksTotal,
  perksCount,
}) => [
  { key: "notes", label: "Academics", count: allNotesCount, icon: FileText },
  {
    key: "papers",
    label: "Resources",
    count: examPapersCount,
    icon: FileText,
    iconClassName: "text-amber-500",
  },
  {
    key: "courses",
    label: "Free Courses",
    count: coursesCount,
    icon: BookOpen,
    iconClassName: "text-primary",
  },
  {
    key: "roadmaps",
    label: "Open Source & Software Repository",
    count: roadmapsCount,
    icon: Compass,
    iconClassName: "text-emerald-500",
  },
  {
    key: "college-books",
    label: "College Library",
    count: collegeBooksTotal,
    icon: Library,
    iconClassName: "text-indigo-500",
  },
  {
    key: "student-perks",
    label: "Student Perks",
    count: perksCount,
    icon: Award,
    iconClassName: "text-violet-500",
  },
];

export const getAdminTabItems = ({
  allNotesCount,
  examPapersCount,
  questionBanksCount,
  coursesCount,
  roadmapsCount,
  collegeBooksTotal,
  perksCount,
  visualRepresentCount,
  vivaQuestionsCount,
  trackedStudentsCount,
}) => [
  { value: "notes", label: `Academics (${allNotesCount})` },
  { value: "drive-links", label: "Drive Links" },
  { value: "papers", label: `Resources (${examPapersCount})` },
  { value: "question-bank", label: `Question Bank (${questionBanksCount})` },
  { value: "courses", label: `Free Courses (${coursesCount})` },
  {
    value: "roadmaps",
    label: `Open Source & Software Repository (${roadmapsCount})`,
  },
  { value: "college-books", label: `College Library (${collegeBooksTotal})` },
  { value: "student-perks", label: `Student Perks (${perksCount})` },
  {
    value: "visual-represent",
    label: `Visual Represent (${visualRepresentCount})`,
  },
  { value: "mock-viva", label: `Mock Viva (${vivaQuestionsCount})` },
  { value: "live-updates", label: "Live Updates" },
  { value: "student-search", label: `Student Search (${trackedStudentsCount})` },
];
