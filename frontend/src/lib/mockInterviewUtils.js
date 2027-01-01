import * as pdfjsLib from "pdfjs-dist";

if (typeof window !== "undefined") {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version || "6.3.289"}/build/pdf.worker.min.mjs`;
}

export const TARGET_ROLES = [
  "Software Engineer",
  "Full Stack Developer",
  "Frontend Developer",
  "Backend Developer",
  "AI / ML Engineer",
  "Data Analyst",
  "Cloud / DevOps Engineer",
  "Embedded / Core Engineer",
];

export const INTERVIEW_TYPES = [
  "Full Loop (Coding + Design + Behavioral)",
  "Coding & DSA",
  "System Design",
  "Behavioral & Leadership",
  "Mixed (Resume + Technical + HR)",
  "Resume Deep Dive",
];

export const DIFFICULTIES = ["Beginner / Fresher", "Intermediate", "Advanced"];

export const CODE_LANGUAGES = [
  { value: "javascript", label: "JavaScript" },
  { value: "python", label: "Python" },
  { value: "java", label: "Java" },
  { value: "cpp", label: "C++" },
  { value: "go", label: "Go" },
  { value: "sql", label: "SQL" },
];

export const NORMAL_QUESTION_LIMIT_SECONDS = 3 * 60; // 3 minutes
export const TECHNICAL_QUESTION_LIMIT_SECONDS = 5 * 60; // 5 minutes

export function isTechnicalQuestion(category = "") {
  return /(technical|coding|dsa|system design|architecture|algorithm|code)/i.test(
    String(category || ""),
  );
}

export function getQuestionTimeLimit(category = "") {
  return isTechnicalQuestion(category)
    ? TECHNICAL_QUESTION_LIMIT_SECONDS
    : NORMAL_QUESTION_LIMIT_SECONDS;
}

export async function extractTextFromPdf(file) {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const pagesText = [];
  const maxPages = Math.min(pdf.numPages, 8);
  for (let i = 1; i <= maxPages; i += 1) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items.map((item) => item.str || "").filter(Boolean);
    pagesText.push(strings.join(" "));
  }
  return pagesText.join("\n\n").trim();
}

export function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}
