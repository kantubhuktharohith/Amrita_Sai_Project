import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { api } from "@/lib/api";
import {
  formatStudyHours,
  formatStudyMinutesLabel,
} from "@/lib/courseProgress";
import {
  Award,
  BookOpen,
  Bot,
  Building,
  CheckCircle2,
  Circle,
  Clock,
  Download,
  ExternalLink,
  Github,
  Globe,
  GraduationCap,
  Linkedin,
  Mail,
  Phone,
  Sparkles,
  TrendingUp,
  Twitter,
  User,
} from "lucide-react";

const formatUrl = (url) => {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `https://${url}`;
};

const getTierStyle = (tier) => {
  switch (tier) {
    case "Excellent":
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30";
    case "Good":
      return "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30";
    case "Average":
      return "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
};

export const StudentProfileTrackingCard = ({ student }) => {
  const { data: statsData } = useQuery({
    queryKey: ["app-stats"],
    queryFn: () => api.getStats(),
    staleTime: 60 * 1000,
  });
  const totalRepoNotes = statsData?.data?.totalNotes || 0;

  const learningPerformance = useMemo(() => {
    const tracking = student?.tracking || {};
    const totalStudySeconds = Number(tracking.totalStudySeconds) || 0;
    const interviewSessionsCount = Number(tracking.interviewSessionsCount) || 0;
    const avgInterviewScore = Number(tracking.avgInterviewScore) || 0;
    const latestReadiness = tracking.latestReadiness || "Ready to start";
    const notesDownloaded = Number(tracking.notesDownloadedCount) || 0;
    const uniqueNotes = Number(tracking.uniqueNotesDownloadedCount) || 0;

    return [
      {
        title: "PROFILE COMPLETION",
        value: `${tracking.profileCompletion ?? 0}%`,
        subtext: `${tracking.completedFieldsCount ?? 0} of ${tracking.totalFieldsCount ?? 10} inputs filled`,
        icon: User,
        color: "text-emerald-600 dark:text-emerald-400",
        bg: "bg-emerald-500/10",
      },
      {
        title: "NOTES REPOSITORY",
        value: `${notesDownloaded} Downloaded`,
        subtext: `${totalRepoNotes} available • ${uniqueNotes} unique`,
        icon: GraduationCap,
        color: "text-blue-600 dark:text-blue-400",
        bg: "bg-blue-500/10",
      },
      {
        title: "INTERVIEW ANALYSIS",
        value: interviewSessionsCount > 0 ? `${avgInterviewScore}/100` : "0 Sessions",
        subtext:
          interviewSessionsCount > 0
            ? `${interviewSessionsCount} completed • ${latestReadiness}`
            : "Practice AI mock interviews",
        icon: Bot,
        color: "text-amber-600 dark:text-amber-400",
        bg: "bg-amber-500/10",
      },
      {
        title: "COURSE STUDY TIME",
        value: formatStudyHours(totalStudySeconds),
        subtext:
          totalStudySeconds > 0
            ? formatStudyMinutesLabel(totalStudySeconds)
            : "Time spent watching courses",
        icon: Clock,
        color: "text-purple-600 dark:text-purple-400",
        bg: "bg-purple-500/10",
      },
    ];
  }, [student, totalRepoNotes]);

  if (!student) return null;

  const tracking = student.tracking || {};
  const initials =
    (student.full_name || "ST")
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "ST";

  const socialLinks = [
    { label: "GitHub", url: student.github_url, icon: Github },
    { label: "LinkedIn", url: student.linkedin_url, icon: Linkedin },
    { label: "Twitter / X", url: student.twitter_url, icon: Twitter },
    { label: "Portfolio / Website", url: student.website_url, icon: Globe },
  ];

  return (
    <div className="space-y-4">
      {/* 1. COMPLETE STUDENT PROFILE CARD */}
      <div className="rounded-lg border bg-card text-card-foreground border-primary/20 shadow-sm overflow-hidden">
        <div className="flex flex-col space-y-1.5 p-6 bg-muted/30 border-b pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative flex shrink-0 overflow-hidden rounded-full h-16 w-16 border-2 border-primary/20 shadow-xs">
                {student.avatar_url ? (
                  <img
                    src={student.avatar_url}
                    alt={student.full_name || "Student Member"}
                    className="aspect-square h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">
                    {initials}
                  </span>
                )}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="tracking-tight text-xl font-semibold">
                    {student.full_name || "Student Member"}
                  </h3>
                  {student.roll_number && (
                    <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold transition-colors text-foreground font-mono text-xs text-primary border-primary/30">
                      {student.roll_number}
                    </span>
                  )}
                  <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold transition-colors border-transparent bg-secondary text-secondary-foreground text-[11px]">
                    {student.source === "directory"
                      ? "Directory Record"
                      : student.source === "profile+directory"
                        ? "Verified Profile + Directory"
                        : "Registered Profile"}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Building className="h-3.5 w-3.5" />
                    {student.department || "Department not set"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GraduationCap className="h-3.5 w-3.5" />
                    {student.year ? `Year ${student.year}` : "Year not set"}
                  </span>
                  {student.email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5" />
                      {student.email}
                    </span>
                  )}
                  {student.phone_number && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5" />
                      {student.phone_number}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {student.user_id && (
              <Link
                to={`/profile/${student.user_id}`}
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 self-start sm:self-auto"
              >
                <User className="h-3.5 w-3.5" />
                Open Public Profile
                <ExternalLink className="h-3 w-3 opacity-60" />
              </Link>
            )}
          </div>
        </div>

        <div className="p-6 pt-5 space-y-5">
          {/* Bio */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
              Bio / About Student
            </h4>
            <p className="text-sm text-foreground/90 whitespace-pre-line rounded-md bg-muted/30 p-3 border">
              {student.bio || "No bio provided in student profile yet."}
            </p>
          </div>

          {/* Skills & Enrolled Courses */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Skills & Tech Stack ({student.skills?.length || 0})
              </h4>
              {Array.isArray(student.skills) && student.skills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {student.skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center rounded-full border px-2.5 py-0.5 transition-colors border-transparent bg-secondary text-secondary-foreground text-xs font-normal"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic">No skills added yet.</p>
              )}
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-primary" />
                Enrolled Courses ({student.enrolled_courses?.length || 0})
              </h4>
              {Array.isArray(student.enrolled_courses) && student.enrolled_courses.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {student.enrolled_courses.map((course) => (
                    <span
                      key={course}
                      className="inline-flex items-center rounded-full border px-2.5 py-0.5 transition-colors text-foreground text-xs font-normal"
                    >
                      {course}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic">No enrolled courses recorded.</p>
              )}
            </div>
          </div>

          {/* Social & Portfolio Links */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              Social & Portfolio Links
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {socialLinks.map(({ label, url, icon: Icon }) =>
                url ? (
                  <a
                    key={label}
                    href={formatUrl(url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 rounded-lg border bg-card px-3 py-2 text-xs font-medium hover:border-primary/40 hover:text-primary transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      {label}
                    </span>
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                  </a>
                ) : (
                  <div
                    key={label}
                    className="flex items-center gap-2 rounded-lg border border-dashed bg-muted/20 px-3 py-2 text-xs text-muted-foreground"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 opacity-50" />
                    <span>{label}: Not set</span>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. STUDENT PERFORMANCE & TRACKING (BELOW PROFILE) */}
      <div className="rounded-lg border bg-card text-card-foreground border-border shadow-sm">
        <div className="flex flex-col space-y-1.5 p-6 pb-3 border-b bg-muted/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              <div>
                <h3 className="tracking-tight text-base font-semibold">
                  Student Performance & Complete Tracking
                </h3>
                <p className="text-xs text-muted-foreground">
                  Tracked automatically from complete student profile inputs, academic uploads, and engagement.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span
                className={`inline-flex items-center rounded-full border transition-colors text-xs font-semibold px-2.5 py-1 ${getTierStyle(tracking.performanceTier)}`}
              >
                <Award className="h-3.5 w-3.5 mr-1" />
                {tracking.performanceTier || "Needs Attention"}
              </span>
              <span className="text-lg font-bold text-primary tabular-nums">
                {tracking.performanceScore ?? 0}/100
              </span>
            </div>
          </div>
          <div className="mt-3 space-y-1">
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>Overall Performance Score</span>
              <span>{tracking.performanceScore ?? 0}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, tracking.performanceScore ?? 0))}%` }}
              />
            </div>
          </div>
        </div>

        <div className="p-6 pt-5 space-y-5">
          {/* Student Learning Performance Cards (matching Student Analysis) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {learningPerformance.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="rounded-2xl border border-border/70 bg-card p-4 shadow-xs flex items-start justify-between"
                >
                  <div className="space-y-1 min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      {card.title}
                    </span>
                    <p className="text-xl font-bold text-foreground font-display truncate">
                      {card.value}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {card.subtext}
                    </p>
                  </div>
                  <div
                    className={`h-9 w-9 rounded-xl ${card.bg} flex items-center justify-center shrink-0`}
                  >
                    <Icon className={`h-4 w-4 ${card.color}`} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Profile Inputs Tracking Checklist */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
              Profile Inputs Tracking ({tracking.completedFieldsCount ?? 0}/{tracking.totalFieldsCount ?? 10})
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {(tracking.fieldBreakdown || []).map((field) => (
                <div
                  key={field.key}
                  className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs ${
                    field.completed
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400"
                      : "bg-muted/30 border-border text-muted-foreground"
                  }`}
                >
                  {field.completed ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 shrink-0 opacity-50" />
                  )}
                  <span className="truncate">{field.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Uploads / Activity */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
              Recent Academic Contributions
            </h4>
            {Array.isArray(tracking.recentActivity) && tracking.recentActivity.length > 0 ? (
              <div className="rounded-lg border overflow-hidden">
                <div className="divide-y">
                  {tracking.recentActivity.map((item) => (
                    <div
                      key={`${item.type}-${item.id}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2.5 text-xs bg-card"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold transition-colors text-foreground text-[10px] shrink-0">
                          {item.type}
                        </span>
                        <span className="font-medium truncate">{item.title}</span>
                        <span className="text-muted-foreground shrink-0">· {item.subject}</span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 text-muted-foreground">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold transition-colors text-[10px] capitalize ${
                            item.status === "approved"
                              ? "border-transparent bg-primary text-primary-foreground"
                              : "border-transparent bg-secondary text-secondary-foreground"
                          }`}
                        >
                          {item.status}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Download className="h-3 w-3" />
                          {item.downloads}
                        </span>
                        {item.created_at && (
                          <span>{format(new Date(item.created_at), "dd MMM yyyy")}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground italic rounded-md border border-dashed p-3 text-center">
                No notes or exam papers uploaded by this student yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
