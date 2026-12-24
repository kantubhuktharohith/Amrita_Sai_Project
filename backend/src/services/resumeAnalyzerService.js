import { invokeAiProvider } from './roadmapAnalyzer.js';

function clampNumber(val, min, max, fallback = 0) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function flattenResumeForPrompt(resume = {}) {
  const p = resume.personal || {};
  const lines = [];

  const contact = [
    p.fullName && `Name: ${p.fullName}`,
    p.headline && `Headline: ${p.headline}`,
    p.email && `Email: ${p.email}`,
    p.phone && `Phone: ${p.phone}`,
    p.location && `Location: ${p.location}`,
    p.linkedin && `LinkedIn: ${p.linkedin}`,
    p.github && `GitHub: ${p.github}`,
    p.portfolio && `Portfolio: ${p.portfolio}`,
  ].filter(Boolean);

  if (contact.length) {
    lines.push('CONTACT & LINKS:\n' + contact.join('\n'));
  }

  if (resume.summary?.trim()) {
    lines.push('PROFESSIONAL SUMMARY:\n' + resume.summary.trim());
  }

  const education = (resume.education || []).filter(
    (e) => e?.institution?.trim() || e?.degree?.trim()
  );
  if (education.length) {
    lines.push(
      'EDUCATION:\n' +
        education
          .map((e) =>
            [
              `${e.degree || ''} - ${e.institution || ''}`.trim(),
              e.duration && `Duration: ${e.duration}`,
              e.score && `Score: ${e.score}`,
              e.coursework && `Coursework: ${e.coursework}`,
            ]
              .filter(Boolean)
              .join(' | ')
          )
          .join('\n')
    );
  }

  const skillsObj = resume.skills || {};
  const skillLines = Object.entries(skillsObj)
    .filter(([, arr]) => Array.isArray(arr) && arr.length > 0)
    .map(([group, arr]) => `${group}: ${arr.join(', ')}`);
  if (skillLines.length) {
    lines.push('SKILLS:\n' + skillLines.join('\n'));
  }

  const projects = (resume.projects || []).filter(
    (proj) => proj?.title?.trim() || (proj?.bullets || []).some((b) => b?.trim())
  );
  if (projects.length) {
    lines.push(
      'PROJECTS:\n' +
        projects
          .map((proj) => {
            const header = [proj.title, proj.techStack && `(${proj.techStack})`, proj.duration]
              .filter(Boolean)
              .join(' ');
            const bullets = (proj.bullets || [])
              .map((b) => String(b || '').trim())
              .filter(Boolean)
              .map((b) => `  - ${b}`)
              .join('\n');
            return bullets ? `${header}\n${bullets}` : header;
          })
          .join('\n')
    );
  }

  const experience = (resume.experience || []).filter(
    (exp) => exp?.role?.trim() || exp?.company?.trim() || (exp?.bullets || []).some((b) => b?.trim())
  );
  if (experience.length) {
    lines.push(
      'EXPERIENCE:\n' +
        experience
          .map((exp) => {
            const header = [exp.role, exp.company && `at ${exp.company}`, exp.duration]
              .filter(Boolean)
              .join(' ');
            const bullets = (exp.bullets || [])
              .map((b) => String(b || '').trim())
              .filter(Boolean)
              .map((b) => `  - ${b}`)
              .join('\n');
            return bullets ? `${header}\n${bullets}` : header;
          })
          .join('\n')
    );
  }

  const certs = (resume.certifications || []).filter((c) => c?.title?.trim());
  if (certs.length) {
    lines.push(
      'CERTIFICATIONS:\n' +
        certs
          .map((c) => [c.title, c.issuer && `(${c.issuer})`, c.year].filter(Boolean).join(' '))
          .join('\n')
    );
  }

  return lines.join('\n\n').trim();
}

function deriveGrade(score) {
  if (score >= 85) return 'ATS Ready';
  if (score >= 70) return 'Strong';
  if (score >= 50) return 'Good';
  return 'Needs Work';
}

export async function analyzeResumeWithGemini({ resume }) {
  if (!resume || typeof resume !== 'object') {
    throw new Error('Resume data is required for analysis.');
  }

  const resumeText = flattenResumeForPrompt(resume);
  if (!resumeText) {
    throw new Error('Please add resume details or upload a resume before analyzing.');
  }

  const prompt = `You are an expert technical recruiter and ATS resume reviewer evaluating a student/fresher engineering resume.

Analyze the resume content below carefully and return ONLY valid JSON with this exact schema (no markdown fences, no extra text):
{
  "totalScore": 78,
  "grade": "ATS Ready | Strong | Good | Needs Work",
  "summaryFeedback": "2 concise sentences summarizing the resume's overall strength and biggest area to improve.",
  "wordCount": 240,
  "bulletCount": 6,
  "verbBulletCount": 4,
  "quantifiedCount": 2,
  "categories": [
    { "label": "Contact & Links", "score": 18, "max": 20 },
    { "label": "Section Completeness", "score": 24, "max": 30 },
    { "label": "Action Verbs & Clarity", "score": 19, "max": 25 },
    { "label": "Quantified Impact", "score": 17, "max": 25 }
  ],
  "recommendations": [
    { "priority": "high", "text": "Specific, actionable improvement referencing actual sections/content in this resume." }
  ]
}

Rules:
- Score strictly and honestly based ONLY on the resume provided below. Do not invent skills, projects, or experience.
- "totalScore" must equal the sum of the 4 category scores (0 to 100).
- Category max values MUST be exactly: Contact & Links = 20, Section Completeness = 30, Action Verbs & Clarity = 25, Quantified Impact = 25.
- Count actual words, total project/experience bullet points, bullets using strong action verbs, and bullets containing quantified metrics accurately.
- Return 3 to 7 concrete, prioritized recommendations ("high", "medium", or "low") referencing the candidate's actual resume content. If the resume is strong, include targeted polish suggestions.

Resume Content:
"""
${resumeText.slice(0, 12000)}
"""`;

  const { parsed, errors } = await invokeAiProvider({ prompt });
  if (!parsed || typeof parsed !== 'object') {
    const reason = errors?.join('; ') || 'Gemini AI returned an empty response.';
    throw new Error(`Resume analysis failed: ${reason}`);
  }

  const defaultMaxes = [
    { label: 'Contact & Links', max: 20 },
    { label: 'Section Completeness', max: 30 },
    { label: 'Action Verbs & Clarity', max: 25 },
    { label: 'Quantified Impact', max: 25 },
  ];

  const rawCategories = Array.isArray(parsed.categories) ? parsed.categories : [];
  const categories = defaultMaxes.map((def, idx) => {
    const match =
      rawCategories.find(
        (c) => String(c?.label || '').toLowerCase() === def.label.toLowerCase()
      ) || rawCategories[idx];
    return {
      label: def.label,
      score: clampNumber(match?.score, 0, def.max, 0),
      max: def.max,
    };
  });

  const computedTotal = categories.reduce((sum, c) => sum + c.score, 0);
  const totalScore = clampNumber(
    Number.isFinite(Number(parsed.totalScore)) ? computedTotal : parsed.totalScore,
    0,
    100,
    computedTotal
  );

  const validPriorities = new Set(['high', 'medium', 'low']);
  const recommendations = Array.isArray(parsed.recommendations)
    ? parsed.recommendations
        .map((rec) => ({
          priority: validPriorities.has(String(rec?.priority || '').toLowerCase())
            ? String(rec.priority).toLowerCase()
            : 'medium',
          text: String(rec?.text || '').trim(),
        }))
        .filter((rec) => rec.text)
        .slice(0, 8)
    : [];

  const bulletCount = clampNumber(parsed.bulletCount, 0, 500, 0);
  const verbBulletCount = clampNumber(parsed.verbBulletCount, 0, bulletCount, 0);
  const quantifiedCount = clampNumber(parsed.quantifiedCount, 0, bulletCount, 0);

  return {
    totalScore,
    grade: deriveGrade(totalScore),
    summaryFeedback: String(parsed.summaryFeedback || '').trim(),
    wordCount: clampNumber(parsed.wordCount, 0, 5000, resumeText.split(/\s+/).filter(Boolean).length),
    bulletCount,
    verbBulletCount,
    quantifiedCount,
    categories,
    recommendations,
    analyzedWith: 'gemini',
  };
}
