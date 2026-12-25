import { useState, useEffect, useMemo, useRef } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { api, getGenericErrorMessage } from "@/lib/api";
import ResumePreview from "@/components/ResumePreview";
import { parseResumeFile } from "@/lib/resumeParser";
import {
  RESUME_STORAGE_KEY,
  RESUME_TEMPLATES,
  ACCENT_COLORS,
  createEmptyResume,
  calculateAtsScore,
} from "@/data/resumeBuilderData";
import {
  Printer,
  Eye,
  PenLine,
  User,
  GraduationCap,
  Code2,
  FolderGit2,
  Briefcase,
  Award,
  Palette,
  Upload,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { ResumePersonalSection } from "@/components/resume-builder/ResumePersonalSection";
import { ResumeEducationSection } from "@/components/resume-builder/ResumeEducationSection";
import { ResumeSkillsSection } from "@/components/resume-builder/ResumeSkillsSection";
import { ResumeProjectsSection } from "@/components/resume-builder/ResumeProjectsSection";
import { ResumeExperienceSection } from "@/components/resume-builder/ResumeExperienceSection";
import { ResumeCertsSection } from "@/components/resume-builder/ResumeCertsSection";
import { ResumeAtsChecklist } from "@/components/resume-builder/ResumeAtsChecklist";

const SECTION_TABS = [
  { id: "personal", label: "Info", icon: User },
  { id: "education", label: "Edu", icon: GraduationCap },
  { id: "skills", label: "Skills", icon: Code2 },
  { id: "projects", label: "Projects", icon: FolderGit2 },
  { id: "experience", label: "Exp", icon: Briefcase },
  { id: "certs", label: "Certs", icon: Award },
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
                  {SECTION_TABS.map((tab) => {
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
                        <span className="hidden sm:inline">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {activeSection === "personal" && (
                  <ResumePersonalSection
                    personal={resume.personal}
                    summary={resume.summary}
                    onUpdatePersonal={updatePersonal}
                    onUpdateSummary={(text) =>
                      setResume((prev) => ({ ...prev, summary: text }))
                    }
                  />
                )}

                {activeSection === "education" && (
                  <ResumeEducationSection
                    education={resume.education}
                    onAddItem={addItem}
                    onUpdateItem={updateItem}
                    onRemoveItem={removeItem}
                  />
                )}

                {activeSection === "skills" && (
                  <ResumeSkillsSection
                    skills={resume.skills}
                    skillInputs={skillInputs}
                    setSkillInputs={setSkillInputs}
                    onAddSkill={addSkill}
                    onRemoveSkill={removeSkill}
                  />
                )}

                {activeSection === "projects" && (
                  <ResumeProjectsSection
                    projects={resume.projects}
                    onAddItem={addItem}
                    onUpdateItem={updateItem}
                    onRemoveItem={removeItem}
                    onUpdateBullet={updateBullet}
                    onAddBullet={addBullet}
                    onRemoveBullet={removeBullet}
                  />
                )}

                {activeSection === "experience" && (
                  <ResumeExperienceSection
                    experience={resume.experience}
                    onAddItem={addItem}
                    onUpdateItem={updateItem}
                    onRemoveItem={removeItem}
                    onUpdateBullet={updateBullet}
                    onAddBullet={addBullet}
                    onRemoveBullet={removeBullet}
                  />
                )}

                {activeSection === "certs" && (
                  <ResumeCertsSection
                    certifications={resume.certifications}
                    onAddItem={addItem}
                    onUpdateItem={updateItem}
                    onRemoveItem={removeItem}
                  />
                )}
              </div>
            </div>

            <ResumeAtsChecklist atsScore={atsScore} atsChecks={atsChecks} />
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
