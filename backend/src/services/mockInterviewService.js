import { invokeAiProvider } from "./roadmapAnalyzer.js";

const callInterviewAi = ({ prompt, base64, mimeType }) =>
  invokeAiProvider({
    apiKey: process.env.INTERVIEW_GEMINI_API_KEY?.trim() || undefined,
    groqApiKey: process.env.INTERVIEW_GROQ_API_KEY?.trim() || undefined,
    prompt,
    base64,
    mimeType,
  });

const cleanNullableStr = (val) => {
  const s = typeof val === "string" ? val.trim() : "";
  return s && s.toLowerCase() !== "null" ? s : null;
};

function cleanList(items, limit = 6) {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => String(item || "").trim())
    .filter(Boolean)
    .slice(0, limit);
}

function clampNumber(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function clampRounded(val, min, max, fallback) {
  return clampNumber(Math.round(val), min, max, fallback);
}

function buildFallbackChatTurn({
  targetRole,
  covered,
  maxTopics,
  skipRequested,
  lastInterviewerMsg,
  lastCandidateMsg,
}) {
  const isClosing = covered >= maxTopics;
  const fallbackQuestions = [
    `Thanks for sharing that. Can you walk me through a specific technical challenge you solved in one of your ${targetRole} projects and how you measured the outcome?`,
    `Good point. How would you design the data model and APIs for a high-traffic feature in a ${targetRole} system, and what bottlenecks would you watch for?`,
    `Got it. Tell me about a time you debugged a tricky production or integration issue—how did you isolate the root cause?`,
    `Makes sense. If you had to scale that solution to 10x more users, what caching, indexing, or architecture changes would you make first?`,
  ];
  const reply = isClosing
    ? `Thank you for walking me through your experience for the ${targetRole} role. We've covered our target topics—click "View Hiring Scorecard" whenever you're ready for your detailed feedback.`
    : fallbackQuestions[covered % fallbackQuestions.length];

  const evaluation =
    lastInterviewerMsg && lastCandidateMsg
      ? {
          question: lastInterviewerMsg.content,
          topic: lastInterviewerMsg.topic || "Technical Discussion",
          category: lastInterviewerMsg.category || "Technical",
          answer: skipRequested ? "(Skipped)" : lastCandidateMsg.content,
          score: skipRequested ? 0 : 7,
          strengths: skipRequested
            ? []
            : [
                "Communicated your approach clearly and stayed focused on the question.",
              ],
          improvements: skipRequested
            ? [
                "Try outlining your high-level thought process before moving on.",
              ]
            : [
                "Add concrete metrics, edge cases, or time/space complexity to strengthen your answer.",
              ],
          feedback: skipRequested
            ? "Question skipped; moving on to the next topic."
            : "Solid response. Backing up your explanation with specific trade-offs and metrics will make it even stronger.",
          sampleBetterAnswer: "",
        }
      : null;

  return {
    reply,
    turnType: isClosing ? "closing" : "next_question",
    category: "Technical",
    topic: isClosing ? "Wrap Up" : "Problem Solving",
    hint: isClosing
      ? null
      : "Structure your answer using Context, Action, Trade-offs, and Measurable Result.",
    shouldEnd: isClosing,
    evaluation,
    providerUsed: "fallback",
  };
}

const ROLE_KEYWORD_RULES = [
  {
    role: "AI / ML Engineer",
    keywords: [
      "machine learning",
      "deep learning",
      "pytorch",
      "tensorflow",
      "scikit-learn",
      "nlp",
      "llm",
      "computer vision",
      "neural network",
    ],
  },
  {
    role: "Data Analyst",
    keywords: [
      "power bi",
      "tableau",
      "excel",
      "data analysis",
      "sql",
      "pandas",
      "matplotlib",
      "statistics",
      "data visualization",
    ],
  },
  {
    role: "Full Stack Developer",
    keywords: [
      "mern",
      "full stack",
      "fullstack",
      "react",
      "node.js",
      "express",
      "mongodb",
      "next.js",
      "postgresql",
    ],
  },
  {
    role: "Frontend Developer",
    keywords: [
      "react",
      "vue",
      "angular",
      "tailwind",
      "html",
      "css",
      "javascript",
      "typescript",
      "ui/ux",
      "figma",
    ],
  },
  {
    role: "Backend Developer",
    keywords: [
      "node.js",
      "express",
      "django",
      "flask",
      "spring boot",
      "fastapi",
      "rest api",
      "graphql",
      "microservices",
      "sql",
    ],
  },
  {
    role: "Cloud / DevOps Engineer",
    keywords: [
      "aws",
      "azure",
      "gcp",
      "docker",
      "kubernetes",
      "ci/cd",
      "terraform",
      "jenkins",
      "linux",
      "devops",
    ],
  },
  {
    role: "Mobile App Developer",
    keywords: [
      "react native",
      "flutter",
      "android",
      "kotlin",
      "swift",
      "ios",
      "dart",
    ],
  },
  {
    role: "Cybersecurity Analyst",
    keywords: [
      "cybersecurity",
      "penetration testing",
      "kali",
      "wireshark",
      "siem",
      "owasp",
      "network security",
      "ethical hacking",
    ],
  },
  {
    role: "Embedded / Core Engineer",
    keywords: [
      "embedded",
      "arduino",
      "raspberry pi",
      "vhdl",
      "verilog",
      "stm32",
      "microcontroller",
      "iot",
      "c++",
      "rtos",
    ],
  },
];

function fallbackSuggestRoles(resumeText = "") {
  const lower = String(resumeText || "").toLowerCase();
  const scored = ROLE_KEYWORD_RULES.map((rule) => {
    const score = rule.keywords.reduce(
      (acc, kw) => (lower.includes(kw) ? acc + 1 : acc),
      0,
    );
    return { role: rule.role, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.role);

  const defaults = [
    "Software Engineer",
    "Full Stack Developer",
    "Backend Developer",
    "Data Analyst",
  ];
  const merged = [...new Set([...scored, ...defaults])].slice(0, 5);
  return {
    recommendedRoles: merged,
    primaryRole: merged[0],
  };
}

export async function suggestTargetRolesFromResume({
  resumeText = "",
  imageBase64 = "",
  mimeType = "",
}) {
  const cleanResume = String(resumeText || "").trim();
  const hasImage = Boolean(imageBase64);
  if (!cleanResume && !hasImage) {
    throw new Error("Please provide a resume to detect target roles.");
  }

  const truncatedResume = cleanResume.slice(0, 8000);
  const prompt = `You are a career advisor analyzing a candidate's resume ${hasImage ? "(provided as an image)" : ""}.
Based on their technical skills, projects, coursework, internships, and experience, suggest the 5 most suitable target job roles for a mock interview, ordered from best match to good alternatives.

${truncatedResume ? `Candidate Resume Text:\n"""\n${truncatedResume}\n"""` : ""}

Return ONLY valid JSON with this exact schema:
{
  "recommendedRoles": [
    "Best matching role title (e.g. Full Stack Developer)",
    "Second best role title",
    "Third best role title",
    "Fourth best role title",
    "Fifth best role title"
  ]
}

Rules:
- Return 4 to 6 concise, realistic industry job titles (2-4 words each).
- Order strictly by relevance to the resume, with the strongest match first.
- Do not include explanations or extra fields.`;

  try {
    const { parsed } = await callInterviewAi({
      prompt,
      base64: hasImage ? imageBase64 : undefined,
      mimeType: hasImage ? mimeType : undefined,
    });

    const roles = cleanList(parsed?.recommendedRoles, 6);
    if (roles.length > 0) {
      return {
        recommendedRoles: roles,
        primaryRole: roles[0],
      };
    }
  } catch (err) {
    console.warn(
      "AI role suggestion failed, using keyword fallback:",
      err.message,
    );
  }

  return fallbackSuggestRoles(cleanResume);
}

export async function startMockInterview({
  resumeText = "",
  imageBase64 = "",
  mimeType = "",
  targetRole = "Software Engineer",
  interviewType = "Mixed (Resume + Technical + HR)",
  difficulty = "Intermediate",
  questionCount = 5,
  interviewStyle = "live",
}) {
  const cleanResume = String(resumeText || "").trim();
  const hasImage = Boolean(imageBase64);
  if (!cleanResume && !hasImage) {
    throw new Error(
      "Please upload a resume or paste your resume text to start the interview.",
    );
  }

  const count = clampNumber(questionCount, 3, 8, 5);
  const truncatedResume = cleanResume.slice(0, 12000);
  const isLiveStyle = interviewStyle === "live";

  const prompt = `You are ${
    isLiveStyle
      ? "a Staff Software Engineer conducting a live technical interview"
      : "an expert technical interviewer conducting a realistic mock interview"
  }.
Analyze the candidate's resume ${hasImage ? "(provided as an image)" : ""} and generate ${count} tailored interview questions.

Target Role: ${targetRole}
Interview Type: ${interviewType}
Difficulty Level: ${difficulty}
${isLiveStyle ? "Interview Style: Live Technical Interview (focus on problem-solving clarity, algorithmic/system trade-offs, edge cases, Big-O complexity, and leadership/ownership)" : ""}

${truncatedResume ? `Candidate Resume Text:\n"""\n${truncatedResume}\n"""` : ""}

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
      "category": "Resume Deep Dive | Coding & DSA | Technical | System Design | Leadership & Behavioral | HR",
      "topic": "short topic label (e.g. Graph Traversal, React State, Distributed Cache, Ownership)",
      "question": "specific, clear interview question directly referencing the candidate's resume projects, skills, or target role",
      "hint": "concise 1-sentence hint on what a strong answer should cover"
    }
  ]
}

Rules:
- Generate exactly ${count} questions.
- At least half of the questions MUST directly reference specific projects, internships, certifications, or skills from the candidate's resume (or tailor coding/system design problems to their stack).
- ${isLiveStyle ? "For Coding & DSA or Full Loop rounds, include at least one realistic coding/algorithm problem with clear constraints where the candidate can write code in the live code editor and analyze time/space complexity." : ""}
- Match the requested difficulty (${difficulty}) and interview type (${interviewType}).
- Keep questions conversational, realistic, and concise.`;

  const { parsed, providerUsed, errors } = await callInterviewAi({
    prompt,
    base64: hasImage ? imageBase64 : undefined,
    mimeType: hasImage ? mimeType : undefined,
  });

  if (
    !parsed ||
    !Array.isArray(parsed.questions) ||
    parsed.questions.length === 0
  ) {
    throw new Error(
      errors?.[0] ||
        "AI interview service is unavailable. Please verify your API key and try again.",
    );
  }

  const summary = parsed.candidateSummary || {};
  return {
    candidateSummary: {
      name: String(summary.name || "Candidate").trim(),
      experienceLevel: String(
        summary.experienceLevel || "Student / Fresher",
      ).trim(),
      skills: cleanList(summary.skills, 8),
      keyProjects: cleanList(summary.keyProjects, 4),
      summary: String(
        summary.summary || `Mock interview tailored for ${targetRole}.`,
      ).trim(),
    },
    questions: parsed.questions
      .slice(0, count)
      .map((q, idx) => ({
        id: String(q.id || `q-${idx + 1}`),
        category: String(q.category || "Technical").trim(),
        topic: String(q.topic || "Core").trim(),
        question: String(q.question || "").trim(),
        hint: String(q.hint || "").trim(),
      }))
      .filter((q) => q.question),
    providerUsed: providerUsed || "ai",
  };
}

export async function evaluateMockAnswer({
  resumeText = "",
  targetRole = "Software Engineer",
  interviewType = "Mixed (Resume + Technical + HR)",
  question = "",
  answer = "",
  isFollowUp = false,
}) {
  const cleanAnswer = String(answer || "").trim();
  if (!cleanAnswer) {
    throw new Error("Please enter an answer before submitting.");
  }

  const prompt = `You are an expert interviewer evaluating a candidate's answer during a mock interview.

Target Role: ${targetRole}
Interview Type: ${interviewType}
Resume Context (excerpt):
"""
${String(resumeText || "").slice(0, 4000)}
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
      ? "null"
      : '"1 concise, natural follow-up question probing deeper into a specific detail, edge case, or trade-off in the candidate\'s answer (or null if the answer already covered everything thoroughly)"'
  }
}

Rules:
- "score" must be an integer from 1 to 10.
- Be fair, specific to the answer given, and constructive.${
    isFollowUp
      ? '\n- Set "followUpQuestion" to null.'
      : "\n- If the answer is brief or mentions a specific technology/decision, ask a sharp follow-up question."
  }`;

  const { parsed, providerUsed, errors } = await callInterviewAi({ prompt });

  if (!parsed || typeof parsed.feedback !== "string") {
    throw new Error(
      errors?.[0] ||
        "AI evaluation failed. Please verify your API key and try again.",
    );
  }

  return {
    score: clampRounded(parsed.score, 1, 10, 7),
    strengths: cleanList(parsed.strengths, 3),
    improvements: cleanList(parsed.improvements, 3),
    feedback: String(parsed.feedback).trim(),
    sampleBetterAnswer: String(parsed.sampleBetterAnswer || "").trim(),
    followUpQuestion: !isFollowUp
      ? cleanNullableStr(parsed.followUpQuestion)
      : null,
    providerUsed: providerUsed || "ai",
  };
}

export async function generateInterviewSummary({
  targetRole = "Software Engineer",
  interviewType = "Mixed (Resume + Technical + HR)",
  qaPairs = [],
  interviewStyle = "live",
}) {
  if (!Array.isArray(qaPairs) || qaPairs.length === 0) {
    throw new Error("No answered questions to summarize.");
  }

  const avgScore10 =
    qaPairs.reduce((acc, item) => acc + clampNumber(item.score, 0, 10, 0), 0) /
    qaPairs.length;
  const fallbackOverall = Math.round(avgScore10 * 10);
  const isLiveStyle = interviewStyle === "live";

  const formattedQa = qaPairs
    .map(
      (item, idx) =>
        `Q${idx + 1} [${item.topic || "General"}] (Score: ${item.score ?? "N/A"}/10): ${item.question}\nAnswer: ${item.answer || "(Skipped)"}`,
    )
    .join("\n\n");

  const prompt = `You are ${
    isLiveStyle ? "a Hiring Panel reviewer" : "a senior hiring manager"
  } wrapping up a mock interview for a ${targetRole} (${interviewType}).

Session Transcript:
${formattedQa.slice(0, 10000)}

Return ONLY valid JSON with this exact schema:
{
  "overallScore": ${fallbackOverall},
  "readinessLevel": "Ready | Almost Ready | Needs Practice",
  "hireSignal": "Strong Hire | Hire | Lean Hire | Lean No Hire",
  "rubricScores": {
    "problemSolving": 7,
    "codingAndTechnical": 7,
    "communication": 8,
    "leadershipAndOwnership": 8
  },
  "summary": "3-sentence overall assessment of the candidate's interview performance",
  "topStrengths": ["2-4 key strengths demonstrated"],
  "focusAreas": ["2-4 specific topics or habits to improve"],
  "recommendedNextSteps": ["2-4 concrete practice steps before the real interview"]
}

Rules:
- Each rubricScore must be an integer from 1 to 10.`;

  const { parsed, providerUsed, errors } = await callInterviewAi({ prompt });

  if (!parsed || typeof parsed.summary !== "string") {
    throw new Error(
      errors?.[0] ||
        "AI summary generation failed. Please verify your API key and try again.",
    );
  }

  const overallScore = clampRounded(
    parsed.overallScore,
    0,
    100,
    fallbackOverall,
  );
  const fallbackSignal =
    overallScore >= 85
      ? "Strong Hire"
      : overallScore >= 72
        ? "Hire"
        : overallScore >= 58
          ? "Lean Hire"
          : "Lean No Hire";
  const rubric = parsed.rubricScores || {};
  const fallbackRubric = clampRounded(overallScore / 10, 1, 10, 7);

  return {
    overallScore,
    readinessLevel: String(
      parsed.readinessLevel ||
        (overallScore >= 75
          ? "Ready"
          : overallScore >= 55
            ? "Almost Ready"
            : "Needs Practice"),
    ),
    hireSignal: String(parsed.hireSignal || fallbackSignal),
    rubricScores: {
      problemSolving: clampRounded(
        rubric.problemSolving,
        1,
        10,
        fallbackRubric,
      ),
      codingAndTechnical: clampRounded(
        rubric.codingAndTechnical,
        1,
        10,
        fallbackRubric,
      ),
      communication: clampRounded(rubric.communication, 1, 10, fallbackRubric),
      leadershipAndOwnership: clampRounded(
        rubric.leadershipAndOwnership,
        1,
        10,
        fallbackRubric,
      ),
    },
    summary: String(parsed.summary).trim(),
    topStrengths: cleanList(parsed.topStrengths, 4),
    focusAreas: cleanList(parsed.focusAreas, 4),
    recommendedNextSteps: cleanList(parsed.recommendedNextSteps, 4),
    providerUsed: providerUsed || "ai",
  };
}

export async function conductInterviewChatTurn({
  resumeText = "",
  targetRole = "Software Engineer",
  interviewType = "Mixed (Resume + Technical + HR)",
  difficulty = "Intermediate",
  targetQuestionCount = 5,
  questionsCovered = 1,
  candidateName = "Candidate",
  messages = [],
  skipRequested = false,
  interviewStyle = "live",
  codeSubmission = "",
  codeLanguage = "javascript",
}) {
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new Error("Conversation history is required for interview chat.");
  }

  const maxTopics = clampNumber(targetQuestionCount, 3, 10, 5);
  const covered = clampNumber(questionsCovered, 1, 20, 1);
  const isLiveStyle = interviewStyle === "live";
  const cleanCode = String(codeSubmission || "")
    .trim()
    .slice(0, 6000);
  const recentTranscript = messages
    .slice(-16)
    .map((m) => {
      const speaker =
        m.role === "interviewer" ? "Interviewer" : candidateName || "Candidate";
      return `${speaker}: ${String(m.content || "").trim()}`;
    })
    .join("\n\n");

  const lastInterviewerMsg = [...messages]
    .reverse()
    .find((m) => m.role === "interviewer");
  const lastCandidateMsg = [...messages]
    .reverse()
    .find((m) => m.role === "candidate");

  const isNearEnd = covered >= maxTopics;

  const prompt = `You are ${
    isLiveStyle
      ? "a Staff Software Engineer conducting a live 1-on-1 technical interview (with live video, voice, and coding/design collaboration). You are sharp, collaborative, and focused on clarity, edge cases, Big-O complexity, and ownership"
      : "a realistic, sharp, and encouraging senior interviewer conducting a live 1-on-1 conversational mock interview"
  }.

Candidate Name: ${candidateName}
Target Role: ${targetRole}
Interview Type: ${interviewType}
Difficulty Level: ${difficulty}
Progress: Topic ${covered} of ${maxTopics}
${skipRequested ? "Note: The candidate requested to skip the current question and move to the next topic." : ""}

Candidate Resume Context (excerpt):
"""
${String(resumeText || "").slice(0, 4500)}
"""

Conversation So Far:
"""
${recentTranscript.slice(0, 10000)}
"""
${
  cleanCode
    ? `\nCandidate's Live Code Editor Submission (${codeLanguage}):\n\`\`\`${codeLanguage}\n${cleanCode}\n\`\`\`\n(Evaluate this code for correctness, edge cases, readability, and time/space complexity!)\n`
    : ""
}

Your task for this turn:
1. Read the candidate's latest message carefully:
   - If they asked a clarifying question (e.g., asking about constraints, scale, or meaning of the question), answer it concisely like a real interviewer and invite them to continue ("turnType": "clarification", "evaluation": null).
   - If they answered your question, briefly react naturally to what they actually said (1-2 sentences, conversational, never robotic), then either:
     * Ask a focused follow-up probing deeper into a specific detail, trade-off, or edge case from their answer ("turnType": "follow_up") — only if we haven't already drilled down too long and ${isNearEnd ? "prefer wrapping up or moving on unless critical" : "it adds real interview value"}.
     * OR transition smoothly to a fresh interview question covering a different area of their resume, technical skills, system design, or behavioral/HR ("turnType": "next_question").
     * OR if Topic ${covered} of ${maxTopics} is complete and you have enough signal (especially if ${isNearEnd ? "true" : "false"}), thank them and wrap up the interview ("turnType": "closing", "shouldEnd": true).
2. Also provide a structured coaching evaluation of the candidate's latest answer (unless it was a pure clarifying question).

Return ONLY valid JSON with this exact schema:
{
  "reply": "Your natural conversational response as the interviewer, including your reaction and your next question (or closing remarks if shouldEnd is true).",
  "turnType": "follow_up | next_question | clarification | closing",
  "category": "Resume Deep Dive | Technical | System Design | Behavioral | HR",
  "topic": "short 2-4 word topic label for the question you just asked",
  "hint": "concise 1-sentence hint for the new question you asked (or null if closing)",
  "shouldEnd": false,
  "evaluation": {
    "score": 8,
    "strengths": ["1-2 specific things the candidate did well"],
    "improvements": ["1-2 specific, actionable things to make the answer stronger"],
    "feedback": "1-2 sentences of concise coaching feedback on their answer",
    "sampleBetterAnswer": "A concise 2-4 sentence model answer tailored to their resume and role"
  }
}

Rules:
- Keep "reply" natural, concise (2-5 sentences), and spoken-friendly like a real human interviewer.
- If "turnType" is "clarification", set "evaluation" to null and "shouldEnd" to false.
- If ${skipRequested ? "true" : "false"}, set "evaluation.score" to 0, "turnType" to "${isNearEnd ? "closing" : "next_question"}", and move on politely.
- Set "shouldEnd" to true ONLY when "turnType" is "closing".`;

  let parsed = null;
  let providerUsed = null;
  let errors = [];
  try {
    const aiRes = await callInterviewAi({ prompt });
    parsed = aiRes.parsed;
    providerUsed = aiRes.providerUsed;
    errors = aiRes.errors || [];
  } catch (err) {
    console.warn("conductInterviewChatTurn AI call error:", err.message);
    errors = [err.message];
  }

  if (!parsed || typeof parsed.reply !== "string" || !parsed.reply.trim()) {
    console.warn(
      "conductInterviewChatTurn using fallback turn:",
      errors?.[0] || "Empty AI response",
    );
    return buildFallbackChatTurn({
      targetRole,
      covered,
      maxTopics,
      skipRequested,
      lastInterviewerMsg,
      lastCandidateMsg,
    });
  }

  const validTurnTypes = [
    "follow_up",
    "next_question",
    "clarification",
    "closing",
  ];
  const turnType = validTurnTypes.includes(parsed.turnType)
    ? parsed.turnType
    : isNearEnd
      ? "closing"
      : "next_question";
  const shouldEnd = Boolean(parsed.shouldEnd) || turnType === "closing";

  let evaluation = null;
  if (
    turnType !== "clarification" &&
    parsed.evaluation &&
    lastInterviewerMsg &&
    lastCandidateMsg
  ) {
    evaluation = {
      question: lastInterviewerMsg.content,
      topic: lastInterviewerMsg.topic || "General",
      category: lastInterviewerMsg.category || "Technical",
      answer: skipRequested ? "(Skipped)" : lastCandidateMsg.content,
      score: skipRequested
        ? 0
        : clampRounded(parsed.evaluation.score, 1, 10, 7),
      strengths: cleanList(parsed.evaluation.strengths, 3),
      improvements: cleanList(parsed.evaluation.improvements, 3),
      feedback: String(parsed.evaluation.feedback || "").trim(),
      sampleBetterAnswer: String(
        parsed.evaluation.sampleBetterAnswer || "",
      ).trim(),
    };
  }

  return {
    reply: parsed.reply.trim(),
    turnType,
    category: String(parsed.category || "Technical").trim(),
    topic: String(parsed.topic || "Interview Discussion").trim(),
    hint: !shouldEnd ? cleanNullableStr(parsed.hint) : null,
    shouldEnd,
    evaluation,
    providerUsed: providerUsed || "ai",
  };
}
