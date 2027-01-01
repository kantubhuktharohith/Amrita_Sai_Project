import {
  Clock,
  CheckCircle2,
  BookCheck,
  AlertTriangle,
  BookOpen,
} from "lucide-react";

export const AUTH_KEY = "campusorbit_library_admin_auth";

export const EMPTY_BOOK = {
  accession_number: "",
  title: "",
  author: "",
  department: "",
  total_copies: "1",
};

export const STATUS_FILTERS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "ready", label: "Ready for Pickup" },
  { id: "collected", label: "Issued" },
  { id: "overdue", label: "Overdue" },
  { id: "returned", label: "Returned" },
  { id: "rejected", label: "Rejected" },
  { id: "cancelled", label: "Cancelled" },
];

export const STATUS_LABELS = { ready: "Ready for Pickup", collected: "Issued" };

export const STATUS_BADGE = {
  pending:
    "bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-300",
  ready:
    "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-300",
  collected:
    "bg-blue-500/10 text-blue-700 border-blue-500/30 dark:text-blue-300",
  returned: "bg-muted text-muted-foreground border-border",
  rejected: "bg-destructive/10 text-destructive border-destructive/30",
  cancelled: "bg-muted text-muted-foreground border-border",
};

export const STAT_CARDS = [
  {
    key: "totalBooks",
    label: "Total Books",
    icon: BookOpen,
    color: "text-primary",
    hover: "hover:border-primary/50",
    tab: "books",
  },
  {
    key: "pending",
    label: "Pending",
    icon: Clock,
    color: "text-amber-500",
    hover: "hover:border-amber-500/50",
    tab: "requests",
    filter: "pending",
  },
  {
    key: "ready",
    label: "Ready",
    icon: CheckCircle2,
    color: "text-emerald-500",
    hover: "hover:border-emerald-500/50",
    tab: "requests",
    filter: "ready",
  },
  {
    key: "collected",
    label: "Issued",
    icon: BookCheck,
    color: "text-blue-500",
    hover: "hover:border-blue-500/50",
    tab: "requests",
    filter: "collected",
  },
  {
    key: "overdue",
    label: "Overdue",
    icon: AlertTriangle,
    color: "text-destructive",
    hover: "hover:border-destructive/50",
    tab: "requests",
    filter: "overdue",
  },
];

export const BOOK_FIELDS = [
  {
    key: "accession_number",
    label: "Accession No. *",
    placeholder: "e.g. A1024",
    required: true,
  },
  {
    key: "title",
    label: "Book Title *",
    placeholder: "e.g. Introduction to Algorithms",
    required: true,
  },
  { key: "author", label: "Author", placeholder: "e.g. Thomas H. Cormen" },
];

export const formatDate = (d) => {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return d;
  }
};
