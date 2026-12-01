import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ENV_PATH = path.resolve(__dirname, '../../.env');

function refreshEnvIfNeeded() {
  if (
    !process.env.GEMINI_API_KEY &&
    !process.env.GROQ_API_KEY &&
    !process.env.OPENAI_API_KEY &&
    !process.env.OPENROUTER_API_KEY
  ) {
    dotenv.config({ path: BACKEND_ENV_PATH, override: true });
  }
}

const VALID_CATEGORIES = [
  'Software & IT',
  'AI & Data',
  'Cyber & Cloud',
  'Hardware & Core',
  'Civil & Structural',
  'Government & Higher Studies',
];

const DOMAIN_CATALOG = [
  {
    category: 'Cyber & Cloud',
    keywords: ['cloud', 'devops', 'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'k8s', 'terraform', 'jenkins', 'ci/cd', 'cicd', 'ansible', 'linux', 'prometheus', 'grafana', 'helm', 'vpc', 'iam', 's3', 'ec2', 'serverless'],
    defaultTitle: 'Cloud & DevOps Engineer',
    recruiters: ['Amazon Web Services', 'Microsoft', 'Google Cloud', 'Atlassian', 'HashiCorp', 'Infosys'],
    courses: ['Computer Networks', 'Operating Systems', 'Distributed Systems', 'Cloud Computing'],
  },
  {
    category: 'Cyber & Cloud',
    keywords: ['cyber', 'security', 'hacking', 'pentest', 'owasp', 'wireshark', 'nmap', 'metasploit', 'siem', 'soc', 'kali', 'burp', 'cryptography', 'firewall', 'ctf', 'incident'],
    defaultTitle: 'Cyber Security Engineer',
    recruiters: ['CrowdStrike', 'Palo Alto Networks', 'Cisco', 'IBM Security', 'Deloitte', 'TCS Cyber'],
    courses: ['Computer Networks', 'Cryptography & Network Security', 'Operating Systems', 'Ethical Hacking'],
  },
  {
    category: 'AI & Data',
    keywords: ['ai', 'ml', 'machine learning', 'deep learning', 'data science', 'python', 'pytorch', 'tensorflow', 'scikit', 'pandas', 'numpy', 'nlp', 'llm', 'genai', 'rag', 'langchain', 'sql', 'tableau', 'power bi', 'statistics', 'neural'],
    defaultTitle: 'AI & Data Science Engineer',
    recruiters: ['Google', 'Microsoft', 'NVIDIA', 'Amazon', 'Flipkart', 'Fractal Analytics'],
    courses: ['Linear Algebra & Probability', 'Machine Learning', 'Database Management Systems', 'Artificial Intelligence'],
  },
  {
    category: 'Software & IT',
    keywords: ['frontend', 'react', 'html', 'css', 'javascript', 'typescript', 'next.js', 'nextjs', 'tailwind', 'vue', 'angular', 'redux', 'vite', 'webpack', 'ui', 'ux', 'dom', 'browser'],
    defaultTitle: 'Frontend Web Developer',
    recruiters: ['Google', 'Meta', 'Vercel', 'Swiggy', 'Zomato', 'Razorpay'],
    courses: ['Web Technologies', 'Object Oriented Programming', 'Human Computer Interaction', 'Software Engineering'],
  },
  {
    category: 'Software & IT',
    keywords: ['backend', 'node', 'express', 'spring', 'django', 'fastapi', 'rest', 'graphql', 'postgresql', 'mysql', 'mongodb', 'redis', 'microservices', 'api', 'auth', 'jwt', 'java', 'golang', 'go'],
    defaultTitle: 'Backend Software Engineer',
    recruiters: ['Amazon', 'Uber', 'Flipkart', 'Paytm', 'Atlassian', 'Oracle'],
    courses: ['Data Structures & Algorithms', 'Database Management Systems', 'Operating Systems', 'Computer Networks'],
  },
  {
    category: 'Software & IT',
    keywords: ['full stack', 'fullstack', 'mern', 'software', 'dsa', 'algorithms', 'git', 'github', 'android', 'flutter', 'kotlin', 'mobile', 'ios', 'swift'],
    defaultTitle: 'Full Stack Software Engineer',
    recruiters: ['Microsoft', 'Amazon', 'TCS Digital', 'Zoho', 'Freshworks', 'Accenture'],
    courses: ['Data Structures & Algorithms', 'Database Management Systems', 'Web Technologies', 'Software Engineering'],
  },
  {
    category: 'Hardware & Core',
    keywords: ['vlsi', 'embedded', 'verilog', 'fpga', 'asic', 'iot', 'arduino', 'stm32', 'microcontroller', 'pcb', 'rtos', 'cad', 'solidworks', 'ansys', 'matlab', 'simulink', 'power systems', 'plc', 'scada'],
    defaultTitle: 'Core Electronics & Embedded Engineer',
    recruiters: ['Qualcomm', 'Texas Instruments', 'Intel', 'NVIDIA', 'Bosch', 'Larsen & Toubro'],
    courses: ['Digital Logic Design', 'Microprocessors & Microcontrollers', 'Signals & Systems', 'VLSI Design'],
  },
  {
    category: 'Civil & Structural',
    keywords: ['civil', 'autocad', 'revit', 'staad', 'etabs', 'bim', 'structural', 'geotechnical', 'surveying', 'concrete', 'primavera', 'construction'],
    defaultTitle: 'Civil & Structural Design Engineer',
    recruiters: ['L&T Construction', 'Tata Projects', 'AECOM', 'Jacobs', 'Shapoorji Pallonji'],
    courses: ['Strength of Materials', 'Structural Analysis', 'Concrete Technology', 'Geotechnical Engineering'],
  },
  {
    category: 'Government & Higher Studies',
    keywords: ['gate', 'upsc', 'ese', 'ies', 'gre', 'ielts', 'cat', 'mtech', 'ms', 'psu', 'isro', 'drdo', 'aptitude'],
    defaultTitle: 'GATE & Higher Studies Preparation',
    recruiters: ['ISRO', 'DRDO', 'BARC', 'ONGC', 'NTPC', 'IITs / IISc'],
    courses: ['Engineering Mathematics', 'Aptitude & Reasoning', 'Core Branch Fundamentals'],
  },
];

const KNOWN_SKILL_LABELS = [
  'HTML5', 'CSS3', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Vue.js', 'Angular', 'Tailwind CSS',
  'Node.js', 'Express.js', 'Python', 'Django', 'FastAPI', 'Java', 'Spring Boot', 'Go', 'Rust', 'C++', 'C',
  'SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Supabase', 'Firebase', 'GraphQL', 'REST APIs',
  'Docker', 'Kubernetes', 'AWS', 'Microsoft Azure', 'Google Cloud (GCP)', 'Terraform', 'Ansible',
  'Jenkins', 'GitHub Actions', 'GitLab CI', 'Linux', 'Bash Scripting', 'Nginx', 'Prometheus', 'Grafana',
  'Git & GitHub', 'CI/CD Pipelines', 'Networking & DNS', 'TCP/IP', 'HTTP/HTTPS', 'Security & IAM',
  'NumPy', 'Pandas', 'Scikit-Learn', 'PyTorch', 'TensorFlow', 'Keras', 'NLP', 'Computer Vision',
  'LLMs & Prompt Engineering', 'RAG Pipelines', 'LangChain', 'Vector Databases', 'Power BI', 'Tableau',
  'Data Structures', 'Algorithms', 'System Design', 'Microservices', 'Testing & QA', 'Playwright', 'Jest',
  'Wireshark', 'Nmap', 'Burp Suite', 'Metasploit', 'OWASP Top 10', 'SIEM', 'SOC Operations',
  'Verilog', 'SystemVerilog', 'FPGA', 'Embedded C', 'RTOS', 'MQTT', 'AutoCAD', 'Revit', 'STAAD.Pro',
  'MATLAB', 'SolidWorks', 'ANSYS', 'Flutter', 'React Native', 'Kotlin', 'Swift',
];

function stripMarkdownFences(text) {
  return String(text || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function normalizeCategory(category, fallbackText = '') {
  if (category && VALID_CATEGORIES.includes(category)) {
    return category;
  }
  const lower = `${category || ''} ${fallbackText}`.toLowerCase();
  for (const domain of DOMAIN_CATALOG) {
    if (domain.keywords.some((kw) => lower.includes(kw))) {
      return domain.category;
    }
  }
  return 'Software & IT';
}

function cleanStringArray(arr, max = 12) {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    const val = String(item || '').trim();
    if (!val || val.length > 80) continue;
    const key = val.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(val);
    }
    if (out.length >= max) break;
  }
  return out;
}

function normalizeSteps(steps, fallbackTitle) {
  if (!Array.isArray(steps) || steps.length === 0) return [];
  return steps
    .map((step, idx) => {
      const topics = Array.isArray(step?.topics)
        ? step.topics
            .map((t) => {
              if (typeof t === 'string') {
                return { name: t.trim(), level: 'core', description: '' };
              }
              const name = String(t?.name || t?.title || '').trim();
              if (!name) return null;
              const rawLevel = String(t?.level || 'core').toLowerCase();
              const level = ['core', 'recommended', 'optional'].includes(rawLevel)
                ? rawLevel
                : 'core';
              return {
                name,
                level,
                description: String(t?.description || '').trim(),
              };
            })
            .filter(Boolean)
        : [];

      const title = String(step?.title || `Stage ${idx + 1}: ${fallbackTitle}`).trim();
      if (!title && topics.length === 0) return null;

      return {
        stepNumber: Number(step?.stepNumber) || idx + 1,
        title,
        duration: String(step?.duration || `Phase ${idx + 1}`).trim(),
        description: String(step?.description || '').trim(),
        topics,
      };
    })
    .filter(Boolean);
}

function normalizeGeneratedRoadmap(raw, { hintTitle, hintCategory, fileName, analysisMode, extractedTextPreview }) {
  const titleCandidate = String(raw?.title || hintTitle || '').trim();
  const cleanedFileTitle = fileName
    ? fileName
        .replace(/\.[^.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b(roadmap|diagram|chart|image|img|final|v\d+)\b/gi, '')
        .trim()
    : '';

  const title = titleCandidate || cleanedFileTitle || 'Custom Engineering Roadmap';
  const category = normalizeCategory(raw?.category || hintCategory, `${title} ${extractedTextPreview || ''}`);

  const primarySkills = cleanStringArray(raw?.primarySkills, 10);
  const secondarySkills = cleanStringArray(raw?.secondarySkills, 8);
  const toolsAndFrameworks = cleanStringArray(raw?.toolsAndFrameworks, 10);
  const topRecruiters = cleanStringArray(raw?.topRecruiters, 6);
  const recommendedCoursesInCollege = cleanStringArray(raw?.recommendedCoursesInCollege, 6);

  const projectIdeas = Array.isArray(raw?.projectIdeas)
    ? raw.projectIdeas
        .map((p) => ({
          title: String(p?.title || '').trim(),
          difficulty: ['Beginner', 'Intermediate', 'Advanced'].includes(p?.difficulty)
            ? p.difficulty
            : 'Intermediate',
          description: String(p?.description || '').trim(),
        }))
        .filter((p) => p.title)
        .slice(0, 4)
    : [];

  let roadmapSteps = normalizeSteps(raw?.roadmapSteps, title);
  if (roadmapSteps.length === 0 && (primarySkills.length > 0 || toolsAndFrameworks.length > 0)) {
    roadmapSteps = buildStepsFromLists(title, primarySkills, toolsAndFrameworks, secondarySkills);
  }

  return {
    title,
    category,
    summary:
      String(raw?.summary || '').trim() ||
      `Structured step-by-step learning and career roadmap generated from the ${title} diagram.`,
    primarySkills: primarySkills.length > 0 ? primarySkills : ['Core Fundamentals', 'Problem Solving', 'System Architecture'],
    secondarySkills,
    toolsAndFrameworks,
    topRecruiters: topRecruiters.length > 0 ? topRecruiters : ['Product Tech Companies', 'Cloud & SaaS Leaders', 'Global MNCs'],
    recommendedCoursesInCollege,
    projectIdeas,
    roadmapSteps,
    analysisMode,
    extractedTextPreview: extractedTextPreview || '',
  };
}

function buildStepsFromLists(title, primarySkills, tools, secondarySkills) {
  const steps = [];
  const foundations = primarySkills.slice(0, 4);
  const core = primarySkills.slice(4, 8);
  const tooling = tools.slice(0, 5);
  const advanced = secondarySkills.length > 0 ? secondarySkills.slice(0, 4) : tools.slice(5, 9);

  if (foundations.length > 0) {
    steps.push({
      stepNumber: steps.length + 1,
      title: 'Foundations & Prerequisites',
      duration: 'Weeks 1–3',
      description: `Build essential fundamentals required before diving deep into ${title}.`,
      topics: foundations.map((name) => ({ name, level: 'core', description: 'Essential foundation concept' })),
    });
  }
  if (core.length > 0) {
    steps.push({
      stepNumber: steps.length + 1,
      title: 'Core Domain Competencies',
      duration: 'Weeks 4–7',
      description: `Master the primary concepts and architectural patterns of ${title}.`,
      topics: core.map((name) => ({ name, level: 'core', description: 'Core technical skill' })),
    });
  }
  if (tooling.length > 0) {
    steps.push({
      stepNumber: steps.length + 1,
      title: 'Tools, Frameworks & Ecosystem',
      duration: 'Weeks 8–11',
      description: 'Get hands-on experience with industry-standard tools and frameworks from the roadmap.',
      topics: tooling.map((name, i) => ({
        name,
        level: i < 3 ? 'core' : 'recommended',
        description: 'Practical industry tool/framework',
      })),
    });
  }
  if (advanced.length > 0) {
    steps.push({
      stepNumber: steps.length + 1,
      title: 'Specialization & Production Readiness',
      duration: 'Weeks 12–16',
      description: 'Explore advanced topics, deployment workflows, and real-world projects.',
      topics: advanced.map((name) => ({
        name,
        level: 'recommended',
        description: 'Advanced specialization & portfolio prep',
      })),
    });
  }
  steps.push({
    stepNumber: steps.length + 1,
    title: 'Capstone Projects & Placement Prep',
    duration: 'Ongoing',
    description: `Apply ${title} concepts in end-to-end projects and prepare for technical interviews.`,
    topics: [
      { name: 'End-to-End Capstone Project', level: 'core', description: 'Deploy a portfolio-ready project' },
      { name: 'System Design & Best Practices', level: 'recommended', description: 'Scalability, testing, and documentation' },
      { name: 'Mock Interviews & Resume Review', level: 'optional', description: 'Target top campus recruiters' },
    ],
  });

  return steps;
}

function detectImageMimeType(buffer, providedMime, fileName) {
  if (buffer && Buffer.isBuffer(buffer) && buffer.length >= 12) {
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
      return 'image/png';
    }
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return 'image/jpeg';
    }
    if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
      return 'image/webp';
    }
    if (buffer.subarray(0, 4).toString('ascii') === 'GIF8') {
      return 'image/gif';
    }
  }
  if (providedMime && /^image\/(png|jpeg|jpg|webp|gif)$/i.test(providedMime)) {
    return providedMime.toLowerCase() === 'image/jpg' ? 'image/jpeg' : providedMime.toLowerCase();
  }
  const ext = String(fileName || '').split('.').pop()?.toLowerCase();
  if (ext === 'webp') return 'image/webp';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'gif') return 'image/gif';
  return 'image/png';
}

export async function resolveImageInput({ imageBase64, mimeType, imageUrl, fileBuffer, fileName }) {
  if (fileBuffer && Buffer.isBuffer(fileBuffer)) {
    return {
      buffer: fileBuffer,
      base64: fileBuffer.toString('base64'),
      mimeType: detectImageMimeType(fileBuffer, mimeType, fileName),
    };
  }

  if (imageBase64 && typeof imageBase64 === 'string') {
    const dataUrlMatch = imageBase64.match(/^data:([^;]+);base64,(.+)$/s);
    const rawMime = dataUrlMatch ? dataUrlMatch[1] : mimeType;
    const cleanBase64 = (dataUrlMatch ? dataUrlMatch[2] : imageBase64).replace(/\s+/g, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    return {
      buffer,
      base64: cleanBase64,
      mimeType: detectImageMimeType(buffer, rawMime, fileName),
    };
  }

  if (imageUrl && /^https?:\/\//i.test(imageUrl)) {
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Could not fetch roadmap image from URL (status ${response.status})`);
    }
    const contentType = response.headers.get('content-type')?.split(';')[0]?.trim();
    const arrayBuf = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    return {
      buffer,
      base64: buffer.toString('base64'),
      mimeType: detectImageMimeType(buffer, contentType, imageUrl),
    };
  }

  throw new Error('Please upload an image file or provide a valid image URL.');
}

const VISION_PROMPT = `You are an expert engineering curriculum & career roadmap architect.
Analyze the uploaded career/learning roadmap diagram image carefully and extract ALL stages, nodes, technologies, skills, and learning paths visible in the image.

Return ONLY valid JSON with this exact structure (no markdown):
{
  "title": "Concise role or roadmap title (e.g. Cloud & DevOps Engineer, Frontend Developer)",
  "category": "Must be exactly one of: Software & IT | AI & Data | Cyber & Cloud | Hardware & Core | Civil & Structural | Government & Higher Studies",
  "summary": "2 clear sentences summarizing what this roadmap teaches and the career path.",
  "primarySkills": ["6 to 10 core skills visible in the diagram"],
  "secondarySkills": ["3 to 6 complementary or advanced skills from the diagram"],
  "toolsAndFrameworks": ["4 to 8 specific tools, frameworks, or platforms shown in the diagram"],
  "topRecruiters": ["4 to 6 companies that hire for this role"],
  "recommendedCoursesInCollege": ["3 to 5 B.Tech/engineering subjects connected to this roadmap"],
  "projectIdeas": [
    {
      "title": "Resume-worthy project title",
      "difficulty": "Beginner or Intermediate or Advanced",
      "description": "1-2 sentence project scope"
    }
  ],
  "roadmapSteps": [
    {
      "stepNumber": 1,
      "title": "Stage/Phase title from the diagram flow",
      "duration": "Estimated timeframe (e.g. Weeks 1-2)",
      "description": "Concise summary of this stage",
      "topics": [
        {
          "name": "Exact topic/node name from the image",
          "level": "core or recommended or optional",
          "description": "Brief 1-line explanation of what to learn"
        }
      ]
    }
  ]
}

Order roadmapSteps logically following the flow in the image (from fundamentals at top/start to advanced/deployment at bottom/end). Include 4 to 8 roadmapSteps.`;

function buildRealtimeRoadmapPrompt({ topic, category, experienceLevel, focusArea }) {
  const year = new Date().getFullYear();
  return `You are a senior industry curriculum architect building an up-to-date ${year} real-time skills career roadmap.
Generate a comprehensive, modern, industry-accurate learning roadmap for:
- Target Role / Topic: "${topic}"
${category ? `- Preferred Category: "${category}"` : ''}
${experienceLevel ? `- Target Level: "${experienceLevel}"` : '- Target Level: "Engineering Student to Job-Ready Engineer"'}
${focusArea ? `- Specific Focus / Goal: "${focusArea}"` : ''}

Focus on REAL-TIME ${year} industry-demanded skills, current tooling, modern frameworks, cloud/AI workflows, testing, and production engineering practices.

Return ONLY valid JSON with this exact structure (no markdown):
{
  "title": "Concise Role / Roadmap Title",
  "category": "Must be exactly one of: Software & IT | AI & Data | Cyber & Cloud | Hardware & Core | Civil & Structural | Government & Higher Studies",
  "summary": "2 clear sentences explaining this career path and current industry expectations.",
  "primarySkills": ["6 to 10 must-have real-time core skills"],
  "secondarySkills": ["4 to 6 complementary or emerging skills"],
  "toolsAndFrameworks": ["5 to 8 current industry tools, frameworks, and platforms"],
  "topRecruiters": ["4 to 6 top companies hiring for this role"],
  "recommendedCoursesInCollege": ["3 to 5 B.Tech/engineering subjects connected to this track"],
  "projectIdeas": [
    {
      "title": "Resume-worthy capstone project title",
      "difficulty": "Beginner or Intermediate or Advanced",
      "description": "1-2 sentence real-world project scope"
    }
  ],
  "roadmapSteps": [
    {
      "stepNumber": 1,
      "title": "Stage/Milestone title",
      "duration": "Estimated timeframe (e.g. Weeks 1-3)",
      "description": "Concise summary of this stage",
      "topics": [
        {
          "name": "Specific real-time skill or technology",
          "level": "core or recommended or optional",
          "description": "Brief 1-line explanation of what to learn and why it matters today"
        }
      ]
    }
  ]
}

Include 5 to 7 ordered roadmapSteps from fundamentals to production & interview readiness, each with 4 to 6 specific topics.`;
}

function inferProviderFromKey(apiKey) {
  if (!apiKey || typeof apiKey !== 'string') return null;
  const k = apiKey.trim();
  if (k.startsWith('AIza')) return 'gemini';
  if (k.startsWith('gsk_')) return 'groq';
  if (k.startsWith('sk-or-')) return 'openrouter';
  if (k.startsWith('sk-')) return 'openai';
  return null;
}

const PROVIDER_CONFIGS = {
  gemini: {
    envKey: 'GEMINI_API_KEY',
    textModel: () => process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    visionModel: () => process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  },
  groq: {
    envKey: 'GROQ_API_KEY',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    textModel: () => process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
    visionModel: () => process.env.GROQ_VISION_MODEL || 'meta-llama/llama-4-scout-17b-16e-instruct',
    supportsResponseFormat: true,
  },
  openai: {
    envKey: 'OPENAI_API_KEY',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    textModel: () => process.env.OPENAI_MODEL || 'gpt-4o-mini',
    visionModel: () => process.env.OPENAI_MODEL || 'gpt-4o-mini',
    supportsResponseFormat: true,
  },
  openrouter: {
    envKey: 'OPENROUTER_API_KEY',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    textModel: () => process.env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-001',
    visionModel: () => process.env.OPENROUTER_VISION_MODEL || 'google/gemini-2.0-flash-001',
    supportsResponseFormat: false,
  },
};

export function getAiStatus() {
  refreshEnvIfNeeded();
  const providers = {
    gemini: Boolean(process.env.GEMINI_API_KEY),
    groq: Boolean(process.env.GROQ_API_KEY),
    openai: Boolean(process.env.OPENAI_API_KEY),
    openrouter: Boolean(process.env.OPENROUTER_API_KEY),
  };
  const activeProvider = Object.keys(providers).find((p) => providers[p]) || null;
  return {
    providers,
    hasAnyKey: Boolean(activeProvider),
    activeProvider,
  };
}

function buildProviderCandidates({ provider, apiKey }) {
  refreshEnvIfNeeded();
  const candidates = [];
  const cleanKey = apiKey ? String(apiKey).trim() : '';
  const requested = provider && provider !== 'auto' ? String(provider).toLowerCase() : null;

  if (cleanKey) {
    const inferred = requested || inferProviderFromKey(cleanKey) || 'gemini';
    candidates.push({ name: inferred, key: cleanKey });
  }

  const order = requested
    ? [requested, ...Object.keys(PROVIDER_CONFIGS).filter((p) => p !== requested)]
    : ['gemini', 'groq', 'openai', 'openrouter'];

  for (const name of order) {
    const cfg = PROVIDER_CONFIGS[name];
    if (!cfg) continue;
    const envVal = process.env[cfg.envKey];
    if (envVal && !candidates.some((c) => c.name === name && c.key === envVal)) {
      candidates.push({ name, key: envVal });
    }
  }
  return candidates;
}

async function callGeminiModel({ apiKey, prompt, base64, mimeType }) {
  const cfg = PROVIDER_CONFIGS.gemini;
  const model = base64 ? cfg.visionModel() : cfg.textModel();
  const parts = [{ text: prompt }];
  if (base64) {
    parts.push({
      inline_data: {
        mime_type: mimeType || 'image/png',
        data: base64,
      },
    });
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const buildBody = (includeThinkingConfig) =>
    JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.25,
        responseMimeType: 'application/json',
        ...(includeThinkingConfig && model.includes('2.5')
          ? { thinkingConfig: { thinkingBudget: 0 } }
          : {}),
      },
    });

  let res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: buildBody(true),
  });

  // Retry once without thinkingConfig if the selected Gemini model rejects it
  if (!res.ok && res.status === 400 && model.includes('2.5')) {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: buildBody(false),
    });
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Gemini error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Gemini returned an empty response');
  }

  return JSON.parse(stripMarkdownFences(rawText));
}

async function callOpenAICompatibleModel({ providerName, apiKey, prompt, base64, mimeType }) {
  const cfg = PROVIDER_CONFIGS[providerName];
  if (!cfg) throw new Error(`Unsupported provider: ${providerName}`);

  const model = base64 ? cfg.visionModel() : cfg.textModel();
  const content = base64
    ? [
        { type: 'text', text: prompt },
        { type: 'image_url', image_url: { url: `data:${mimeType || 'image/png'};base64,${base64}` } },
      ]
    : prompt;

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
  };
  if (providerName === 'openrouter') {
    headers['HTTP-Referer'] = process.env.CLIENT_URL || 'http://localhost:8080';
    headers['X-Title'] = 'Amrita Sai Study Hub';
  }

  const payload = {
    model,
    temperature: 0.25,
    messages: [{ role: 'user', content }],
  };
  if (cfg.supportsResponseFormat) {
    payload.response_format = { type: 'json_object' };
  }

  const res = await fetch(cfg.endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`${providerName} error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const rawText = data?.choices?.[0]?.message?.content;
  if (!rawText) {
    throw new Error(`${providerName} returned an empty response`);
  }

  return JSON.parse(stripMarkdownFences(rawText));
}

async function invokeAiProvider({ provider, apiKey, prompt, base64, mimeType }) {
  const candidates = buildProviderCandidates({ provider, apiKey });
  const errors = [];

  for (const candidate of candidates) {
    try {
      const parsed =
        candidate.name === 'gemini'
          ? await callGeminiModel({ apiKey: candidate.key, prompt, base64, mimeType })
          : await callOpenAICompatibleModel({
              providerName: candidate.name,
              apiKey: candidate.key,
              prompt,
              base64,
              mimeType,
            });
      if (parsed) {
        return { parsed, providerUsed: candidate.name };
      }
    } catch (err) {
      console.warn(`[roadmapAnalyzer] ${candidate.name} failed:`, err.message);
      errors.push(`${candidate.name}: ${err.message}`);
    }
  }

  return { parsed: null, providerUsed: null, errors };
}

function parseOcrTextToRoadmap(rawText, { hintTitle, hintCategory, fileName }) {
  const combinedText = `${hintTitle || ''} ${fileName || ''} ${rawText || ''}`.trim();
  const lower = combinedText.toLowerCase();

  // Score domains to infer best category & fallback metadata
  let bestDomain = DOMAIN_CATALOG[0];
  let bestScore = -1;
  for (const domain of DOMAIN_CATALOG) {
    const score = domain.keywords.reduce((acc, kw) => (lower.includes(kw) ? acc + 1 : acc), 0);
    if (score > bestScore) {
      bestScore = score;
      bestDomain = domain;
    }
  }

  // Extract recognized tech skills from OCR text
  const matchedKnownSkills = KNOWN_SKILL_LABELS.filter((label) => {
    const key = label.toLowerCase().replace(/\s*\(.*?\)/g, '');
    if (key.length <= 2) {
      return new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(combinedText);
    }
    return lower.includes(key);
  });

  // Extract clean readable lines/phrases from OCR output (diagram node boxes)
  const rawLines = String(rawText || '')
    .split(/\r?\n|[|•·>→]+/)
    .map((line) => line.replace(/^[\d.\-*)\s]+/, '').replace(/[^\w\s.+/#&-]/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((line) => {
      if (line.length < 3 || line.length > 48) return false;
      const words = line.split(' ');
      if (words.length > 6) return false;
      // Filter noisy gibberish tokens lacking vowels or mostly symbols
      if (!/[a-zA-Z]{2,}/.test(line)) return false;
      return true;
    });

  const uniqueLines = cleanStringArray(rawLines, 24);

  // Merge matched known skills + clean OCR phrases
  let allDetectedTopics = cleanStringArray([...matchedKnownSkills, ...uniqueLines], 20);

  // If OCR yielded very few text labels (e.g. stylized/low-res graphic), enrich from matched domain keywords
  if (allDetectedTopics.length < 6 && bestScore > 0) {
    const domainSkills = KNOWN_SKILL_LABELS.filter((label) => {
      const lowerLabel = label.toLowerCase();
      return bestDomain.keywords.some((kw) => {
        if (kw.length <= 3) {
          return new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lowerLabel);
        }
        return lowerLabel.includes(kw);
      });
    });
    allDetectedTopics = cleanStringArray([...allDetectedTopics, ...domainSkills], 16);
  }

  const title =
    (hintTitle && hintTitle.trim()) ||
    (bestScore > 0 ? bestDomain.defaultTitle : '') ||
    (uniqueLines[0] && uniqueLines[0].length <= 35 ? `${uniqueLines[0]} Roadmap` : 'Career Learning Roadmap');

  const category = hintCategory && VALID_CATEGORIES.includes(hintCategory)
    ? hintCategory
    : bestDomain.category;

  const primarySkills = allDetectedTopics.slice(0, 8);
  const toolsAndFrameworks = cleanStringArray(
    allDetectedTopics.filter((t) =>
      KNOWN_SKILL_LABELS.some((k) => k.toLowerCase() === t.toLowerCase())
    ),
    8
  );
  const secondarySkills = allDetectedTopics.slice(8, 14);

  // Build ordered interactive roadmap steps from the OCR line sequence
  const chunkSize = Math.max(3, Math.ceil(allDetectedTopics.length / 4));
  const stageTemplates = [
    { title: 'Stage 1: Foundations & Core Basics', duration: 'Weeks 1–3', level: 'core' },
    { title: 'Stage 2: Core Skills & Architecture', duration: 'Weeks 4–7', level: 'core' },
    { title: 'Stage 3: Tools, Frameworks & Practice', duration: 'Weeks 8–11', level: 'recommended' },
    { title: 'Stage 4: Advanced Topics & Deployment', duration: 'Weeks 12–16', level: 'recommended' },
  ];

  const roadmapSteps = [];
  if (allDetectedTopics.length > 0) {
    for (let i = 0; i < 4; i++) {
      const slice = allDetectedTopics.slice(i * chunkSize, (i + 1) * chunkSize);
      if (slice.length === 0) break;
      const tpl = stageTemplates[i];
      roadmapSteps.push({
        stepNumber: roadmapSteps.length + 1,
        title: tpl.title,
        duration: tpl.duration,
        description: `Topics extracted from the uploaded ${title} diagram.`,
        topics: slice.map((name) => ({
          name,
          level: tpl.level,
          description: `Study & practice ${name} as part of ${title}.`,
        })),
      });
    }
  } else {
    roadmapSteps.push(...buildStepsFromLists(title, bestDomain.keywords.slice(0, 4), bestDomain.keywords.slice(4, 8), []));
  }

  return {
    title,
    category,
    summary: `Step-by-step ${title} roadmap generated from the uploaded diagram covering ${primarySkills.slice(0, 4).join(', ') || category}.`,
    primarySkills: primarySkills.length > 0 ? primarySkills : bestDomain.keywords.slice(0, 5),
    secondarySkills,
    toolsAndFrameworks: toolsAndFrameworks.length > 0 ? toolsAndFrameworks : primarySkills.slice(0, 5),
    topRecruiters: bestDomain.recruiters,
    recommendedCoursesInCollege: bestDomain.courses,
    projectIdeas: [
      {
        title: `${title} Starter Portfolio Project`,
        difficulty: 'Intermediate',
        description: `Build and deploy an industry-style project applying ${primarySkills.slice(0, 3).join(', ') || title}.`,
      },
    ],
    roadmapSteps,
  };
}

async function analyzeWithOCR({ buffer, hintTitle, hintCategory, fileName }) {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', 1, { cachePath: os.tmpdir() });
  try {
    const { data } = await worker.recognize(buffer);
    const extractedText = data?.text || '';
    const parsed = parseOcrTextToRoadmap(extractedText, { hintTitle, hintCategory, fileName });
    return {
      parsed,
      extractedTextPreview: extractedText.slice(0, 400).trim(),
    };
  } finally {
    await worker.terminate();
  }
}

export async function analyzeRoadmapImage({
  imageBase64,
  mimeType,
  imageUrl,
  fileBuffer,
  fileName,
  hintTitle,
  hintCategory,
  provider,
  apiKey,
}) {
  const resolved = await resolveImageInput({ imageBase64, mimeType, imageUrl, fileBuffer, fileName });

  const contextNote = [
    hintTitle ? `Admin-provided title hint: "${hintTitle}".` : '',
    hintCategory ? `Admin-provided category hint: "${hintCategory}".` : '',
  ]
    .filter(Boolean)
    .join(' ');
  const fullPrompt = contextNote ? `${VISION_PROMPT}\n\n${contextNote}` : VISION_PROMPT;

  // 1. Try configured AI Vision models (Gemini / Groq / OpenAI / OpenRouter)
  const aiResult = await invokeAiProvider({
    provider,
    apiKey,
    prompt: fullPrompt,
    base64: resolved.base64,
    mimeType: resolved.mimeType,
  });

  if (aiResult.parsed) {
    return normalizeGeneratedRoadmap(aiResult.parsed, {
      hintTitle,
      hintCategory,
      fileName,
      analysisMode: aiResult.providerUsed,
      extractedTextPreview: '',
    });
  }

  // If admin explicitly supplied an API key and it failed, surface the provider error clearly
  if (apiKey && aiResult.errors.length > 0) {
    throw new Error(aiResult.errors[0]);
  }

  // 2. Local OCR fallback using Tesseract.js
  try {
    const { parsed, extractedTextPreview } = await analyzeWithOCR({
      buffer: resolved.buffer,
      hintTitle,
      hintCategory,
      fileName,
    });
    return normalizeGeneratedRoadmap(parsed, {
      hintTitle,
      hintCategory,
      fileName,
      analysisMode: 'ocr',
      extractedTextPreview,
    });
  } catch (ocrErr) {
    console.warn('[roadmapAnalyzer] OCR fallback error:', ocrErr.message);
    const fallback = parseOcrTextToRoadmap('', { hintTitle, hintCategory, fileName });
    return normalizeGeneratedRoadmap(fallback, {
      hintTitle,
      hintCategory,
      fileName,
      analysisMode: 'template',
      extractedTextPreview: '',
    });
  }
}

export async function generateRealtimeRoadmap({
  topic,
  category,
  experienceLevel,
  focusArea,
  provider,
  apiKey,
}) {
  const cleanTopic = String(topic || '').trim();
  if (!cleanTopic) {
    throw new Error('Please provide a role or topic (e.g. "Full Stack Next.js Developer") to generate a roadmap.');
  }

  const prompt = buildRealtimeRoadmapPrompt({
    topic: cleanTopic,
    category,
    experienceLevel,
    focusArea,
  });

  const aiResult = await invokeAiProvider({
    provider,
    apiKey,
    prompt,
  });

  if (aiResult.parsed) {
    return normalizeGeneratedRoadmap(aiResult.parsed, {
      hintTitle: cleanTopic,
      hintCategory: category,
      fileName: '',
      analysisMode: aiResult.providerUsed,
      extractedTextPreview: '',
    });
  }

  // If an explicit API key was passed and failed, surface the exact API error
  if (apiKey && aiResult.errors.length > 0) {
    throw new Error(aiResult.errors[0]);
  }

  // Fallback structured real-time blueprint when no AI key is configured on server
  const fallback = parseOcrTextToRoadmap(`${cleanTopic} ${focusArea || ''}`, {
    hintTitle: cleanTopic,
    hintCategory: category,
    fileName: '',
  });
  return normalizeGeneratedRoadmap(fallback, {
    hintTitle: cleanTopic,
    hintCategory: category,
    fileName: '',
    analysisMode: 'curated-fallback',
    extractedTextPreview: '',
  });
}

async function fetchYouTubeOEmbed(youtubeUrl) {
  if (!youtubeUrl) return null;
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(youtubeUrl)}&format=json`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return {
      title: String(data.title || '').trim(),
      author: String(data.author_name || '').trim(),
    };
  } catch {
    return null;
  }
}

export async function generateCourseModulesFromVideo({
  youtubeUrl,
  title,
  description,
  level,
  provider,
  apiKey,
}) {
  const cleanUrl = String(youtubeUrl || '').trim();
  const cleanTitle = String(title || '').trim();
  if (!cleanUrl && !cleanTitle) {
    throw new Error('Please enter a YouTube URL or Course Title first.');
  }

  const meta = cleanUrl ? await fetchYouTubeOEmbed(cleanUrl) : null;
  const resolvedTitle = cleanTitle || meta?.title || 'Video Course';
  const resolvedAuthor = meta?.author || '';

  const prompt = [
    'You are an expert curriculum designer. Generate a structured list of learning modules for a video course.',
    `Course / Video Title: ${resolvedTitle}`,
    resolvedAuthor ? `YouTube Channel / Instructor: ${resolvedAuthor}` : '',
    cleanUrl ? `Video URL: ${cleanUrl}` : '',
    level ? `Course Level: ${level}` : '',
    description ? `Additional Context: ${description}` : '',
    '',
    'Return ONLY valid JSON with this exact shape:',
    '{',
    '  "title": "Concise course title",',
    '  "description": "1-2 sentence course summary",',
    '  "topics": ["Module 1: ...", "Module 2: ...", "Module 3: ...", "Module 4: ...", "Module 5: ...", "Module 6: ..."]',
    '}',
    'Include 6 to 8 clear, progressive, beginner-to-practical module names in "topics".',
  ]
    .filter(Boolean)
    .join('\n');

  const aiResult = await invokeAiProvider({
    provider,
    apiKey,
    prompt,
  });

  if (aiResult.parsed && Array.isArray(aiResult.parsed.topics) && aiResult.parsed.topics.length > 0) {
    return {
      title: String(aiResult.parsed.title || resolvedTitle).trim(),
      provider: resolvedAuthor,
      description: String(aiResult.parsed.description || description || '').trim(),
      topics: aiResult.parsed.topics.map((t) => String(t).trim()).filter(Boolean).slice(0, 10),
      mode: aiResult.providerUsed,
    };
  }

  // Fallback structured modules when no AI key is configured
  const fallback = parseOcrTextToRoadmap(`${resolvedTitle} ${description || ''}`, {
    hintTitle: resolvedTitle,
    fileName: '',
  });
  const fallbackTopics = (fallback.steps || [])
    .flatMap((step) => [step.title, ...(step.skills || []).slice(0, 2)])
    .filter(Boolean)
    .slice(0, 8);

  return {
    title: resolvedTitle,
    provider: resolvedAuthor,
    description:
      description ||
      fallback.summary ||
      `${resolvedTitle} step-by-step video course covering fundamentals to hands-on practice.`,
    topics:
      fallbackTopics.length > 0
        ? fallbackTopics
        : [
            '1. Introduction & Setup',
            '2. Core Concepts & Fundamentals',
            '3. Guided Hands-On Examples',
            '4. Intermediate Techniques',
            '5. Real-World Project Practice',
            '6. Best Practices & Review',
          ],
    mode: 'smart-fallback',
  };
}
