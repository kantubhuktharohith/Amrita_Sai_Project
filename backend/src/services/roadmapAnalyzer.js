import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const MAX_REMOTE_IMAGE_BYTES = 5 * 1024 * 1024;
const REMOTE_FETCH_TIMEOUT_MS = 8000;

function isPrivateOrReservedIp(ip) {
  const normalized = String(ip || '').toLowerCase().trim();
  if (!normalized) return true;
  if (normalized.startsWith('::ffff:')) {
    return isPrivateOrReservedIp(normalized.slice(7));
  }
  const version = net.isIP(normalized);
  if (version === 4) {
    const parts = normalized.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (version === 6) {
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) return true;
    if (normalized.startsWith('ff')) return true;
    return false;
  }
  return true;
}

async function assertSafeRemoteImageUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid image URL.');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Only HTTPS image URLs are allowed.');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('Image URL host is not allowed.');
  }
  if (net.isIP(hostname) && isPrivateOrReservedIp(hostname)) {
    throw new Error('Image URL IP is not allowed.');
  }
  const addresses = await dns.lookup(hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some((entry) => isPrivateOrReservedIp(entry.address))) {
    throw new Error('Image URL resolves to a disallowed IP address.');
  }
  return parsed.toString();
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ENV_PATH = path.resolve(__dirname, '../../.env');

function refreshEnvIfNeeded() {
  if (!process.env.GEMINI_API_KEY && !process.env.GROQ_API_KEY) {
    dotenv.config({ path: BACKEND_ENV_PATH, override: true });
  }
}

function parseJsonFromModelText(rawText, providerLabel) {
  const cleaned = stripMarkdownFences(rawText);
  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    throw new Error(`${providerLabel} returned invalid JSON`);
  }
}

export const VALID_CATEGORIES = [
  'Software & IT',
  'AI & Data',
  'Cyber & Cloud',
  'Hardware & Core',
  'Civil & Structural',
  'Government & Higher Studies',
];

function stripMarkdownFences(text) {
  return String(text || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function normalizeCategory(category) {
  if (!category) return 'Software & IT';
  const match = VALID_CATEGORIES.find(
    (c) => c.toLowerCase() === String(category).trim().toLowerCase()
  );
  return match || 'Software & IT';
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

function normalizeGeneratedRoadmap(raw, { hintTitle, hintCategory, fileName, analysisMode }) {
  const titleCandidate = String(raw?.title || hintTitle || '').trim();
  const cleanedFileTitle = fileName
    ? fileName
        .replace(/\.[^.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b(roadmap|diagram|chart|image|img|final|v\d+)\b/gi, '')
        .trim()
    : '';

  const title = titleCandidate || cleanedFileTitle || 'Custom Engineering Roadmap';
  const category = normalizeCategory(raw?.category || hintCategory);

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

  const roadmapSteps = normalizeSteps(raw?.roadmapSteps, title);

  return {
    title,
    category,
    summary: String(raw?.summary || '').trim(),
    primarySkills,
    secondarySkills,
    toolsAndFrameworks,
    topRecruiters,
    recommendedCoursesInCollege,
    projectIdeas,
    roadmapSteps,
    analysisMode,
  };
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

  if (imageUrl && typeof imageUrl === 'string') {
    const safeUrl = await assertSafeRemoteImageUrl(imageUrl.trim());
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REMOTE_FETCH_TIMEOUT_MS);
    let response;
    try {
      response = await fetch(safeUrl, {
        signal: controller.signal,
        redirect: 'error',
      });
    } finally {
      clearTimeout(timeoutId);
    }
    if (!response.ok) {
      throw new Error(`Could not fetch roadmap image from URL (status ${response.status})`);
    }
    const contentLength = Number(response.headers.get('content-length') || 0);
    if (contentLength > MAX_REMOTE_IMAGE_BYTES) {
      throw new Error('Remote image exceeds the maximum allowed size.');
    }
    const contentType = response.headers.get('content-type')?.split(';')[0]?.trim();
    if (contentType && !contentType.toLowerCase().startsWith('image/')) {
      throw new Error('Remote URL did not return an image.');
    }
    const arrayBuf = await response.arrayBuffer();
    if (arrayBuf.byteLength > MAX_REMOTE_IMAGE_BYTES) {
      throw new Error('Remote image exceeds the maximum allowed size.');
    }
    const buffer = Buffer.from(arrayBuf);
    return {
      buffer,
      base64: buffer.toString('base64'),
      mimeType: detectImageMimeType(buffer, contentType, safeUrl),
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

export function getAiStatus() {
  refreshEnvIfNeeded();
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasGroq = Boolean(process.env.GROQ_API_KEY);
  return {
    providers: { gemini: hasGemini, groq: hasGroq },
    hasAnyKey: hasGemini || hasGroq,
    activeProvider: hasGemini ? 'gemini' : hasGroq ? 'groq' : null,
  };
}

async function callGeminiModel({ apiKey, prompt, base64, mimeType }) {
  const primaryModel = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const candidateModels = Array.from(
    new Set([primaryModel, 'gemini-2.5-flash-lite', 'gemini-2.0-flash'])
  );
  const parts = [{ text: prompt }];
  if (base64) {
    parts.push({
      inline_data: {
        mime_type: mimeType || 'image/png',
        data: base64,
      },
    });
  }

  const buildBody = (model, includeThinkingConfig) =>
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

  let lastError = null;

  for (const model of candidateModels) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      let res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: buildBody(model, true),
      });

      // Retry once without thinkingConfig if the selected Gemini model rejects it
      if (!res.ok && res.status === 400 && model.includes('2.5')) {
        res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: buildBody(model, false),
        });
      }

      if (res.ok) {
        const data = await res.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) {
          lastError = new Error('Gemini returned an empty response');
          break;
        }

        try {
          return parseJsonFromModelText(rawText, 'Gemini');
        } catch (err) {
          lastError = err;
          break;
        }
      }

      const errText = await res.text().catch(() => res.statusText);
      lastError = new Error(`Gemini error (${res.status}): ${errText}`);

      // Retry briefly on transient overload/rate-limit, then fall back to next model
      if ((res.status === 503 || res.status === 429 || res.status >= 500) && attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        continue;
      }
      break;
    }
  }

  throw lastError || new Error('Gemini request failed');
}

async function callGroqModel({ apiKey, prompt, base64, mimeType }) {
  const isVision = Boolean(base64);
  const candidateModels = isVision
    ? Array.from(
        new Set([
          process.env.GROQ_VISION_MODEL || 'meta-llama/llama-4-scout-17b-16e-instruct',
          'meta-llama/llama-4-maverick-17b-128e-instruct',
        ])
      )
    : Array.from(
        new Set([
          process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
          'llama-3.1-8b-instant',
        ])
      );

  const userContent = isVision
    ? [
        { type: 'text', text: prompt },
        {
          type: 'image_url',
          image_url: {
            url: `data:${mimeType || 'image/png'};base64,${base64}`,
          },
        },
      ]
    : prompt;

  const endpoint = 'https://api.groq.com/openai/v1/chat/completions';
  let lastError = null;

  for (const model of candidateModels) {
    const buildBody = (useJsonMode) =>
      JSON.stringify({
        model,
        temperature: 0.25,
        messages: [
          {
            role: 'system',
            content: 'You are a helpful AI assistant. Return ONLY valid JSON with no markdown fences or extra text.',
          },
          {
            role: 'user',
            content: userContent,
          },
        ],
        ...(useJsonMode ? { response_format: { type: 'json_object' } } : {}),
      });

    for (let attempt = 0; attempt < 2; attempt += 1) {
      let res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: buildBody(true),
      });

      // Retry once without response_format if the model rejects json_object mode
      if (!res.ok && res.status === 400) {
        res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: buildBody(false),
        });
      }

      if (res.ok) {
        const data = await res.json();
        const rawText = data?.choices?.[0]?.message?.content;
        if (!rawText) {
          lastError = new Error('Groq returned an empty response');
          break;
        }
        try {
          return parseJsonFromModelText(rawText, 'Groq');
        } catch (err) {
          lastError = err;
          break;
        }
      }

      const errText = await res.text().catch(() => res.statusText);
      lastError = new Error(`Groq error (${res.status}): ${errText}`);

      if ((res.status === 503 || res.status === 429 || res.status >= 500) && attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        continue;
      }
      break;
    }
  }

  throw lastError || new Error('Groq request failed');
}

export async function invokeAiProvider({ apiKey, groqApiKey, prompt, base64, mimeType }) {
  refreshEnvIfNeeded();

  const geminiKeys = Array.from(
    new Set(
      [
        apiKey ? String(apiKey).trim() : '',
        process.env.GEMINI_API_KEY ? String(process.env.GEMINI_API_KEY).trim() : '',
      ].filter(Boolean)
    )
  );

  const groqKeys = Array.from(
    new Set(
      [
        groqApiKey ? String(groqApiKey).trim() : '',
        process.env.GROQ_API_KEY ? String(process.env.GROQ_API_KEY).trim() : '',
      ].filter(Boolean)
    )
  );

  if (geminiKeys.length === 0 && groqKeys.length === 0) {
    return {
      parsed: null,
      providerUsed: null,
      errors: ['No AI API key configured (set GEMINI_API_KEY and/or GROQ_API_KEY).'],
    };
  }

  const errors = [];

  for (let i = 0; i < geminiKeys.length; i += 1) {
    try {
      const parsed = await callGeminiModel({ apiKey: geminiKeys[i], prompt, base64, mimeType });
      if (parsed) {
        return { parsed, providerUsed: 'gemini' };
      }
      errors.push(`gemini[${i}]: empty response`);
    } catch (err) {
      console.warn(`[roadmapAnalyzer] gemini${i > 0 ? ' (fallback)' : ''} failed:`, err.message);
      errors.push(`gemini: ${err.message}`);
    }
  }

  for (let i = 0; i < groqKeys.length; i += 1) {
    try {
      if (geminiKeys.length > 0 && i === 0) {
        console.warn('[roadmapAnalyzer] falling back to Groq backup API...');
      }
      const parsed = await callGroqModel({ apiKey: groqKeys[i], prompt, base64, mimeType });
      if (parsed) {
        return { parsed, providerUsed: 'groq' };
      }
      errors.push(`groq[${i}]: empty response`);
    } catch (err) {
      console.warn(`[roadmapAnalyzer] groq${i > 0 ? ' (fallback)' : ''} failed:`, err.message);
      errors.push(`groq: ${err.message}`);
    }
  }

  return { parsed: null, providerUsed: null, errors };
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

  if (!aiResult.parsed) {
    throw new Error(
      aiResult.errors?.[0] || 'AI provider failed to analyze the roadmap image. Please check your API key.'
    );
  }

  return normalizeGeneratedRoadmap(aiResult.parsed, {
    hintTitle,
    hintCategory,
    fileName,
    analysisMode: aiResult.providerUsed,
  });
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

  if (!aiResult.parsed) {
    throw new Error(
      aiResult.errors?.[0] || 'AI provider failed to generate the roadmap. Please check your API key.'
    );
  }

  return normalizeGeneratedRoadmap(aiResult.parsed, {
    hintTitle: cleanTopic,
    hintCategory: category,
    fileName: '',
    analysisMode: aiResult.providerUsed,
  });
}
