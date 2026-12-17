import { invokeAiProvider } from './roadmapAnalyzer.js';

const TECH_ROLE_CATALOG = [
  {
    title: 'Full Stack Developer',
    keywords: ['react', 'node', 'node.js', 'express', 'mongodb', 'postgresql', 'mysql', 'next.js', 'typescript', 'javascript', 'rest api', 'full stack', 'mern'],
    missingPool: ['Docker', 'TypeScript', 'Next.js', 'CI/CD', 'Redis'],
    salaryIndia: '₹5–10 LPA',
    internStipend: '₹15k–35k/mo',
  },
  {
    title: 'Frontend Developer',
    keywords: ['react', 'vue', 'angular', 'tailwind', 'html', 'css', 'javascript', 'typescript', 'redux', 'vite', 'figma', 'ui/ux', 'next.js'],
    missingPool: ['TypeScript', 'Next.js', 'Testing (Vitest/Jest)', 'Web Performance'],
    salaryIndia: '₹4–8 LPA',
    internStipend: '₹12k–25k/mo',
  },
  {
    title: 'Backend Developer',
    keywords: ['node.js', 'express', 'django', 'flask', 'fastapi', 'spring boot', 'java', 'python', 'sql', 'postgresql', 'mongodb', 'graphql', 'microservices', 'redis'],
    missingPool: ['Docker', 'Redis', 'System Design', 'Unit Testing'],
    salaryIndia: '₹5–10 LPA',
    internStipend: '₹15k–30k/mo',
  },
  {
    title: 'AI / ML Engineer',
    keywords: ['python', 'machine learning', 'deep learning', 'pytorch', 'tensorflow', 'scikit-learn', 'nlp', 'llm', 'langchain', 'rag', 'computer vision', 'opencv', 'pandas', 'numpy'],
    missingPool: ['MLOps', 'FastAPI', 'Vector Databases', 'PyTorch'],
    salaryIndia: '₹6–14 LPA',
    internStipend: '₹20k–45k/mo',
  },
  {
    title: 'Data Analyst',
    keywords: ['sql', 'python', 'pandas', 'excel', 'power bi', 'tableau', 'matplotlib', 'statistics', 'data analysis', 'numpy', 'r'],
    missingPool: ['Power BI', 'Tableau', 'Advanced SQL', 'A/B Testing'],
    salaryIndia: '₹4–7.5 LPA',
    internStipend: '₹12k–25k/mo',
  },
  {
    title: 'Cloud & DevOps Engineer',
    keywords: ['aws', 'azure', 'gcp', 'docker', 'kubernetes', 'linux', 'ci/cd', 'github actions', 'terraform', 'jenkins', 'nginx', 'bash'],
    missingPool: ['Kubernetes', 'Terraform', 'AWS Solutions', 'Prometheus'],
    salaryIndia: '₹6–12 LPA',
    internStipend: '₹15k–35k/mo',
  },
  {
    title: 'Mobile App Developer',
    keywords: ['react native', 'flutter', 'dart', 'android', 'kotlin', 'swift', 'ios', 'firebase', 'expo'],
    missingPool: ['State Management', 'App Store Deployment', 'Native Modules'],
    salaryIndia: '₹4.5–9 LPA',
    internStipend: '₹12k–30k/mo',
  },
  {
    title: 'Cybersecurity Analyst',
    keywords: ['cybersecurity', 'owasp', 'kali', 'wireshark', 'nmap', 'burp suite', 'linux', 'network security', 'penetration testing', 'siem', 'ethical hacking'],
    missingPool: ['SIEM Tools', 'Cloud Security', 'CompTIA Security+', 'Python Scripting'],
    salaryIndia: '₹4.5–9 LPA',
    internStipend: '₹15k–28k/mo',
  },
  {
    title: 'Software Development Engineer (SDE)',
    keywords: ['c++', 'java', 'python', 'data structures', 'algorithms', 'dsa', 'oop', 'git', 'linux', 'problem solving', 'leetcode'],
    missingPool: ['System Design', 'SQL', 'Cloud Basics', 'Design Patterns'],
    salaryIndia: '₹6–12 LPA',
    internStipend: '₹20k–50k/mo',
  },
  {
    title: 'QA / Automation Engineer',
    keywords: ['selenium', 'cypress', 'playwright', 'jest', 'vitest', 'testing', 'postman', 'api testing', 'java', 'python', 'javascript'],
    missingPool: ['Playwright', 'CI/CD Integration', 'Performance Testing (JMeter)'],
    salaryIndia: '₹3.5–7 LPA',
    internStipend: '₹10k–22k/mo',
  },
];

const KNOWN_SKILLS = Array.from(
  new Set(TECH_ROLE_CATALOG.flatMap((r) => r.keywords))
);

function extractSkillsFromText(text = '') {
  const lower = String(text || '').toLowerCase();
  const found = [];
  for (const skill of KNOWN_SKILLS) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    if (regex.test(lower)) {
      found.push(skill);
    }
  }
  return found.slice(0, 18);
}

function fallbackMatchJobs({ resumeText = '', experienceLevel = 'fresher' }) {
  const lower = String(resumeText || '').toLowerCase();
  const detectedSkills = extractSkillsFromText(resumeText);
  const isIntern = experienceLevel === 'intern' || experienceLevel === 'fresher';

  const scored = TECH_ROLE_CATALOG.map((role) => {
    const matched = role.keywords.filter((kw) => lower.includes(kw));
    const ratio = matched.length / Math.max(3, Math.min(role.keywords.length, 6));
    const matchScore = matched.length === 0
      ? 42
      : Math.min(96, Math.round(55 + ratio * 40));

    const missing = role.missingPool
      .filter((m) => !lower.includes(m.toLowerCase()))
      .slice(0, 3);

    const displayTitle =
      experienceLevel === 'intern'
        ? `${role.title} Intern`
        : role.title;

    return {
      title: displayTitle,
      matchScore,
      matchedSkills: matched.slice(0, 6),
      missingSkills: missing,
      reason:
        matched.length > 0
          ? `Matches ${matched.length} skill${matched.length > 1 ? 's' : ''} from your resume (${matched.slice(0, 3).join(', ')}).`
          : 'Strong foundational tech role suited for entry-level engineering candidates.',
      salaryRange: isIntern && experienceLevel === 'intern' ? role.internStipend : role.salaryIndia,
      searchQuery: displayTitle,
    };
  })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 6);

  return {
    source: 'keyword',
    detectedSkills,
    recommendedRoles: scored,
  };
}

export async function matchJobsFromResume({
  resumeText = '',
  imageBase64 = '',
  mimeType = '',
  experienceLevel = 'fresher',
  locationPreference = 'India / Remote',
}) {
  const cleanResume = String(resumeText || '').trim();
  const hasImage = Boolean(imageBase64);
  if (!cleanResume && !hasImage) {
    throw new Error('Please upload a resume or paste your resume text first.');
  }

  const truncatedResume = cleanResume.slice(0, 8000);
  const prompt = `You are a technical career advisor matching a candidate's resume ${hasImage ? '(provided as an image)' : ''} to real-world tech job roles.

Candidate Preferences:
- Experience Level: ${experienceLevel}
- Target Location: ${locationPreference}

${truncatedResume ? `Candidate Resume Text:\n"""\n${truncatedResume}\n"""` : ''}

Return ONLY valid JSON with this exact schema:
{
  "detectedSkills": ["skill1", "skill2", "...up to 12 key technical skills from resume"],
  "recommendedRoles": [
    {
      "title": "Exact job role title (e.g. Full Stack Developer, Software Engineer Intern)",
      "matchScore": 88,
      "matchedSkills": ["skill1", "skill2", "skill3"],
      "missingSkills": ["skillA", "skillB"],
      "reason": "One concise sentence explaining why the candidate fits this role.",
      "salaryRange": "Realistic compensation range for ${locationPreference} (e.g. ₹5–9 LPA or ₹15k–30k/mo)",
      "searchQuery": "Clean search keywords for job boards"
    }
  ]
}

Rules:
- Return 5 to 6 realistic tech job roles ordered strictly by highest matchScore first (between 55 and 97).
- Tailor role titles to Experience Level (${experienceLevel}).
- Keep matchedSkills and missingSkills concise (2 to 5 items each).
- Do not include markdown or extra commentary outside JSON.`;

  try {
    const { parsed } = await invokeAiProvider({
      prompt,
      base64: hasImage ? imageBase64 : undefined,
      mimeType: hasImage ? mimeType : undefined,
    });

    if (Array.isArray(parsed?.recommendedRoles) && parsed.recommendedRoles.length > 0) {
      const detectedSkills = Array.isArray(parsed.detectedSkills)
        ? parsed.detectedSkills.map((s) => String(s).trim()).filter(Boolean).slice(0, 15)
        : extractSkillsFromText(cleanResume);

      const roles = parsed.recommendedRoles.slice(0, 6).map((r) => ({
        title: String(r.title || 'Software Engineer').trim(),
        matchScore: Math.max(40, Math.min(99, Number(r.matchScore) || 75)),
        matchedSkills: Array.isArray(r.matchedSkills) ? r.matchedSkills.slice(0, 6) : [],
        missingSkills: Array.isArray(r.missingSkills) ? r.missingSkills.slice(0, 4) : [],
        reason: String(r.reason || 'Strong alignment with your technical skills and projects.').trim(),
        salaryRange: String(r.salaryRange || '₹4–8 LPA').trim(),
        searchQuery: String(r.searchQuery || r.title || 'Software Engineer').trim(),
      }));

      return {
        source: 'ai',
        detectedSkills,
        recommendedRoles: roles,
      };
    }
  } catch (err) {
    console.warn('AI job matching failed, using keyword fallback:', err.message);
  }

  return fallbackMatchJobs({ resumeText: cleanResume, experienceLevel });
}

// 5-minute in-memory cache for Remotive public jobs API
let remotiveCache = { fetchedAt: 0, jobs: [] };
const CACHE_TTL_MS = 5 * 60 * 1000;

export async function fetchLiveTechJobs({ skills = [], role = '', limit = 18 } = {}) {
  const now = Date.now();
  let jobs = remotiveCache.jobs;

  if (!jobs.length || now - remotiveCache.fetchedAt > CACHE_TTL_MS) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch('https://remotive.com/api/remote-jobs?category=software-dev&limit=60', {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`Remotive API error: ${res.status}`);
      const json = await res.json();
      if (Array.isArray(json?.jobs)) {
        jobs = json.jobs;
        remotiveCache = { fetchedAt: now, jobs };
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  const normalizedSkills = (Array.isArray(skills) ? skills : String(skills || '').split(','))
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const roleTerms = String(role || '')
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const ranked = jobs.map((job) => {
    const haystack = `${job.title || ''} ${job.category || ''} ${(job.tags || []).join(' ')} ${(job.description || '').slice(0, 800)}`.toLowerCase();
    const matchedSkills = normalizedSkills.filter((sk) => haystack.includes(sk));
    const roleHits = roleTerms.filter((term) => (job.title || '').toLowerCase().includes(term));

    const score =
      normalizedSkills.length === 0 && roleTerms.length === 0
        ? 70
        : Math.min(98, 50 + matchedSkills.length * 12 + roleHits.length * 10);

    return {
      id: job.id,
      title: job.title,
      company: job.company_name,
      companyLogo: job.company_logo_url || job.company_logo || null,
      category: job.category,
      jobType: job.job_type || 'Full-time',
      location: job.candidate_required_location || 'Remote',
      salary: job.salary || '',
      url: job.url,
      publishedAt: job.publication_date,
      tags: Array.isArray(job.tags) ? job.tags.slice(0, 5) : [],
      matchedSkills: matchedSkills.slice(0, 5),
      matchScore: score,
    };
  });

  ranked.sort((a, b) => b.matchScore - a.matchScore);
  return ranked.slice(0, Math.min(30, Math.max(1, Number(limit) || 18)));
}
