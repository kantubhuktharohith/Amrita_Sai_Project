import { Link } from "react-router-dom";
import {
  Video,
  ExternalLink,
  BookOpen,
  GraduationCap,
  Calendar,
  Users,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const CLASSROOM_PORTALS = [
  {
    id: "teachmint-portal",
    title: "Teachmint Virtual Classroom",
    badge: "Live Classes",
    description:
      "Join your Amrita Sai live lectures, view attendance, download board snapshots, and access recorded sessions on Teachmint.",
    highlights: [
      "Live interactive classes & screen sharing",
      "Recorded lecture replays & study material",
      "Class announcements & assignment submissions",
    ],
    url: "https://www.teachmint.com/login",
    cta: "Open Teachmint",
  },
  {
    id: "nptel-swayam-class",
    title: "SWAYAM / NPTEL Video Lectures",
    badge: "IIT / IISc",
    description:
      "Supplement your semester subjects with structured IIT & IISc video lectures and weekly assignments.",
    highlights: [
      "Branch-wise engineering & CS playlists",
      "Downloadable transcripts & lecture notes",
      "Certification exam preparation",
    ],
    to: "/courses?track=nptel",
    cta: "Browse NPTEL Courses",
  },
];

const TechmentClassPage = () => {
  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="container mx-auto px-4 py-6 sm:py-8 max-w-6xl space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary mb-2">
              <Video className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Academics &amp; Live Classroom</span>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              Techment Class
            </h1>
            <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
              Access your Teachmint online classrooms, live lecture sessions, and
              recorded academic courses in one place.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link to="/browse">
              <Button variant="outline" size="sm" className="gap-1.5">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Class Notes
              </Button>
            </Link>
            <Link to="/exam-papers">
              <Button variant="secondary" size="sm" className="gap-1.5">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                Exam Papers
              </Button>
            </Link>
          </div>
        </div>

        {/* Classroom Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CLASSROOM_PORTALS.map((portal) => (
            <div
              key={portal.id}
              className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-xs hover:border-primary/40 transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-primary text-xs font-semibold">
                    <Users className="h-4 w-4" aria-hidden="true" />
                    <span>Amrita Sai Classroom</span>
                  </div>
                  <Badge variant="secondary" className="text-[11px] font-semibold">
                    {portal.badge}
                  </Badge>
                </div>

                <h2 className="font-display text-xl font-bold text-foreground">
                  {portal.title}
                </h2>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                  {portal.description}
                </p>

                <ul className="mt-4 space-y-2">
                  {portal.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2 text-xs text-foreground/90"
                    >
                      <CheckCircle2
                        className="h-3.5 w-3.5 text-emerald-500 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-border/60 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Use your student ID / classroom code</span>
                </span>

                {portal.url ? (
                  <a
                    href={portal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                  >
                    <span>{portal.cta}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <Link
                    to={portal.to}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                  >
                    <span>{portal.cta}</span>
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TechmentClassPage;
