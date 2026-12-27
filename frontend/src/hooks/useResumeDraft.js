import { useState, useEffect, useMemo, useRef } from "react";
import { api, getGenericErrorMessage } from "@/lib/api";
import { parseResumeFile } from "@/lib/resumeParser";
import {
  RESUME_STORAGE_KEY,
  createEmptyResume,
  calculateAtsScore,
} from "@/data/resumeBuilderData";
import { toast } from "sonner";

const EMPTY_SKILL_INPUTS = {
  languages: "",
  frameworks: "",
  core: "",
  tools: "",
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

/**
 * Manages resume draft state, Supabase/localStorage hydration, debounced
 * autosave, ATS scoring, file import, and section CRUD handlers.
 */
export function useResumeDraft(user) {
  const [isImporting, setIsImporting] = useState(false);
  const [skillInputs, setSkillInputs] = useState(EMPTY_SKILL_INPUTS);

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

    const prefillFromUser = (prev) => {
      if (prev.personal?.fullName || prev.personal?.email) return prev;
      return {
        ...prev,
        personal: {
          ...prev.personal,
          fullName: user.user_metadata?.full_name || user.fullName || "",
          email: user.email || "",
        },
      };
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
          setResume(prefillFromUser);
        }
        hasHydratedRemoteRef.current = true;
      })
      .catch(() => {
        if (cancelled) return;
        const localDraft = readLocalDraft();
        if (localDraft) {
          setResume(localDraft);
        } else {
          setResume(prefillFromUser);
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

  return {
    resume,
    setResume,
    atsScore,
    atsChecks,
    skillInputs,
    setSkillInputs,
    isImporting,
    updatePersonal,
    addItem,
    updateItem,
    removeItem,
    updateBullet,
    addBullet,
    removeBullet,
    addSkill,
    removeSkill,
    importResumeFile,
  };
}
