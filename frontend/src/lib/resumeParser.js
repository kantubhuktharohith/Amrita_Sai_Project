import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { createEmptyResume, SUGGESTED_SKILLS } from "@/data/resumeBuilderData";

if (typeof window !== "undefined") {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

/**
 * Extracts text from a PDF file while preserving line breaks using Y-coordinates.
 */
export async function extractLinesFromPdf(file, options = {}) {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  if (options.maxAllowedPages && pdf.numPages > options.maxAllowedPages) {
    throw new Error(
      `This PDF has ${pdf.numPages} pages. Please upload a resume (max ${options.maxAllowedPages} pages).`
    );
  }
  const maxPages = Math.min(pdf.numPages, options.maxPages || 6);
  const allLines = [];

  for (let i = 1; i <= maxPages; i += 1) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    let currentLine = [];
    let lastY = null;

    for (const item of content.items) {
      const text = (item.str || "").trim();
      if (!text) continue;
      const y = item.transform ? Math.round(item.transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 3) {
        if (currentLine.length) {
          allLines.push(currentLine.join(" ").replace(/\s+/g, " ").trim());
          currentLine = [];
        }
      }
      currentLine.push(text);
      if (y !== null) lastY = y;
      if (item.hasEOL && currentLine.length) {
        allLines.push(currentLine.join(" ").replace(/\s+/g, " ").trim());
        currentLine = [];
        lastY = null;
      }
    }
    if (currentLine.length) {
      allLines.push(currentLine.join(" ").replace(/\s+/g, " ").trim());
    }
  }

  return allLines.filter(Boolean);
}

const SECTION_PATTERNS = [
  { key: "summary", regex: /^(professional\s+summary|career\s+objective|objective|summary|about\s+me|profile)\b/i },
  { key: "education", regex: /^(education|academic\s+background|academics|qualifications)\b/i },
  { key: "skills", regex: /^(technical\s+skills|skills|core\s+competencies|technologies|tech\s+stack)\b/i },
  { key: "projects", regex: /^(projects|academic\s+projects|personal\s+projects|key\s+projects)\b/i },
  { key: "experience", regex: /^(experience|work\s+experience|internships?|employment|professional\s+experience)\b/i },
  { key: "certifications", regex: /^(certifications?|achievements?|awards|licenses?|honors?)\b/i },
];

function detectSectionHeader(line) {
  const cleaned = line.replace(/[:\-–—|]+$/g, "").trim();
  if (cleaned.length > 45) return null;
  for (const { key, regex } of SECTION_PATTERNS) {
    if (regex.test(cleaned)) return key;
  }
  return null;
}

function stripBulletPrefix(line) {
  return line.replace(/^[•●▪▫◦\-–—*]+\s*/, "").trim();
}

function isBulletLine(line) {
  return /^[•●▪▫◦\-–—*]/.test(line.trim());
}

function categorizeSkills(rawTextLines) {
  const joined = rawTextLines.join(", ");
  // Strip category prefixes like "Languages:" or "Tools:"
  const tokens = joined
    .replace(/\b(languages|frameworks|databases|core\s*cs|tools|technologies|technical\s*skills)\s*:/gi, ",")
    .split(/[,|•/]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length <= 36);

  const unique = Array.from(new Set(tokens));
  const langSet = new Set(SUGGESTED_SKILLS.languages.map((s) => s.toLowerCase()));
  const fwSet = new Set(
    [...SUGGESTED_SKILLS.frameworks, "mysql", "postgresql", "mongodb", "firebase", "supabase", "fastapi", "django", "flask", "express.js", "redux", "html", "css"].map((s) => s.toLowerCase())
  );
  const coreSet = new Set(
    [...SUGGESTED_SKILLS.core, "oop", "dsa", "rest apis", "system design", "machine learning"].map((s) => s.toLowerCase())
  );

  const result = { languages: [], frameworks: [], core: [], tools: [] };

  for (const skill of unique) {
    const lower = skill.toLowerCase();
    if (langSet.has(lower)) result.languages.push(skill);
    else if (fwSet.has(lower)) result.frameworks.push(skill);
    else if (coreSet.has(lower)) result.core.push(skill);
    else result.tools.push(skill);
  }

  return result;
}

function parseEducationLines(lines) {
  if (!lines.length) return [];
  const entries = [];
  let current = null;

  const yearRegex = /\b(19|20)\d{2}\s*[-–—to]+\s*((19|20)\d{2}|present|current|ongoing)\b|\b(19|20)\d{2}\b/i;
  const scoreRegex = /\b(\d{1,2}(\.\d{1,2})?\s*cgpa|\d{2,3}(\.\d{1,2})?\s*%|gpa[:\s]*\d\.\d{1,2})\b/i;
  const degreeRegex = /\b(b\.?tech|m\.?tech|b\.?e|b\.?sc|m\.?sc|bca|mca|bachelor|master|diploma|intermediate|ssc|10th|12th|high\s+school)\b/i;

  for (const line of lines) {
    const clean = stripBulletPrefix(line);
    if (!clean) continue;

    const hasYear = yearRegex.test(clean);
    const hasDegree = degreeRegex.test(clean);
    const hasScore = scoreRegex.test(clean);

    if (!current || (entries.length < 4 && (hasDegree || /\b(university|institute|college|school|academy)\b/i.test(clean)) && current.institution && current.degree)) {
      if (current) entries.push(current);
      current = {
        id: `edu-imp-${Date.now()}-${entries.length}`,
        institution: "",
        degree: "",
        duration: "",
        score: "",
        coursework: "",
      };
    }

    if (hasYear && !current.duration) {
      const m = clean.match(yearRegex);
      if (m) current.duration = m[0];
    }
    if (hasScore && !current.score) {
      const m = clean.match(scoreRegex);
      if (m) current.score = m[0];
    }
    if (/coursework/i.test(clean)) {
      current.coursework = clean.replace(/^.*coursework\s*:?\s*/i, "").trim();
    } else if (hasDegree && !current.degree) {
      current.degree = clean.replace(yearRegex, "").replace(scoreRegex, "").replace(/[|•,]+$/g, "").trim();
    } else if (!current.institution) {
      current.institution = clean.replace(yearRegex, "").replace(/[|•,]+$/g, "").trim();
    } else if (!current.degree) {
      current.degree = clean;
    }
  }

  if (current && (current.institution || current.degree)) {
    entries.push(current);
  }
  return entries;
}

function parseBulletedEntries(lines, mode) {
  if (!lines.length) return [];
  const entries = [];
  let current = null;

  const yearRegex = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)?\s*(19|20)\d{2}\s*[-–—to]+\s*((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)?\s*(19|20)\d{2}|present|current|ongoing)\b/i;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (isBulletLine(line) && current) {
      const text = stripBulletPrefix(line);
      if (text) current.bullets.push(text);
      continue;
    }

    // Check if this looks like a new item header
    const looksLikeHeader =
      !current ||
      current.bullets.length > 0 ||
      line.includes("|") ||
      line.includes("—") ||
      yearRegex.test(line);

    if (looksLikeHeader) {
      if (current) entries.push(current);
      const durationMatch = line.match(yearRegex);
      const duration = durationMatch ? durationMatch[0] : "";
      const withoutDuration = duration
        ? line.replace(duration, "").replace(/[|•]+$/g, "").trim()
        : line;

      if (mode === "projects") {
        const parts = withoutDuration.split(/\s*[|]\s*/);
        current = {
          id: `proj-imp-${Date.now()}-${entries.length}`,
          title: parts[0]?.trim() || withoutDuration,
          techStack: parts[1]?.trim() || "",
          duration,
          link: "",
          bullets: [],
        };
      } else {
        const parts = withoutDuration.split(/\s*[|—–-]\s*/);
        current = {
          id: `exp-imp-${Date.now()}-${entries.length}`,
          role: parts[0]?.trim() || withoutDuration,
          company: parts[1]?.trim() || "",
          duration,
          location: "",
          bullets: [],
        };
      }
    } else if (current) {
      if (mode === "projects" && /github\.com|http/i.test(line) && !current.link) {
        current.link = line;
      } else {
        current.bullets.push(stripBulletPrefix(line));
      }
    }
  }

  if (current) entries.push(current);

  return entries.map((e) => ({
    ...e,
    bullets: e.bullets.length ? e.bullets : [""],
  }));
}

function parseCertificationLines(lines) {
  return lines
    .map((l) => stripBulletPrefix(l))
    .filter((l) => l.length > 2)
    .slice(0, 10)
    .map((line, idx) => {
      const yearMatch = line.match(/\b(19|20)\d{2}\b/);
      const year = yearMatch ? yearMatch[0] : "";
      const clean = year ? line.replace(year, "").replace(/[()\-–—,\s]+$/g, "").trim() : line;
      const parts = clean.split(/\s*[|—–-]\s*/);
      return {
        id: `cert-imp-${Date.now()}-${idx}`,
        title: parts[0]?.trim() || clean,
        issuer: parts[1]?.trim() || "",
        year,
      };
    });
}

/**
 * Parses raw resume lines into the structured Resume Builder state object.
 */
export function parseResumeLines(lines, currentTemplate = "classic", currentAccent = "#15803d") {
  const base = createEmptyResume();
  base.template = currentTemplate;
  base.accentColor = currentAccent;

  const fullText = lines.join("\n");

  // Extract contact details anywhere in header/text
  const emailMatch = fullText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = fullText.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/);
  const linkedinMatch = fullText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = fullText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i);

  if (emailMatch) base.personal.email = emailMatch[0];
  if (phoneMatch) base.personal.phone = phoneMatch[0].trim();
  if (linkedinMatch) base.personal.linkedin = linkedinMatch[0].replace(/^https?:\/\//i, "");
  if (githubMatch) base.personal.github = githubMatch[0].replace(/^https?:\/\//i, "");

  // Group lines into sections
  const sections = { header: [], summary: [], education: [], skills: [], projects: [], experience: [], certifications: [] };
  let activeKey = "header";

  for (const line of lines) {
    const detected = detectSectionHeader(line);
    if (detected) {
      activeKey = detected;
      continue;
    }
    sections[activeKey].push(line);
  }

  // Name & headline from header lines
  const cleanHeaderLines = sections.header.filter(
    (l) =>
      !l.includes("@") &&
      !/linkedin\.com|github\.com/i.test(l) &&
      l.replace(/[\d\s+\-().]/g, "").length > 2
  );
  if (cleanHeaderLines[0]) {
    base.personal.fullName = cleanHeaderLines[0].split("|")[0].trim();
  }
  if (cleanHeaderLines[1] && cleanHeaderLines[1].length < 80) {
    base.personal.headline = cleanHeaderLines[1];
  }

  if (sections.summary.length) {
    base.summary = sections.summary.join(" ").trim();
  }

  const parsedEdu = parseEducationLines(sections.education);
  if (parsedEdu.length) base.education = parsedEdu;

  if (sections.skills.length) {
    base.skills = categorizeSkills(sections.skills);
  }

  const parsedProj = parseBulletedEntries(sections.projects, "projects");
  if (parsedProj.length) base.projects = parsedProj;

  const parsedExp = parseBulletedEntries(sections.experience, "experience");
  if (parsedExp.length) base.experience = parsedExp;

  const parsedCerts = parseCertificationLines(sections.certifications);
  if (parsedCerts.length) base.certifications = parsedCerts;

  return base;
}

const EXTRA_RESUME_SECTION_PATTERNS = [
  /^(work\s+history|career\s+history|employment\s+history|internships?)\b/i,
  /^(personal\s+(details|info|information)|contact\s*(details|info|information)?)\b/i,
  /^(technical\s+expertise|areas?\s+of\s+interest|strengths?|soft\s+skills|languages?)\b/i,
  /^(extracurricular|co-?curricular|activities|volunteer|leadership|positions?\s+of\s+responsibility)\b/i,
  /^(publications?|workshops?|trainings?|seminars?|hackathons?|declaration|references?)\b/i,
];

const NON_RESUME_PATTERNS = [
  /\b(tax\s+invoice|invoice\s*(no|number|#)|bill\s+to|amount\s+due|subtotal|gstin|igst|cgst|sgst)\b/i,
  /\b(table\s+of\s+contents|chapter\s+\d+|isbn|bibliography|abstract\s*[:\-]?|keywords\s*:)\b/i,
  /\b(question\s+paper|time\s+allowed|max(imum)?\.?\s+marks|answer\s+any|part\s*[-–]?\s*[a-c]|section\s*[-–]?\s*[a-c])\b/i,
  /\b(this\s+is\s+to\s+certify\s+that|certificate\s+of\s+(completion|participation|appreciation|achievement))\b/i,
  /\b(payment\s+receipt|receipt\s+no|transaction\s+id|paid\s+successfully|order\s+summary)\b/i,
  /\b(hall\s+ticket|admit\s+card|roll\s+no.*examination|seat\s+number|invigilator)\b/i,
];

const RESUME_KEYWORD_PATTERNS = [
  /\b(b\.?\s*tech|m\.?\s*tech|b\.?\s*e\.?|b\.?\s*sc|m\.?\s*sc|bca|mca|bachelor|master|diploma|cgpa|sgpa|gpa)\b/i,
  /\b(university|institute|college|school\s+of\s+engineering|department\s+of)\b/i,
  /\b(intern|internship|developer|engineer|analyst|designer|fresher|full[\s-]?stack|front[\s-]?end|back[\s-]?end)\b/i,
  /\b(built|developed|implemented|designed|deployed|optimized|created|maintained|collaborated|led)\b/i,
  /\b(resume|curriculum\s+vitae|cv)\b/i,
];

/**
 * Validates that extracted document lines resemble an actual resume (no AI used).
 * Returns { valid: true } or { valid: false, reason: string }.
 */
export function validateResumeContent(lines = []) {
  const cleanLines = (Array.isArray(lines) ? lines : [])
    .map((l) => String(l || "").trim())
    .filter(Boolean);

  if (!cleanLines.length) {
    return {
      valid: false,
      reason: "No readable text found in this file. Please upload a text-based resume PDF.",
    };
  }

  const fullText = cleanLines.join("\n");
  const words = fullText.split(/\s+/).filter(Boolean);

  if (words.length < 40) {
    return {
      valid: false,
      reason: "This file has too little text to be a resume. Please upload a complete resume PDF.",
    };
  }

  if (words.length > 2500) {
    return {
      valid: false,
      reason: "This document is too long to be a resume. Please upload a standard 1–3 page resume PDF.",
    };
  }

  const nonResumeHits = NON_RESUME_PATTERNS.filter((re) => re.test(fullText)).length;
  if (nonResumeHits >= 2) {
    return {
      valid: false,
      reason: "This PDF looks like another document (invoice, receipt, certificate, book, or question paper), not a resume.",
    };
  }

  const foundSections = new Set();
  for (const line of cleanLines) {
    const normalized = line.replace(/^\d+[.)]\s*/, "").replace(/[:\-–—|]+$/g, "").trim();
    const core = detectSectionHeader(normalized);
    if (core) {
      foundSections.add(core);
      continue;
    }
    if (normalized.length <= 45) {
      const extraIdx = EXTRA_RESUME_SECTION_PATTERNS.findIndex((re) => re.test(normalized));
      if (extraIdx !== -1) foundSections.add(`extra_${extraIdx}`);
    }
  }

  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(fullText);
  const hasPhone = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/.test(fullText);
  const hasProfileLink = /(linkedin\.com\/in\/|github\.com\/)/i.test(fullText);
  const hasContact = hasEmail || hasPhone || hasProfileLink;

  const resumeKeywordHits = RESUME_KEYWORD_PATTERNS.filter((re) => re.test(fullText)).length;

  // Reject single-certificate PDFs that slipped past nonResumeHits >= 2
  if (
    nonResumeHits === 1 &&
    foundSections.size < 3 &&
    !/\b(experience|projects|education)\b/i.test(fullText)
  ) {
    return {
      valid: false,
      reason: "This file looks like a certificate, invoice, or exam document rather than a resume.",
    };
  }

  const isResume =
    foundSections.size >= 3 ||
    (foundSections.size >= 2 && hasContact) ||
    (foundSections.size >= 1 && hasContact && resumeKeywordHits >= 2 && words.length >= 60);

  if (isResume) {
    return { valid: true };
  }

  return {
    valid: false,
    reason:
      "This file does not appear to be a resume. Please upload a PDF in resume format containing sections like Education, Skills, Projects, or Experience.",
  };
}

/**
 * Parses an uploaded resume file (.pdf, .json, .txt, .md) into the structured resume object.
 */
export async function parseResumeFile(file, template = "classic", accentColor = "#15803d") {
  if (!file) {
    throw new Error("Please select a resume file.");
  }

  const lower = file.name.toLowerCase();
  if (lower.endsWith(".json")) {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || !parsed.personal) {
      throw new Error("Invalid resume JSON format.");
    }
    return {
      ...createEmptyResume(),
      ...parsed,
      template: parsed.template || template,
      accentColor: parsed.accentColor || accentColor,
    };
  }

  let lines = [];
  if (lower.endsWith(".pdf") || file.type === "application/pdf") {
    lines = await extractLinesFromPdf(file, { maxAllowedPages: 5 });
  } else {
    const text = await file.text();
    lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
  }

  if (!lines.length) {
    throw new Error(
      "No readable text found in this file. Try a text-based PDF or JSON export."
    );
  }

  const validation = validateResumeContent(lines);
  if (!validation.valid) {
    throw new Error(validation.reason);
  }

  return parseResumeLines(lines, template, accentColor);
}
