import React, { useState, useEffect, useMemo, useRef } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { api, getGenericErrorMessage } from "@/lib/api";
import ResumePreview from "@/components/ResumePreview";
import { parseResumeFile } from "@/lib/resumeParser";
import {
  RESUME_STORAGE_KEY,
  RESUME_TEMPLATES,
  ACCENT_COLORS,
  SUGGESTED_SKILLS,
  SUMMARY_STARTERS,
  createEmptyResume,
  calculateAtsScore,
} from "@/data/resumeBuilderData";
import {
  Printer,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Eye,
  PenLine,
  User,
  GraduationCap,
  Code2,
  FolderGit2,
  Briefcase,
  Award,
  X,
  Palette,
  Upload,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

const SKILL_CATEGORIES = [
  {
    key: "languages",
    label: "Programming Languages",
    placeholder: "e.g. Java, Python, C++",
  },
  {
    key: "frameworks",
    label: "Frameworks & Databases",
    placeholder: "e.g. React, Node.js, SQL",
  },
  { key: "core", label: "Core CS Subjects", placeholder: "e.g. DSA, DBMS, OS" },
  {
    key: "tools",
    label: "Developer Tools",
    placeholder: "e.g. Git, Docker, Postman",
  },
];

const ResumeBuilderPage = () => {
  const { user, loading: authLoading } = useAuth();
  const fileInputRef = useRef(null);
  const [isImporting, setIsImporting] = useState(false);
  const [mobileView, setMobileView] = useState("edit");
  const [activeSection, setActiveSection] = useState("personal");
  const [skillInputs, setSkillInputs] = useState({
    languages: "",
    frameworks: "",
    core: "",
    tools: "",
  });

  const resumeCacheKey = user?.id
    ? `${RESUME_STORAGE_KEY}_${user.id}`
    : RESUME_STORAGE_KEY;
  const hasHydratedRemoteRef = useRef(false);
  const skipNextRemoteSaveRef = useRef(false);

  const [resume, setResume] = useState(() => {
    try {
      const saved = localStorage.getItem(RESUME_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore storage errors
    }
    return createEmptyResume();
  });

  // Load saved resume draft from Supabase (with per-user localStorage cache fallback)
  useEffect(() => {
    if (!user?.id) {
      hasHydratedRemoteRef.current = false;
      return;
    }

    let cancelled = false;
    hasHydratedRemoteRef.current = false;

    const readLocalDraft = () => {
      try {
        const userRaw = localStorage.getItem(resumeCacheKey);
        if (userRaw) return JSON.parse(userRaw);
        const legacyRaw = localStorage.getItem(RESUME_STORAGE_KEY);
        if (legacyRaw) return JSON.parse(legacyRaw);
      } catch {
        // Ignore storage errors
      }
      return null;
    };

    const hasMeaningfulContent = (draft) => {
      if (!draft || typeof draft !== "object") return false;
      const p = draft.personal || {};
      return Boolean(
        p.fullName ||
          p.email ||
          p.phone ||
          draft.summary ||
          (draft.education || []).length ||
          (draft.projects || []).length ||
          (draft.experience || []).length ||
          (draft.certifications || []).length,
      );
    };

    api.profiles
      .getActivity(user.id)
      .then((res) => {
        if (cancelled) return;
        const remoteDraft = res?.data?.resumeDraft;
        const localDraft = readLocalDraft();

        if (remoteDraft && typeof remoteDraft === "object") {
          skipNextRemoteSaveRef.current = true;
          setResume(remoteDraft);
          try {
            localStorage.setItem(resumeCacheKey, JSON.stringify(remoteDraft));
          } catch {
            // Ignore storage errors
          }
        } else if (hasMeaningfulContent(localDraft)) {
          skipNextRemoteSaveRef.current = true;
          setResume(localDraft);
          api.profiles
            .syncActivity(user.id, { resumeDraft: localDraft })
            .catch(() => {});
        } else {
          setResume((prev) => {
            if (prev.personal?.fullName || prev.personal?.email) return prev;
            return {
              ...prev,
              personal: {
                ...prev.personal,
                fullName: user.user_metadata?.full_name || user.fullName || "",
                email: user.email || "",
              },
            };
          });
        }
        hasHydratedRemoteRef.current = true;
      })
      .catch(() => {
        if (cancelled) return;
        const localDraft = readLocalDraft();
        if (localDraft) {
          setResume(localDraft);
        } else {
          setResume((prev) => {
            if (prev.personal?.fullName || prev.personal?.email) return prev;
            return {
              ...prev,
              personal: {
                ...prev.personal,
                fullName: user.user_metadata?.full_name || user.fullName || "",
                email: user.email || "",
              },
            };
          });
        }
        hasHydratedRemoteRef.current = true;
      });

    return () => {
      cancelled = true;
    };
  }, [user, resumeCacheKey]);

  // Auto-save to localStorage immediately and sync to Supabase (debounced)
  useEffect(() => {
    try {
      localStorage.setItem(resumeCacheKey, JSON.stringify(resume));
    } catch {
      // Ignore storage write errors
    }

    if (!user?.id || !hasHydratedRemoteRef.current) return;
    if (skipNextRemoteSaveRef.current) {
      skipNextRemoteSaveRef.current = false;
      return;
    }

    const timer = setTimeout(() => {
      api.profiles
        .syncActivity(user.id, { resumeDraft: resume })
        .catch(() => {});
    }, 800);

    return () => clearTimeout(timer);
  }, [resume, user?.id, resumeCacheKey]);

  const { score: atsScore, checks: atsChecks } = useMemo(
    () => calculateAtsScore(resume),
    [resume],
  );

  const updatePersonal = (field, value) => {
    setResume((prev) => ({
      ...prev,
      personal: { ...prev.personal, [field]: value },
    }));
  };

  // Generic array-section helpers
  const addItem = (sectionKey, factory) => {
    setResume((prev) => ({
      ...prev,
      [sectionKey]: [...(prev[sectionKey] || []), factory()],
    }));
  };

  const updateItem = (sectionKey, id, field, value) => {
    setResume((prev) => ({
      ...prev,
      [sectionKey]: (prev[sectionKey] || []).map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    }));
  };

  const removeItem = (sectionKey, id) => {
    setResume((prev) => ({
      ...prev,
      [sectionKey]: (prev[sectionKey] || []).filter((item) => item.id !== id),
    }));
  };

  // Bullet helpers for projects & experience
  const updateBullet = (sectionKey, itemId, bulletIdx, value) => {
    setResume((prev) => ({
      ...prev,
      [sectionKey]: (prev[sectionKey] || []).map((item) => {
        if (item.id !== itemId) return item;
        const nextBullets = [...(item.bullets || [])];
        nextBullets[bulletIdx] = value;
        return { ...item, bullets: nextBullets };
      }),
    }));
  };

  const addBullet = (sectionKey, itemId) => {
    setResume((prev) => ({
      ...prev,
      [sectionKey]: (prev[sectionKey] || []).map((item) =>
        item.id === itemId
          ? { ...item, bullets: [...(item.bullets || []), ""] }
          : item,
      ),
    }));
  };

  const removeBullet = (sectionKey, itemId, bulletIdx) => {
    setResume((prev) => ({
      ...prev,
      [sectionKey]: (prev[sectionKey] || []).map((item) => {
        if (item.id !== itemId) return item;
        const nextBullets = (item.bullets || []).filter(
          (_, i) => i !== bulletIdx,
        );
        return { ...item, bullets: nextBullets.length ? nextBullets : [""] };
      }),
    }));
  };

  // Skill helpers
  const addSkill = (category, rawSkill) => {
    const clean = rawSkill.trim();
    if (!clean) return;
    setResume((prev) => {
      const existing = prev.skills?.[category] || [];
      if (existing.some((s) => s.toLowerCase() === clean.toLowerCase())) {
        return prev;
      }
      return {
        ...prev,
        skills: { ...prev.skills, [category]: [...existing, clean] },
      };
    });
    setSkillInputs((prev) => ({ ...prev, [category]: "" }));
  };

  const removeSkill = (category, skillToRemove) => {
    setResume((prev) => ({
      ...prev,
      skills: {
        ...prev.skills,
        [category]: (prev.skills?.[category] || []).filter(
          (s) => s !== skillToRemove,
        ),
      },
    }));
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const importResumeFile = async (file) => {
    if (!file) return;

    setIsImporting(true);
    try {
      const parsed = await parseResumeFile(
        file,
        resume.template,
        resume.accentColor,
      );
      setResume(parsed);
      toast.success(
        `Imported "${file.name}"! Review each tab to fine-tune the parsed details.`,
      );
    } catch (err) {
      toast.error(getGenericErrorMessage(err));
    } finally {
      setIsImporting(false);
    }
  };

  const handleResumeFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    await importResumeFile(file);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen pb-16 print:min-h-0 print:pb-0">
      <div className="container mx-auto max-w-[1440px] px-4 py-6 space-y-5 print:p-0 print:m-0">
        {/* Top Action Bar (hidden when printing) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border bg-card p-4 sm:p-5 shadow-card print:hidden">
          <div className="flex items-start sm:items-center gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl sm:text-2xl font-extrabold text-foreground">
                  Resume Builder
                </h1>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md,.json,application/pdf,application/json,text/plain"
              className="hidden"
              onChange={handleResumeFileChange}
            />
            <button
              type="button"
              disabled={isImporting}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 gap-1.5"
            >
              {isImporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              ) : (
                <Upload className="h-3.5 w-3.5 text-primary" />
              )}
              {isImporting ? "Importing..." : "Upload Resume"}
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-primary/90 h-9 px-3 gap-1.5 bg-primary text-primary-foreground shadow-sm"
            >
              <Printer className="h-3.5 w-3.5" />
              Download PDF / Print
            </button>
          </div>
        </div>

            {/* Mobile Edit / Preview Switcher */}
            <div className="flex lg:hidden rounded-xl border bg-card p-1 print:hidden">
              <button
                type="button"
                onClick={() => setMobileView("edit")}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition ${
                  mobileView === "edit"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground"
                }`}
              >
                <PenLine className="h-4 w-4" />
                Editor
              </button>
              <button
                type="button"
                onClick={() => setMobileView("preview")}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition ${
                  mobileView === "preview"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground"
                }`}
              >
                <Eye className="h-4 w-4" />
                Live Preview
              </button>
            </div>

            {/* Main Split Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start print:block">
              {/* LEFT PANE: Editor Controls */}
              <div
                className={`lg:col-span-5 xl:col-span-5 space-y-4 print:hidden ${
                  mobileView === "edit" ? "block" : "hidden lg:block"
                }`}
              >
                {/* Template & Color Picker Card */}
                <div className="rounded-2xl border bg-card p-4 shadow-card space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <Palette className="h-4 w-4 text-primary" />
                      <span>Template & Accent</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {ACCENT_COLORS.map((color) => (
                        <button
                          key={color.id}
                          type="button"
                          title={color.label}
                          onClick={() =>
                            setResume((prev) => ({
                              ...prev,
                              accentColor: color.hex,
                            }))
                          }
                          className={`h-5 w-5 rounded-full transition-transform ${
                            resume.accentColor === color.hex
                              ? "scale-110 ring-2 ring-offset-2 ring-foreground/40"
                              : "opacity-80 hover:opacity-100"
                          }`}
                          style={{ backgroundColor: color.hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {RESUME_TEMPLATES.map((tpl) => {
                      const selected = resume.template === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() =>
                            setResume((prev) => ({ ...prev, template: tpl.id }))
                          }
                          className={`rounded-xl border p-2.5 text-left transition ${
                            selected
                              ? "border-primary bg-primary/5 ring-1 ring-primary"
                              : "hover:bg-muted/60"
                          }`}
                        >
                          <div className="text-xs font-bold text-foreground">
                            {tpl.name}
                          </div>
                          <div className="text-[10px] text-muted-foreground line-clamp-2 mt-0.5">
                            {tpl.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Section Tabs */}
                <div className="rounded-2xl border bg-card p-4 sm:p-5 shadow-card">
                  <div className="w-full space-y-4">
                    <div className="grid w-full grid-cols-3 sm:grid-cols-6 h-auto gap-1 rounded-md bg-muted/60 p-1 text-muted-foreground">
                      {[
                        { id: "personal", label: "Info", icon: User },
                        { id: "education", label: "Edu", icon: GraduationCap },
                        { id: "skills", label: "Skills", icon: Code2 },
                        { id: "projects", label: "Projects", icon: FolderGit2 },
                        { id: "experience", label: "Exp", icon: Briefcase },
                        { id: "certs", label: "Certs", icon: Award },
                      ].map((tab) => {
                        const Icon = tab.icon;
                        const active = activeSection === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveSection(tab.id)}
                            className={`inline-flex items-center justify-center whitespace-nowrap rounded-sm px-2 font-medium transition-all gap-1 py-1.5 text-xs ${
                              active
                                ? "bg-background text-foreground shadow-sm"
                                : "hover:text-foreground"
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">
                              {tab.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* 1. PERSONAL & SUMMARY */}
                    {activeSection === "personal" && (
                      <div className="space-y-4 mt-0">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <label className="font-medium leading-none text-xs">
                              Full Name *
                            </label>
                            <input
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                              placeholder="e.g. Aarav Sharma"
                              value={resume.personal.fullName}
                              onChange={(e) =>
                                updatePersonal("fullName", e.target.value)
                              }
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="font-medium leading-none text-xs">
                              Target Role / Headline
                            </label>
                            <input
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                              placeholder="e.g. Full Stack Developer | B.Tech CSE"
                              value={resume.personal.headline}
                              onChange={(e) =>
                                updatePersonal("headline", e.target.value)
                              }
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="font-medium leading-none text-xs">
                              Email *
                            </label>
                            <input
                              type="email"
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                              placeholder="you@example.com"
                              value={resume.personal.email}
                              onChange={(e) =>
                                updatePersonal("email", e.target.value)
                              }
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="font-medium leading-none text-xs">
                              Phone *
                            </label>
                            <input
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                              placeholder="+91 98765 43210"
                              value={resume.personal.phone}
                              onChange={(e) =>
                                updatePersonal("phone", e.target.value)
                              }
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="font-medium leading-none text-xs">
                              Location
                            </label>
                            <input
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                              placeholder="Vijayawada, AP"
                              value={resume.personal.location}
                              onChange={(e) =>
                                updatePersonal("location", e.target.value)
                              }
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="font-medium leading-none text-xs">
                              LinkedIn
                            </label>
                            <input
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                              placeholder="linkedin.com/in/username"
                              value={resume.personal.linkedin}
                              onChange={(e) =>
                                updatePersonal("linkedin", e.target.value)
                              }
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="font-medium leading-none text-xs">
                              GitHub
                            </label>
                            <input
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                              placeholder="github.com/username"
                              value={resume.personal.github}
                              onChange={(e) =>
                                updatePersonal("github", e.target.value)
                              }
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="font-medium leading-none text-xs">
                              Portfolio / Website
                            </label>
                            <input
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                              placeholder="yourname.dev"
                              value={resume.personal.portfolio}
                              onChange={(e) =>
                                updatePersonal("portfolio", e.target.value)
                              }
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
                                  onClick={() =>
                                    setResume((prev) => ({
                                      ...prev,
                                      summary: starter.text,
                                    }))
                                  }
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
                            value={resume.summary}
                            onChange={(e) =>
                              setResume((prev) => ({
                                ...prev,
                                summary: e.target.value,
                              }))
                            }
                          />
                        </div>
                      </div>
                    )}

                    {/* 2. EDUCATION */}
                    {activeSection === "education" && (
                      <div className="space-y-3 mt-0">
                        {(resume.education || []).map((edu, index) => (
                          <div
                            key={edu.id}
                            className="rounded-xl border bg-muted/20 p-3.5 space-y-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-foreground">
                                Education #{index + 1}
                              </span>
                              <button
                                type="button"
                                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-7 w-7 text-muted-foreground hover:text-destructive"
                                onClick={() => removeItem("education", edu.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <input
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                placeholder="Institution / College Name"
                                value={edu.institution}
                                onChange={(e) =>
                                  updateItem(
                                    "education",
                                    edu.id,
                                    "institution",
                                    e.target.value,
                                  )
                                }
                              />
                              <input
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                placeholder="Degree & Branch (e.g. B.Tech CSE)"
                                value={edu.degree}
                                onChange={(e) =>
                                  updateItem(
                                    "education",
                                    edu.id,
                                    "degree",
                                    e.target.value,
                                  )
                                }
                              />
                              <input
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                placeholder="Duration (e.g. 2022 – 2026)"
                                value={edu.duration}
                                onChange={(e) =>
                                  updateItem(
                                    "education",
                                    edu.id,
                                    "duration",
                                    e.target.value,
                                  )
                                }
                              />
                              <input
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                placeholder="CGPA / Percentage (e.g. 8.85 CGPA)"
                                value={edu.score}
                                onChange={(e) =>
                                  updateItem(
                                    "education",
                                    edu.id,
                                    "score",
                                    e.target.value,
                                  )
                                }
                              />
                            </div>
                            <input
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                              placeholder="Relevant Coursework (optional, e.g. DSA, DBMS, OS)"
                              value={edu.coursework}
                              onChange={(e) =>
                                updateItem(
                                  "education",
                                  edu.id,
                                  "coursework",
                                  e.target.value,
                                )
                              }
                            />
                          </div>
                        ))}
                        <button
                          type="button"
                          className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 w-full gap-1.5"
                          onClick={() =>
                            addItem("education", () => ({
                              id: `edu-${Date.now()}`,
                              institution: "",
                              degree: "",
                              duration: "",
                              score: "",
                              coursework: "",
                            }))
                          }
                        >
                          <Plus className="h-4 w-4" />
                          Add Education
                        </button>
                      </div>
                    )}

                    {/* 3. SKILLS */}
                    {activeSection === "skills" && (
                      <div className="space-y-4 mt-0">
                        {SKILL_CATEGORIES.map((cat) => {
                          const currentSkills = resume.skills?.[cat.key] || [];
                          const suggestions = (
                            SUGGESTED_SKILLS[cat.key] || []
                          ).filter((s) => !currentSkills.includes(s));
                          return (
                            <div
                              key={cat.key}
                              className="space-y-2 rounded-xl border bg-muted/20 p-3"
                            >
                              <label className="leading-none text-xs font-bold">
                                {cat.label}
                              </label>
                              <div className="flex gap-2">
                                <input
                                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                  placeholder={cat.placeholder}
                                  value={skillInputs[cat.key]}
                                  onChange={(e) =>
                                    setSkillInputs((prev) => ({
                                      ...prev,
                                      [cat.key]: e.target.value,
                                    }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      addSkill(cat.key, skillInputs[cat.key]);
                                    }
                                  }}
                                />
                                <button
                                  type="button"
                                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-secondary text-secondary-foreground hover:bg-secondary/80 h-9 px-3"
                                  onClick={() =>
                                    addSkill(cat.key, skillInputs[cat.key])
                                  }
                                >
                                  Add
                                </button>
                              </div>

                              {currentSkills.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  {currentSkills.map((skill) => (
                                    <span
                                      key={skill}
                                      className="inline-flex items-center rounded-full border border-transparent bg-secondary text-secondary-foreground px-2.5 py-0.5 font-semibold transition-colors gap-1 pr-1.5 text-xs"
                                    >
                                      {skill}
                                      <button
                                        type="button"
                                        onClick={() =>
                                          removeSkill(cat.key, skill)
                                        }
                                        className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                    </span>
                                  ))}
                                </div>
                              )}

                              {suggestions.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1 pt-1">
                                  <span className="text-[10px] text-muted-foreground mr-1">
                                    Quick add:
                                  </span>
                                  {suggestions.slice(0, 5).map((sug) => (
                                    <button
                                      key={sug}
                                      type="button"
                                      onClick={() => addSkill(cat.key, sug)}
                                      className="rounded-md border bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground hover:border-primary hover:text-primary transition"
                                    >
                                      + {sug}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* 4. PROJECTS */}
                    {activeSection === "projects" && (
                      <div className="space-y-3 mt-0">
                        {(resume.projects || []).map((proj, index) => (
                          <div
                            key={proj.id}
                            className="rounded-xl border bg-muted/20 p-3.5 space-y-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-foreground">
                                Project #{index + 1}
                              </span>
                              <button
                                type="button"
                                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-7 w-7 text-muted-foreground hover:text-destructive"
                                onClick={() => removeItem("projects", proj.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                placeholder="Project Title"
                                value={proj.title}
                                onChange={(e) =>
                                  updateItem(
                                    "projects",
                                    proj.id,
                                    "title",
                                    e.target.value,
                                  )
                                }
                              />
                              <input
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                placeholder="Tech Stack (e.g. React, Node.js)"
                                value={proj.techStack}
                                onChange={(e) =>
                                  updateItem(
                                    "projects",
                                    proj.id,
                                    "techStack",
                                    e.target.value,
                                  )
                                }
                              />
                              <input
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                placeholder="Duration (e.g. Jan 2026 – Mar 2026)"
                                value={proj.duration}
                                onChange={(e) =>
                                  updateItem(
                                    "projects",
                                    proj.id,
                                    "duration",
                                    e.target.value,
                                  )
                                }
                              />
                              <input
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                placeholder="GitHub / Live URL"
                                value={proj.link}
                                onChange={(e) =>
                                  updateItem(
                                    "projects",
                                    proj.id,
                                    "link",
                                    e.target.value,
                                  )
                                }
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="font-medium leading-none text-[11px] text-muted-foreground">
                                Impact Bullet Points (start with action verbs)
                              </label>
                              {(proj.bullets || [""]).map((bullet, bIdx) => (
                                <div key={bIdx} className="flex gap-1.5">
                                  <input
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                    placeholder="e.g. Built REST APIs reducing latency by 35%..."
                                    value={bullet}
                                    onChange={(e) =>
                                      updateBullet(
                                        "projects",
                                        proj.id,
                                        bIdx,
                                        e.target.value,
                                      )
                                    }
                                  />
                                  <button
                                    type="button"
                                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                                    onClick={() =>
                                      removeBullet("projects", proj.id, bIdx)
                                    }
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ))}
                              <button
                                type="button"
                                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-7 px-2 text-xs text-primary"
                                onClick={() => addBullet("projects", proj.id)}
                              >
                                <Plus className="h-3 w-3 mr-1" />
                                Add bullet
                              </button>
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 w-full gap-1.5"
                          onClick={() =>
                            addItem("projects", () => ({
                              id: `proj-${Date.now()}`,
                              title: "",
                              techStack: "",
                              duration: "",
                              link: "",
                              bullets: [""],
                            }))
                          }
                        >
                          <Plus className="h-4 w-4" />
                          Add Project
                        </button>
                      </div>
                    )}

                    {/* 5. EXPERIENCE */}
                    {activeSection === "experience" && (
                      <div className="space-y-3 mt-0">
                        {(resume.experience || []).length === 0 && (
                          <p className="text-xs text-muted-foreground text-center py-3">
                            Add internships, part-time roles, or campus
                            leadership positions.
                          </p>
                        )}
                        {(resume.experience || []).map((exp, index) => (
                          <div
                            key={exp.id}
                            className="rounded-xl border bg-muted/20 p-3.5 space-y-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-foreground">
                                Experience #{index + 1}
                              </span>
                              <button
                                type="button"
                                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-7 w-7 text-muted-foreground hover:text-destructive"
                                onClick={() => removeItem("experience", exp.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                placeholder="Role / Title (e.g. SWE Intern)"
                                value={exp.role}
                                onChange={(e) =>
                                  updateItem(
                                    "experience",
                                    exp.id,
                                    "role",
                                    e.target.value,
                                  )
                                }
                              />
                              <input
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                placeholder="Company / Organization"
                                value={exp.company}
                                onChange={(e) =>
                                  updateItem(
                                    "experience",
                                    exp.id,
                                    "company",
                                    e.target.value,
                                  )
                                }
                              />
                              <input
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                placeholder="Duration (e.g. May 2025 – Jul 2025)"
                                value={exp.duration}
                                onChange={(e) =>
                                  updateItem(
                                    "experience",
                                    exp.id,
                                    "duration",
                                    e.target.value,
                                  )
                                }
                              />
                              <input
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                placeholder="Location (e.g. Hyderabad / Remote)"
                                value={exp.location}
                                onChange={(e) =>
                                  updateItem(
                                    "experience",
                                    exp.id,
                                    "location",
                                    e.target.value,
                                  )
                                }
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="font-medium leading-none text-[11px] text-muted-foreground">
                                Key Contributions
                              </label>
                              {(exp.bullets || [""]).map((bullet, bIdx) => (
                                <div key={bIdx} className="flex gap-1.5">
                                  <input
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                    placeholder="e.g. Developed 6 reusable React components..."
                                    value={bullet}
                                    onChange={(e) =>
                                      updateBullet(
                                        "experience",
                                        exp.id,
                                        bIdx,
                                        e.target.value,
                                      )
                                    }
                                  />
                                  <button
                                    type="button"
                                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                                    onClick={() =>
                                      removeBullet("experience", exp.id, bIdx)
                                    }
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ))}
                              <button
                                type="button"
                                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-7 px-2 text-xs text-primary"
                                onClick={() => addBullet("experience", exp.id)}
                              >
                                <Plus className="h-3 w-3 mr-1" />
                                Add bullet
                              </button>
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 w-full gap-1.5"
                          onClick={() =>
                            addItem("experience", () => ({
                              id: `exp-${Date.now()}`,
                              role: "",
                              company: "",
                              duration: "",
                              location: "",
                              bullets: [""],
                            }))
                          }
                        >
                          <Plus className="h-4 w-4" />
                          Add Experience / Internship
                        </button>
                      </div>
                    )}

                    {/* 6. CERTIFICATIONS */}
                    {activeSection === "certs" && (
                      <div className="space-y-3 mt-0">
                        {(resume.certifications || []).length === 0 && (
                          <p className="text-xs text-muted-foreground text-center py-3">
                            Add NPTEL, AWS, Coursera, hackathon wins, or coding
                            achievements.
                          </p>
                        )}
                        {(resume.certifications || []).map((cert, index) => (
                          <div
                            key={cert.id}
                            className="rounded-xl border bg-muted/20 p-3 space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-foreground">
                                Certification #{index + 1}
                              </span>
                              <button
                                type="button"
                                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-7 w-7 text-muted-foreground hover:text-destructive"
                                onClick={() =>
                                  removeItem("certifications", cert.id)
                                }
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <input
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                              placeholder="Certificate / Achievement Title"
                              value={cert.title}
                              onChange={(e) =>
                                updateItem(
                                  "certifications",
                                  cert.id,
                                  "title",
                                  e.target.value,
                                )
                              }
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                placeholder="Issuer (e.g. NPTEL, AWS)"
                                value={cert.issuer}
                                onChange={(e) =>
                                  updateItem(
                                    "certifications",
                                    cert.id,
                                    "issuer",
                                    e.target.value,
                                  )
                                }
                              />
                              <input
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                placeholder="Year (e.g. 2025)"
                                value={cert.year}
                                onChange={(e) =>
                                  updateItem(
                                    "certifications",
                                    cert.id,
                                    "year",
                                    e.target.value,
                                  )
                                }
                              />
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 w-full gap-1.5"
                          onClick={() =>
                            addItem("certifications", () => ({
                              id: `cert-${Date.now()}`,
                              title: "",
                              issuer: "",
                              year: "",
                            }))
                          }
                        >
                          <Plus className="h-4 w-4" />
                          Add Certification / Achievement
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* ATS Readiness Checklist */}
                <div className="rounded-2xl border bg-card p-4 shadow-card space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      ATS Readiness Checklist
                    </span>
                    <span className="text-xs font-bold text-primary">
                      {atsScore}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all duration-300"
                      style={{ width: `${atsScore}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                    {atsChecks.map((check) => (
                      <div
                        key={check.label}
                        className="flex items-center gap-1.5 text-[11px]"
                      >
                        {check.passed ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        ) : (
                          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
                        )}
                        <span
                          className={
                            check.passed
                              ? "text-foreground"
                              : "text-muted-foreground"
                          }
                        >
                          {check.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* RIGHT PANE: Live A4 Resume Preview */}
              <div
                className={`lg:col-span-7 xl:col-span-7 print:block print:w-full ${
                  mobileView === "preview" ? "block" : "hidden lg:block"
                }`}
              >
                <div className="sticky top-18 rounded-2xl border bg-muted/40 p-3 sm:p-6 overflow-x-auto print:static print:border-0 print:bg-transparent print:p-0 print:overflow-visible">
                  <ResumePreview resume={resume} />
                </div>
              </div>
            </div>
      </div>
    </div>
  );
};

export default ResumeBuilderPage;
