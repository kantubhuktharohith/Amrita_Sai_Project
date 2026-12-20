import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { getSupabaseAdminClient, supabase } from "./supabase.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, "../../data");
const DATA_FILE = path.join(DATA_DIR, "viva_questions.json");

export const MAX_VIVA_BANK_SIZE = 50;
export const DEFAULT_SESSION_COUNT = 5;

function getClient() {
  return getSupabaseAdminClient() || supabase;
}

function readLocalItems() {
  try {
    if (!fs.existsSync(DATA_FILE)) return [];
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalItems(items) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2), "utf8");
  } catch (err) {
    console.warn("[vivaQuestionsStore] Local write failed:", err.message);
  }
}

const VALID_DIFFICULTIES = new Set(["Basic", "Intermediate", "Advanced"]);

export function normalizeVivaQuestion(raw = {}) {
  const rawDifficulty = String(raw.difficulty || "Basic").trim();
  const difficulty = VALID_DIFFICULTIES.has(rawDifficulty)
    ? rawDifficulty
    : /^adv/i.test(rawDifficulty)
      ? "Advanced"
      : /^int|^med/i.test(rawDifficulty)
        ? "Intermediate"
        : "Basic";

  return {
    id:
      String(raw.id || "").trim() ||
      `viva-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    branch: String(raw.branch || "General / All Branches").trim(),
    subject: String(raw.subject || "General Lab Viva").trim(),
    difficulty,
    question: String(raw.question || "").trim(),
    answer: String(raw.answer || "").trim(),
    tip: String(raw.tip || "").trim(),
    created_at: raw.created_at || new Date().toISOString(),
  };
}

export function filterVivaQuestions(items, filters = {}) {
  const branch = String(filters.branch || "").trim();
  const subject = String(filters.subject || "").trim();
  const difficulty = String(filters.difficulty || "").trim();
  const search = String(filters.search || "")
    .trim()
    .toLowerCase();

  return items.filter((item) => {
    if (
      branch &&
      branch !== "All" &&
      item.branch.toLowerCase() !== branch.toLowerCase() &&
      item.branch.toLowerCase() !== "general / all branches"
    ) {
      return false;
    }
    if (
      subject &&
      subject !== "All" &&
      item.subject.toLowerCase() !== subject.toLowerCase()
    ) {
      return false;
    }
    if (
      difficulty &&
      difficulty !== "All" &&
      item.difficulty.toLowerCase() !== difficulty.toLowerCase()
    ) {
      return false;
    }
    if (search) {
      const haystack = [item.question, item.answer, item.subject, item.branch, item.tip]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });
}

export function pickRandomQuestions(items, count = DEFAULT_SESSION_COUNT) {
  const targetCount = Math.max(1, Math.min(Number(count) || DEFAULT_SESSION_COUNT, items.length));
  const pool = [...items];
  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, targetCount);
}

export async function getVivaQuestionsFromDB() {
  try {
    const { data, error } = await getClient()
      .from("viva_questions")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      return data.map(normalizeVivaQuestion);
    }
  } catch {
    // Fallback to local JSON store
  }
  return readLocalItems().map(normalizeVivaQuestion);
}

export async function addVivaQuestionToDB(item) {
  const normalized = normalizeVivaQuestion(item);

  try {
    const { data, error } = await getClient()
      .from("viva_questions")
      .insert({
        id: normalized.id,
        branch: normalized.branch,
        subject: normalized.subject,
        difficulty: normalized.difficulty,
        question: normalized.question,
        answer: normalized.answer,
        tip: normalized.tip,
      })
      .select()
      .single();

    if (!error && data) {
      return normalizeVivaQuestion(data);
    }
    if (error) {
      console.warn(
        "[vivaQuestionsStore] Supabase insert fallback to local JSON:",
        error.message,
      );
    }
  } catch (err) {
    console.warn(
      "[vivaQuestionsStore] Supabase insert error fallback:",
      err.message,
    );
  }

  const existing = readLocalItems();
  const updated = [normalized, ...existing].slice(0, MAX_VIVA_BANK_SIZE);
  writeLocalItems(updated);
  return normalized;
}

export async function bulkDumpVivaQuestionsToDB(items, { replace = false } = {}) {
  const normalized = items
    .map(normalizeVivaQuestion)
    .filter((q) => q.question.length > 0 && q.answer.length > 0)
    .slice(0, MAX_VIVA_BANK_SIZE);

  if (normalized.length === 0) {
    return { inserted: [], total: (await getVivaQuestionsFromDB()).length };
  }

  try {
    const client = getClient();
    if (replace) {
      const { error: delError } = await client
        .from("viva_questions")
        .delete()
        .neq("id", "");
      if (delError) throw delError;
    }

    const rows = normalized.map((q) => ({
      id: q.id,
      branch: q.branch,
      subject: q.subject,
      difficulty: q.difficulty,
      question: q.question,
      answer: q.answer,
      tip: q.tip,
    }));

    const { data, error } = await client
      .from("viva_questions")
      .insert(rows)
      .select();

    if (!error && Array.isArray(data)) {
      const all = await getVivaQuestionsFromDB();
      return { inserted: data.map(normalizeVivaQuestion), total: all.length };
    }
    if (error) {
      console.warn(
        "[vivaQuestionsStore] Supabase bulk insert fallback to local JSON:",
        error.message,
      );
    }
  } catch (err) {
    console.warn(
      "[vivaQuestionsStore] Supabase bulk dump error fallback:",
      err.message,
    );
  }

  const existing = replace ? [] : readLocalItems();
  const updated = [...normalized, ...existing].slice(0, MAX_VIVA_BANK_SIZE);
  writeLocalItems(updated);
  return { inserted: normalized, total: updated.length };
}

export async function deleteVivaQuestionFromDB(id) {
  try {
    const { error } = await getClient()
      .from("viva_questions")
      .delete()
      .eq("id", id);

    if (!error) {
      const local = readLocalItems();
      if (local.some((x) => x.id === id)) {
        writeLocalItems(local.filter((x) => x.id !== id));
      }
      return true;
    }
  } catch {
    // Fallback to local JSON store
  }

  const local = readLocalItems();
  writeLocalItems(local.filter((x) => x.id !== id));
  return true;
}

export async function clearVivaQuestionsFromDB() {
  try {
    const { error } = await getClient()
      .from("viva_questions")
      .delete()
      .neq("id", "");

    if (!error) {
      writeLocalItems([]);
      return true;
    }
  } catch {
    // Fallback to local JSON store
  }

  writeLocalItems([]);
  return true;
}
