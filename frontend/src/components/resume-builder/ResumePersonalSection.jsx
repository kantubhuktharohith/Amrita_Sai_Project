import { SUMMARY_STARTERS } from "@/data/resumeBuilderData";

export const ResumePersonalSection = ({
  personal,
  summary,
  onUpdatePersonal,
  onUpdateSummary,
}) => (
  <div className="space-y-4 mt-0">
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="space-y-1.5">
        <label className="font-medium leading-none text-xs">
          Full Name *
        </label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          placeholder="e.g. Aarav Sharma"
          value={personal.fullName}
          onChange={(e) => onUpdatePersonal("fullName", e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <label className="font-medium leading-none text-xs">
          Target Role / Headline
        </label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          placeholder="e.g. Full Stack Developer | B.Tech CSE"
          value={personal.headline}
          onChange={(e) => onUpdatePersonal("headline", e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <label className="font-medium leading-none text-xs">Email *</label>
        <input
          type="email"
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          placeholder="you@example.com"
          value={personal.email}
          onChange={(e) => onUpdatePersonal("email", e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <label className="font-medium leading-none text-xs">Phone *</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          placeholder="+91 98765 43210"
          value={personal.phone}
          onChange={(e) => onUpdatePersonal("phone", e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <label className="font-medium leading-none text-xs">Location</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          placeholder="Vijayawada, AP"
          value={personal.location}
          onChange={(e) => onUpdatePersonal("location", e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <label className="font-medium leading-none text-xs">LinkedIn</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          placeholder="linkedin.com/in/username"
          value={personal.linkedin}
          onChange={(e) => onUpdatePersonal("linkedin", e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <label className="font-medium leading-none text-xs">GitHub</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          placeholder="github.com/username"
          value={personal.github}
          onChange={(e) => onUpdatePersonal("github", e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <label className="font-medium leading-none text-xs">
          Portfolio / Website
        </label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          placeholder="yourname.dev"
          value={personal.portfolio}
          onChange={(e) => onUpdatePersonal("portfolio", e.target.value)}
        />
      </div>
    </div>

    <div className="space-y-2 pt-2 border-t">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="leading-none text-xs font-semibold">
          Professional Summary
        </label>
        <div className="flex flex-wrap gap-1">
          {SUMMARY_STARTERS.map((starter) => (
            <button
              key={starter.label}
              type="button"
              onClick={() => onUpdateSummary(starter.text)}
              className="rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary hover:bg-primary/20 transition"
            >
              + {starter.label}
            </button>
          ))}
        </div>
      </div>
      <textarea
        rows={4}
        className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        placeholder="Write 2–3 concise sentences highlighting your degree, core skills, and key projects..."
        value={summary}
        onChange={(e) => onUpdateSummary(e.target.value)}
      />
    </div>
  </div>
);
