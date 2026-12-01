import { invokeAiProvider, parseOcrTextToRoadmap } from './roadmapAnalyzer.js';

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

  if (
    aiResult.parsed &&
    Array.isArray(aiResult.parsed.topics) &&
    aiResult.parsed.topics.length > 0
  ) {
    return {
      title: String(aiResult.parsed.title || resolvedTitle).trim(),
      provider: resolvedAuthor,
      description: String(aiResult.parsed.description || description || '').trim(),
      topics: aiResult.parsed.topics
        .map((t) => String(t).trim())
        .filter(Boolean)
        .slice(0, 10),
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
