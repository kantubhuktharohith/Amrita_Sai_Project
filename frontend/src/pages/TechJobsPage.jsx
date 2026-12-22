import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { getGenericErrorMessage, getStoredToken, RATE_LIMIT_ERROR, GENERIC_USER_ERROR } from "@/lib/api";
import {
  Briefcase,
  Upload,
  ExternalLink,
  Search,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileText,
  Globe,
  Building2,
  ArrowRight,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { extractLinesFromPdf } from "@/lib/resumeParser";

const EXPERIENCE_OPTIONS = [
  { id: "intern", label: "Intern / Student" },
  { id: "fresher", label: "Fresher (0–1 yr)" },
  { id: "junior", label: "Junior (1–3 yrs)" },
];

const LOCATION_OPTIONS = [
  { id: "India / Remote", label: "India / Remote" },
  { id: "India", label: "India" },
  { id: "Remote Global", label: "Remote Global" },
];

function buildPortalLinks(query, experienceLevel, locationPref) {
  const q = encodeURIComponent(query);
  const slug = query
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const isIntern = experienceLevel === "intern";
  const isGlobalOnly = locationPref === "Remote Global";

  const linkedinLoc = isGlobalOnly ? "&f_WT=2" : "&location=India";
  const indeedBase = isGlobalOnly ? "https://www.indeed.com" : "https://in.indeed.com";

  return [
    {
      name: "LinkedIn",
      url: `https://www.linkedin.com/jobs/search/?keywords=${q}${linkedinLoc}`,
      color: "hover:border-sky-500/60 hover:text-sky-600 dark:hover:text-sky-400",
    },
    {
      name: "Indeed",
      url: `${indeedBase}/jobs?q=${q}`,
      color: "hover:border-blue-500/60 hover:text-blue-600 dark:hover:text-blue-400",
    },
    {
      name: "Naukri",
      url: `https://www.naukri.com/${slug}-jobs`,
      color: "hover:border-indigo-500/60 hover:text-indigo-600 dark:hover:text-indigo-400",
    },
    {
      name: "Internshala",
      url: isIntern
        ? `https://internshala.com/internships/${slug}-internship/`
        : `https://internshala.com/jobs/${slug}-jobs/`,
      color: "hover:border-cyan-500/60 hover:text-cyan-600 dark:hover:text-cyan-400",
    },
    {
      name: "Wellfound",
      url: `https://wellfound.com/jobs?q=${q}`,
      color: "hover:border-emerald-500/60 hover:text-emerald-600 dark:hover:text-emerald-400",
    },
  ];
}

function getScoreStyle(score) {
  if (score >= 82) {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
  }
  if (score >= 65) {
    return "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400";
  }
  return "border-border bg-muted text-muted-foreground";
}

const TechJobsPage = () => {
  const fileInputRef = useRef(null);
  const [resumeText, setResumeText] = useState("");
  const [fileName, setFileName] = useState("");
  const [imagePayload, setImagePayload] = useState(null);
  const [experienceLevel, setExperienceLevel] = useState("fresher");
  const [locationPreference, setLocationPreference] = useState("India / Remote");

  const [isMatching, setIsMatching] = useState(false);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [matchResult, setMatchResult] = useState(null);
  const [selectedRoleQuery, setSelectedRoleQuery] = useState("");

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsParsingFile(true);
    setImagePayload(null);

    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith(".pdf")) {
        const lines = await extractLinesFromPdf(file);
        const text = lines.join("\n").trim();
        if (!text) {
          toast.error("Could not extract text from this PDF. Try pasting your resume text.");
          return;
        }
        setResumeText(text);
        setFileName(file.name);
        toast.success(`Loaded "${file.name}"`);
      } else if (lower.endsWith(".txt") || lower.endsWith(".md")) {
        const text = (await file.text()).trim();
        setResumeText(text);
        setFileName(file.name);
        toast.success(`Loaded "${file.name}"`);
      } else if (file.type.startsWith("image/")) {
        const base64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = String(reader.result || "");
            resolve(result.split(",")[1] || "");
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        setImagePayload({ base64, mimeType: file.type });
        setFileName(file.name);
        toast.success(`Attached resume image "${file.name}"`);
      } else {
        toast.error("Please upload a PDF, TXT, or image file.");
      }
    } catch (err) {
      console.error("Resume file parse error:", err);
      toast.error("Failed to read file. Please paste your resume text instead.");
    } finally {
      setIsParsingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleMatchJobs = async () => {
    if (!resumeText.trim() && !imagePayload) {
      toast.error("Please upload your resume or paste your resume text first.");
      return;
    }

    setIsMatching(true);
    try {
      const token = getStoredToken();
      if (!token) {
        toast.error("Please sign in to match jobs to your resume.");
        return;
      }
      const res = await fetch("/api/career/job-matches", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          resumeText: resumeText.trim(),
          imageBase64: imagePayload?.base64 || "",
          mimeType: imagePayload?.mimeType || "",
          experienceLevel,
          locationPreference,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(res.status === 429 ? RATE_LIMIT_ERROR : GENERIC_USER_ERROR);
      }

      setMatchResult(json.data);
      const topRole = json.data?.recommendedRoles?.[0]?.searchQuery || "";
      setSelectedRoleQuery(topRole);
      toast.success("Matched tech roles to your resume!");
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setIsMatching(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-16">
      {/* Header */}
      <div className="border-b border-border bg-card/50">
        <div className="container mx-auto max-w-7xl px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground flex items-center gap-2.5">
              <Briefcase className="h-6 w-6 text-primary shrink-0" />
              Tech Jobs & Resume Matcher
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Upload or paste your resume to discover matching tech roles, skill gaps, and live job openings.
            </p>
          </div>
          <Link
            to="/ai-tools?tab=resume-builder"
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 self-start sm:self-auto"
          >
            <FileText className="h-4 w-4 text-primary" />
            Build / Edit Resume
          </Link>
        </div>
      </div>

      <div className="container mx-auto max-w-7xl px-4 py-6 space-y-8">
        {/* Step 1: Resume Upload & Preferences */}
        <div className="rounded-2xl border bg-card p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              <span>Your Resume & Preferences</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              {(resumeText || fileName || imagePayload) && (
                <button
                  type="button"
                  onClick={() => {
                    setResumeText("");
                    setFileName("");
                    setImagePayload(null);
                    setMatchResult(null);
                  }}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-9 text-muted-foreground hover:text-destructive px-2"
                  title="Clear resume"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div
            onClick={() => !isParsingFile && fileInputRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-muted-foreground/30 hover:border-primary/60 bg-background/60 p-6 text-center transition-colors"
          >
            {isParsingFile ? (
              <Loader2 className="h-7 w-7 animate-spin text-primary" />
            ) : (
              <Upload className="h-7 w-7 text-primary" />
            )}
            <span className="text-sm font-medium text-foreground">
              {fileName ? `Uploaded: ${fileName}` : "Click to upload your resume (PDF, TXT, MD, or Image)"}
            </span>
            <span className="text-xs text-muted-foreground">
              {fileName ? "Click to replace file" : "Your skills will be extracted automatically"}
            </span>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={handleMatchJobs}
              disabled={isMatching || (!resumeText.trim() && !imagePayload)}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 shrink-0"
            >
              {isMatching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              {isMatching ? "Analyzing Resume..." : "Find Matching Tech Jobs"}
            </button>
          </div>
        </div>

        {/* Step 2: Matched Tech Roles & Direct Portal Links */}
        {matchResult && (
          <div className="space-y-5 animate-fade-in">
            {matchResult.detectedSkills?.length > 0 && (
              <div className="rounded-xl border bg-card/70 p-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-foreground mr-1">
                  Detected Skills:
                </span>
                {matchResult.detectedSkills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold transition-colors border-transparent bg-secondary text-secondary-foreground text-xs"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-foreground">
                Recommended Tech Roles for Your Resume
              </h2>
              <span className="text-xs text-muted-foreground">
                Click any portal to apply directly
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {matchResult.recommendedRoles.map((role) => {
                const portals = buildPortalLinks(
                  role.searchQuery || role.title,
                  experienceLevel,
                  locationPreference
                );
                const isSelected = selectedRoleQuery === (role.searchQuery || role.title);

                return (
                  <div
                    key={role.title}
                    className={`rounded-2xl border bg-card p-5 flex flex-col justify-between space-y-4 transition-all ${
                      isSelected ? "border-primary/70 ring-1 ring-primary/30" : "border-border/80"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-base font-semibold text-foreground leading-snug">
                            {role.title}
                          </h3>
                          {role.salaryRange && (
                            <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mt-0.5">
                              {role.salaryRange}
                            </div>
                          )}
                        </div>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 transition-colors text-xs font-bold shrink-0 ${getScoreStyle(role.matchScore)}`}
                        >
                          {role.matchScore}% Match
                        </span>
                      </div>

                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {role.reason}
                      </p>

                      {role.matchedSkills?.length > 0 && (
                        <div className="space-y-1">
                          <div className="text-[11px] font-semibold text-foreground flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                            Matched Skills
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {role.matchedSkills.map((sk) => (
                              <span
                                key={sk}
                                className="rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 text-[11px] font-medium"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {role.missingSkills?.length > 0 && (
                        <div className="space-y-1">
                          <div className="text-[11px] font-semibold text-foreground flex items-center gap-1">
                            <AlertCircle className="h-3 w-3 text-amber-500" />
                            Boost With
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {role.missingSkills.map((sk) => (
                              <span
                                key={sk}
                                className="rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 px-2 py-0.5 text-[11px] font-medium"
                              >
                                + {sk}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-border/60 space-y-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {portals.map((portal) => (
                          <a
                            key={portal.name}
                            href={portal.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground transition ${portal.color}`}
                          >
                            {portal.name}
                            <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default TechJobsPage;
