import { ExternalLink, Globe, Download, FileSpreadsheet, Calendar } from "lucide-react";

// Keep the SWAYAM application/portal link in code here
const SWAYAM_PORTAL_URL = "https://swayam.gov.in/";
// Keep the tentative courses sheet links in code here
const TENTATIVE_COURSES_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vSQQ-yYMGMKpbF0JQRaOmwoHCkXbLMQoj3oiGN9ng0qM_Dto5Hu4QwQl9eMlGaa3mu-Kj9uAALKjFc-/pubhtmlredirect";
const TENTATIVE_COURSES_EMBED_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vSQQ-yYMGMKpbF0JQRaOmwoHCkXbLMQoj3oiGN9ng0qM_Dto5Hu4QwQl9eMlGaa3mu-Kj9uAALKjFc-/pubhtml?widget=true&headers=false";
const TENTATIVE_COURSES_DOWNLOAD_URL =
  "https://docs.google.com/spreadsheets/u/0/d/e/2PACX-1vSQQ-yYMGMKpbF0JQRaOmwoHCkXbLMQoj3oiGN9ng0qM_Dto5Hu4QwQl9eMlGaa3mu-Kj9uAALKjFc-/pub?output=xlsx";

const INSTRUCTIONS = [
  "Click the button below to open the SWAYAM Portal.",
  "Sign in or register using your college email ID.",
  "Browse available courses, enroll, and apply for SWAYAM here.",
];

const TIMELINE_HEADERS = [
  "TIMELINE",
  "4 Weeks (SET 1)",
  "8 Weeks (SET 1)",
  "12 Weeks",
  "4 Weeks (SET 2)",
  "8 Weeks (SET 2)",
];

const TIMELINE_ROWS = [
  {
    label: "Start of Course",
    cells: [
      { value: "January 18, 2027" },
      { value: "January 18, 2027" },
      { value: "January 18, 2027" },
      { value: "February 15, 2027" },
      { value: "February 15, 2027" },
    ],
  },
  {
    label: "End of Course",
    cells: [
      { value: "February 12, 2027" },
      { value: "March 12, 2027" },
      { value: "April 9, 2027" },
      { value: "March 12, 2027" },
      { value: "April 9, 2027" },
    ],
  },
  {
    label: "Exam Dates",
    cells: [
      {
        value:
          "Sat, Mar 20, 2027 & Sun, Mar 21, 2027\n2 sessions: 9 AM–12 Noon; 2 PM–5 PM",
        colSpan: 2,
      },
      {
        value:
          "Fri–Sun, Apr 16–18 & Apr 23–25, 2027\n2 sessions: 9 AM–12 Noon; 2 PM–5 PM",
        colSpan: 3,
      },
    ],
  },
  {
    label: "Open Enrollment",
    cells: [{ value: "15-12-2026", colSpan: 5 }],
  },
  {
    label: "Close Enrollment",
    cells: [
      { value: "Jan 25, 2027 - 5 PM", colSpan: 3 },
      { value: "Feb 15, 2027 - 5 PM", colSpan: 2 },
    ],
  },
  {
    label: "Open Exam Registration",
    cells: [{ value: "04-01-2027", colSpan: 5 }],
  },
  {
    label: "Close Exam Registration",
    cells: [
      { value: "Feb 8, 2027 - 5:00 PM / Feb 12, 2027 - 5:00 PM", colSpan: 3 },
      { value: "Mar 8, 2027 - 5:00 PM / Mar 12, 2027 - 5:00 PM", colSpan: 2 },
    ],
  },
];

const SwayamPortalPage = () => {
  return (
    <div className="container mx-auto px-4 py-6 sm:py-8 max-w-7xl space-y-6">
      <div className="mb-2">
        <h1 className="font-display text-3xl font-semibold mb-1">
          SWAYAM Portal
        </h1>
        <p className="text-sm text-muted-foreground">
          Apply for SWAYAM courses, review key dates, and read the full course
          list sheet below.
        </p>
      </div>

      {/* Instructions & Actions Card */}
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Globe className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-foreground">
              Apply SWAYAM Here
            </h2>
            <p className="text-sm text-muted-foreground">
              Follow the instructions below to register and apply for courses on
              the SWAYAM Portal.
            </p>
          </div>
        </div>

        <ol className="space-y-3 text-sm text-foreground/90">
          {INSTRUCTIONS.map((step, index) => (
            <li
              key={step}
              className="flex items-start gap-3 rounded-xl border border-border/60 bg-muted/30 px-4 py-3"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                {index + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>

        <div className="pt-1 flex flex-wrap items-center gap-3">
          <a
            href={SWAYAM_PORTAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>Apply SWAYAM Here</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>

          <a
            href={TENTATIVE_COURSES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-input bg-background px-5 py-2.5 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>Learn Tentative Courses</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Key Timeline Summary Table */}
      <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-border px-5 py-4">
          <Calendar className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-foreground">
            Tentative Course Timeline (Jan – Apr 2027)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-muted/60 text-foreground">
                {TIMELINE_HEADERS.map((header) => (
                  <th
                    key={header}
                    className="border-b border-r border-border/70 px-3 py-2.5 text-left font-semibold last:border-r-0"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TIMELINE_ROWS.map((row) => (
                <tr key={row.label} className="hover:bg-muted/30">
                  <td className="border-b border-r border-border/60 bg-muted/20 px-3 py-2.5 font-semibold text-foreground whitespace-nowrap">
                    {row.label}
                  </td>
                  {row.cells.map((cell, idx) => (
                    <td
                      key={`${row.label}-${idx}`}
                      colSpan={cell.colSpan || 1}
                      className="border-b border-r border-border/60 px-3 py-2.5 text-foreground/90 whitespace-pre-line last:border-r-0"
                    >
                      {cell.value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Embedded Course List Sheet Viewer */}
      <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileSpreadsheet
              className="h-5 w-5 text-primary shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold text-foreground truncate">
                Tentative Course List Sheet
              </h2>
              <p className="text-xs text-muted-foreground">
                Scroll inside the sheet to read all courses, or open/download it
                separately.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={TENTATIVE_COURSES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>Open Sheet</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <a
              href={TENTATIVE_COURSES_DOWNLOAD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download Excel</span>
            </a>
          </div>
        </div>

        <div className="w-full h-[650px] bg-muted/20">
          <iframe
            src={TENTATIVE_COURSES_EMBED_URL}
            title="SWAYAM Tentative Course List Sheet"
            className="h-full w-full border-0"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
};

export default SwayamPortalPage;
