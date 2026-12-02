import { invokeAiProvider } from './roadmapAnalyzer.js';

function cleanList(items, limit = 6) {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => String(item || '').trim())
    .filter(Boolean)
    .slice(0, limit);
}

function clampNumber(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

export async function startMockInterview({
  resumeText = '',
  imageBase64 = '',
  mimeType = '',
  targetRole = 'Software Engineer',
  interviewType = 'Mixed (Resume + Technical + HR)',
  difficulty = 'Intermediate',
  questionCount = 5,
}) {
  const cleanResume = String(resumeText || '').trim();
  const hasImage = Boolean(imageBase64);
  if (!cleanResume && !hasImage) {
    throw new Error('Please upload a resume or paste your resume text to start the interview.');
  }

  const count = clampNumber(questionCount, 3, 8, 5);
  const truncatedResume = cleanResume.slice(0, 12000);

  const prompt = `You are an expert technical interviewer conducting a realistic mock interview.
Analyze the candidate's resume ${hasImage ? '(provided as an image)' : ''} and generate ${count} tailored interview questions.

Target Role: ${targetRole}
Interview Type: ${interviewType}
Difficulty Level: ${difficulty}

${truncatedResume ? `Candidate Resume Text:\n"""\n${truncatedResume}\n"""` : ''}

Return ONLY valid JSON with this exact schema:
{
  "candidateSummary": {
    "name": "string (candidate name from resume, or 'Candidate')",
    "experienceLevel": "string (e.g. 'Fresher / Student', 'Intern', '1-2 Years')",
    "skills": ["top 5-8 technical skills found in resume"],
    "keyProjects": ["up to 3 notable project or experience titles from resume"],
    "summary": "2-sentence summary of the candidate profile"
  },
  "questions": [
    {
      "id": "q-1",
      "category": "Resume Deep Dive | Technical | System Design | Behavioral | HR",
      "topic": "short topic label (e.g. React State, Project X, SQL Indexing)",
      "question": "specific, clear interview question directly referencing the candidate's resume projects, skills, or target role",
      "hint": "concise 1-sentence hint on what a strong answer should cover"
    }
  ]
}

Rules:
- Generate exactly ${count} questions.
- At least half of the questions MUST directly reference specific projects, internships, certifications, or skills from the candidate's resume.
- Match the requested difficulty (${difficulty}) and interview type (${interviewType}).
- Keep questions conversational, realistic, and concise.`;

  const interviewApiKey = process.env.INTERVIEW_GEMINI_API_KEY?.trim() || undefined;
  const { parsed, providerUsed, errors } = await invokeAiProvider({
    provider: interviewApiKey ? 'gemini' : undefined,
    apiKey: interviewApiKey,
    prompt,
    base64: hasImage ? imageBase64 : undefined,
    mimeType: hasImage ? mimeType : undefined,
  });

  if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
    throw new Error(
      errors?.[0] || 'AI interview service is unavailable. Please verify your API key and try again.'
    );
  }

  const summary = parsed.candidateSummary || {};
  return {
    candidateSummary: {
      name: String(summary.name || 'Candidate').trim(),
      experienceLevel: String(summary.experienceLevel || 'Student / Fresher').trim(),
      skills: cleanList(summary.skills, 8),
      keyProjects: cleanList(summary.keyProjects, 4),
      summary: String(summary.summary || `Mock interview tailored for ${targetRole}.`).trim(),
    },
    questions: parsed.questions
      .slice(0, count)
      .map((q, idx) => ({
        id: String(q.id || `q-${idx + 1}`),
        category: String(q.category || 'Technical').trim(),
        topic: String(q.topic || 'Core').trim(),
        question: String(q.question || '').trim(),
        hint: String(q.hint || '').trim(),
      }))
      .filter((q) => q.question),
    providerUsed: providerUsed || 'ai',
  };
}

export async function evaluateMockAnswer({
  resumeText = '',
  targetRole = 'Software Engineer',
  interviewType = 'Mixed (Resume + Technical + HR)',
  question = '',
  answer = '',
  isFollowUp = false,
}) {
  const cleanAnswer = String(answer || '').trim();
  if (!cleanAnswer) {
    throw new Error('Please enter an answer before submitting.');
  }

  const prompt = `You are an expert interviewer evaluating a candidate's answer during a mock interview.

Target Role: ${targetRole}
Interview Type: ${interviewType}
Resume Context (excerpt):
"""
${String(resumeText || '').slice(0, 4000)}
"""

Interview Question:
"${question}"

Candidate's Answer:
"${cleanAnswer}"

Return ONLY valid JSON with this exact schema:
{
  "score": 8,
  "strengths": ["1-3 specific things the candidate did well"],
  "improvements": ["1-3 specific, actionable things missing or that could be stronger"],
  "feedback": "2-3 sentences of constructive, encouraging interviewer feedback",
  "sampleBetterAnswer": "A concise 3-5 sentence model answer tailored to their resume and role",
  "followUpQuestion": ${
    isFollowUp
      ? 'null'
      : '"1 concise, natural follow-up question probing deeper into a specific detail, edge case, or trade-off in the candidate\'s answer (or null if the answer already covered everything thoroughly)"'
  }
}

Rules:
- "score" must be an integer from 1 to 10.
- Be fair, specific to the answer given, and constructive.${
    isFollowUp
      ? '\n- Set "followUpQuestion" to null.'
      : '\n- If the answer is brief or mentions a specific technology/decision, ask a sharp follow-up question.'
  }`;

  const interviewApiKey = process.env.INTERVIEW_GEMINI_API_KEY?.trim() || undefined;
  const { parsed, providerUsed, errors } = await invokeAiProvider({
    provider: interviewApiKey ? 'gemini' : undefined,
    apiKey: interviewApiKey,
    prompt,
  });

  if (!parsed || typeof parsed.feedback !== 'string') {
    throw new Error(
      errors?.[0] || 'AI evaluation failed. Please verify your API key and try again.'
    );
  }

  const rawFollowUp =
    !isFollowUp && typeof parsed.followUpQuestion === 'string'
      ? parsed.followUpQuestion.trim()
      : '';

  return {
    score: clampNumber(Math.round(parsed.score), 1, 10, 7),
    strengths: cleanList(parsed.strengths, 3),
    improvements: cleanList(parsed.improvements, 3),
    feedback: String(parsed.feedback).trim(),
    sampleBetterAnswer: String(parsed.sampleBetterAnswer || '').trim(),
    followUpQuestion: rawFollowUp && rawFollowUp.toLowerCase() !== 'null' ? rawFollowUp : null,
    providerUsed: providerUsed || 'ai',
  };
}

export async function generateInterviewSummary({
  targetRole = 'Software Engineer',
  interviewType = 'Mixed (Resume + Technical + HR)',
  qaPairs = [],
}) {
  if (!Array.isArray(qaPairs) || qaPairs.length === 0) {
    throw new Error('No answered questions to summarize.');
  }

  const avgScore10 =
    qaPairs.reduce((acc, item) => acc + clampNumber(item.score, 0, 10, 0), 0) /
    qaPairs.length;
  const fallbackOverall = Math.round(avgScore10 * 10);

  const formattedQa = qaPairs
    .map(
      (item, idx) =>
        `Q${idx + 1} [${item.topic || 'General'}] (Score: ${item.score ?? 'N/A'}/10): ${item.question}\nAnswer: ${item.answer || '(Skipped)'}`
    )
    .join('\n\n');

  const prompt = `You are a senior hiring manager wrapping up a mock interview for a ${targetRole} (${interviewType}).

Session Transcript:
${formattedQa.slice(0, 10000)}

Return ONLY valid JSON with this exact schema:
{
  "overallScore": ${fallbackOverall},
  "readinessLevel": "Ready | Almost Ready | Needs Practice",
  "summary": "3-sentence overall assessment of the candidate's interview performance",
  "topStrengths": ["2-4 key strengths demonstrated"],
  "focusAreas": ["2-4 specific topics or habits to improve"],
  "recommendedNextSteps": ["2-4 concrete practice steps before the real interview"]
}`;

  const interviewApiKey = process.env.INTERVIEW_GEMINI_API_KEY?.trim() || undefined;
  const { parsed, providerUsed, errors } = await invokeAiProvider({
    provider: interviewApiKey ? 'gemini' : undefined,
    apiKey: interviewApiKey,
    prompt,
  });

  if (!parsed || typeof parsed.summary !== 'string') {
    throw new Error(
      errors?.[0] || 'AI summary generation failed. Please verify your API key and try again.'
    );
  }

  return {
    overallScore: clampNumber(Math.round(parsed.overallScore), 0, 100, fallbackOverall),
    readinessLevel: String(
      parsed.readinessLevel ||
        (fallbackOverall >= 75
          ? 'Ready'
          : fallbackOverall >= 55
            ? 'Almost Ready'
            : 'Needs Practice')
    ),
    summary: String(parsed.summary).trim(),
    topStrengths: cleanList(parsed.topStrengths, 4),
    focusAreas: cleanList(parsed.focusAreas, 4),
    recommendedNextSteps: cleanList(parsed.recommendedNextSteps, 4),
    providerUsed: providerUsed || 'ai',
  };
}
