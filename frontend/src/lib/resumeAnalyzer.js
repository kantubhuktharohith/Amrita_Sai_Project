const STRONG_ACTION_VERBS = [
  "architected", "automated", "built", "collaborated", "created", "decreased",
  "delivered", "deployed", "designed", "developed", "engineered", "enhanced",
  "established", "executed", "implemented", "improved", "increased", "integrated",
  "launched", "led", "migrated", "optimized", "orchestrated", "pioneered",
  "reduced", "refactored", "resolved", "scaled", "spearheaded", "streamlined",
  "tested", "trained",
];

const WEAK_PHRASES = [
  "worked on", "helped with", "responsible for", "assisted in", "tried to",
  "tasked with", "involved in",
];

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "your", "will", "have",
  "are", "our", "you", "who", "can", "all", "not", "but", "into", "more",
  "about", "than", "such", "their", "they", "what", "which", "when", "where",
  "how", "has", "had", "was", "were", "been", "being", "also", "work", "team",
  "role", "strong", "good", "knowledge", "experience", "skills", "ability",
  "using", "including", "required", "preferred", "plus", "years", "year",
  "degree", "bachelor", "computer", "science", "engineering", "candidate",
  "looking", "join", "must", "should", "able", "understanding", "familiarity",
]);

function flattenResumeText(resume) {
  const parts = [
    resume.personal?.fullName,
    resume.personal?.headline,
    resume.summary,
    ...(resume.education || []).flatMap((e) => [
      e.institution, e.degree, e.coursework, e.score,
    ]),
    ...Object.values(resume.skills || {}).flat(),
    ...(resume.projects || []).flatMap((p) => [
      p.title, p.techStack, ...(p.bullets || []),
    ]),
    ...(resume.experience || []).flatMap((e) => [
      e.role, e.company, ...(e.bullets || []),
    ]),
    ...(resume.certifications || []).flatMap((c) => [c.title, c.issuer]),
  ];
  return parts.filter(Boolean).join(" ");
}

function extractBullets(resume) {
  const projBullets = (resume.projects || []).flatMap((p) => p.bullets || []);
  const expBullets = (resume.experience || []).flatMap((e) => e.bullets || []);
  return [...projBullets, ...expBullets]
    .map((b) => b.trim())
    .filter((b) => b.length > 0);
}

function extractJdKeywords(jdText) {
  if (!jdText || !jdText.trim()) return [];
  const rawTokens = jdText
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ""))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t) && !/^\d+$/.test(t));

  const freq = new Map();
  for (const token of rawTokens) {
    freq.set(token, (freq.get(token) || 0) + 1);
  }

  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 28)
    .map(([word]) => word);
}

export function analyzeResume(resume, jobDescription = "") {
  const fullText = flattenResumeText(resume);
  const lowerText = fullText.toLowerCase();
  const wordCount = fullText.trim() ? fullText.trim().split(/\s+/).length : 0;
  const bullets = extractBullets(resume);

  // 1. Contact & Links (20 pts)
  let contactScore = 0;
  if (resume.personal?.fullName?.trim()) contactScore += 5;
  if (resume.personal?.email?.trim()) contactScore += 5;
  if (resume.personal?.phone?.trim()) contactScore += 5;
  if (resume.personal?.linkedin?.trim() || resume.personal?.github?.trim()) {
    contactScore += 5;
  }

  // 2. Section Completeness (30 pts)
  let sectionScore = 0;
  const totalSkills = Object.values(resume.skills || {}).reduce(
    (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
    0
  );
  const validProjects = (resume.projects || []).filter((p) => p.title?.trim()).length;
  const validEdu = (resume.education || []).filter(
    (e) => e.institution?.trim() && e.degree?.trim()
  ).length;
  const validExp = (resume.experience || []).filter(
    (e) => e.role?.trim() || e.company?.trim()
  ).length;
  const validCerts = (resume.certifications || []).filter((c) => c.title?.trim()).length;

  if ((resume.summary?.trim().length || 0) >= 40) sectionScore += 7;
  if (validEdu >= 1) sectionScore += 7;
  if (totalSkills >= 6) sectionScore += 6;
  else if (totalSkills >= 3) sectionScore += 3;
  if (validProjects >= 2) sectionScore += 6;
  else if (validProjects === 1) sectionScore += 3;
  if (validExp >= 1 || validCerts >= 1) sectionScore += 4;

  // 3. Impact & Action Verbs (25 pts)
  const verbBullets = bullets.filter((b) => {
    const firstWord = b.toLowerCase().split(/\s+/)[0]?.replace(/[^a-z]/g, "");
    return STRONG_ACTION_VERBS.includes(firstWord) ||
      STRONG_ACTION_VERBS.some((v) => b.toLowerCase().includes(v));
  });
  const weakMatches = [];
  for (const phrase of WEAK_PHRASES) {
    if (lowerText.includes(phrase)) weakMatches.push(phrase);
  }

  let actionScore = 0;
  if (bullets.length > 0) {
    const ratio = verbBullets.length / bullets.length;
    actionScore = Math.round(ratio * 25) - weakMatches.length * 3;
    actionScore = Math.max(0, Math.min(25, actionScore));
  }

  // 4. Quantified Metrics (25 pts)
  const metricRegex = /(\d+%|\d+\+|\b\d+x\b|\b\d+\s*(ms|sec|users|students|hours|days|projects|problems)\b)/i;
  const quantifiedBullets = bullets.filter((b) => metricRegex.test(b));
  let metricsScore = 0;
  if (bullets.length > 0) {
    const targetCount = Math.min(4, bullets.length);
    metricsScore = Math.min(25, Math.round((quantifiedBullets.length / targetCount) * 25));
  }

  const totalScore = Math.max(0, Math.min(100, contactScore + sectionScore + actionScore + metricsScore));

  let grade = "Needs Work";
  if (totalScore >= 85) grade = "ATS Ready";
  else if (totalScore >= 70) grade = "Strong";
  else if (totalScore >= 50) grade = "Good";

  // JD Keyword Matching
  const jdKeywords = extractJdKeywords(jobDescription);
  const matchedKeywords = [];
  const missingKeywords = [];
  for (const kw of jdKeywords) {
    if (lowerText.includes(kw)) matchedKeywords.push(kw);
    else missingKeywords.push(kw);
  }
  const jdMatchPercent = jdKeywords.length
    ? Math.round((matchedKeywords.length / jdKeywords.length) * 100)
    : null;

  // Actionable Recommendations
  const recommendations = [];
  if (!resume.personal?.fullName?.trim() || !resume.personal?.email?.trim() || !resume.personal?.phone?.trim()) {
    recommendations.push({
      priority: "high",
      text: "Complete your Name, Email, and Phone number so recruiters can contact you.",
    });
  }
  if (!resume.personal?.linkedin?.trim() && !resume.personal?.github?.trim()) {
    recommendations.push({
      priority: "medium",
      text: "Add a LinkedIn or GitHub link — essential for tech and campus placements.",
    });
  }
  if ((resume.summary?.trim().length || 0) < 40) {
    recommendations.push({
      priority: "medium",
      text: "Write a 2–3 line Professional Summary tailored to your target role.",
    });
  }
  if (totalSkills < 6) {
    recommendations.push({
      priority: "high",
      text: `You currently have ${totalSkills} skills listed. Aim for 8–15 relevant technical skills.`,
    });
  }
  if (validProjects < 2) {
    recommendations.push({
      priority: "high",
      text: "Add at least 2 projects with tech stacks and impact bullet points.",
    });
  }
  if (bullets.length > 0 && quantifiedBullets.length < 2) {
    recommendations.push({
      priority: "high",
      text: "Quantify your impact! Add numbers, percentages, or scale (e.g., 'reduced load time by 40%', '500+ users') to your bullets.",
    });
  }
  if (weakMatches.length > 0) {
    recommendations.push({
      priority: "medium",
      text: `Replace passive phrases (${weakMatches.join(", ")}) with strong action verbs like Engineered, Built, or Optimized.`,
    });
  }
  if (wordCount > 700) {
    recommendations.push({
      priority: "low",
      text: `Your resume is ${wordCount} words. Keep it concise (350–600 words) to fit cleanly on 1 page.`,
    });
  }
  if (missingKeywords.length > 0) {
    recommendations.push({
      priority: "high",
      text: `Include missing Job Description keywords where applicable: ${missingKeywords.slice(0, 6).join(", ")}.`,
    });
  }

  return {
    totalScore,
    grade,
    wordCount,
    bulletCount: bullets.length,
    quantifiedCount: quantifiedBullets.length,
    verbBulletCount: verbBullets.length,
    weakMatches,
    categories: [
      { label: "Contact & Links", score: contactScore, max: 20 },
      { label: "Section Completeness", score: sectionScore, max: 30 },
      { label: "Action Verbs & Clarity", score: actionScore, max: 25 },
      { label: "Quantified Impact", score: metricsScore, max: 25 },
    ],
    jdMatch: jdKeywords.length
      ? {
          percent: jdMatchPercent,
          matched: matchedKeywords,
          missing: missingKeywords,
        }
      : null,
    recommendations,
  };
}
