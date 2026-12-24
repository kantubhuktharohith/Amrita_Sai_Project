import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { getSupabaseAdminClient, supabase } from "./supabase.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, "../../data");
const DATA_FILE = path.join(DATA_DIR, "viva_questions.json");
const ROTATION_FILE = path.join(DATA_DIR, "viva_rotation.json");
const SETTINGS_FILE = path.join(DATA_DIR, "viva_settings.json");

export const MAX_VIVA_BANK_SIZE = 50; // Per Department + Lab (branch + subject)
export const DEFAULT_SESSION_COUNT = 5;

let rotationState = null;

function clampSessionCount(value) {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n) || n < 1) return DEFAULT_SESSION_COUNT;
  return Math.min(n, MAX_VIVA_BANK_SIZE);
}

export function getVivaSettings() {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf8"));
      return {
        questionsPerStudent: clampSessionCount(parsed?.questionsPerStudent),
      };
    }
  } catch {
    // ignore corrupt settings file
  }
  return { questionsPerStudent: DEFAULT_SESSION_COUNT };
}

export function updateVivaSettings({ questionsPerStudent } = {}) {
  const next = {
    questionsPerStudent: clampSessionCount(questionsPerStudent),
  };
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(next, null, 2), "utf8");
  } catch (err) {
    console.warn("[vivaQuestionsStore] Settings write failed:", err.message);
  }
  return next;
}

function getClient() {
  return getSupabaseAdminClient() || supabase;
}

export function getLabKey(branch, subject) {
  const b = String(branch || "General / All Branches")
    .trim()
    .toLowerCase();
  const s = String(subject || "General Lab Viva")
    .trim()
    .toLowerCase();
  return `${b}::${s}`;
}

function loadRotationState() {
  if (rotationState) return rotationState;
  try {
    if (fs.existsSync(ROTATION_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ROTATION_FILE, "utf8"));
      if (parsed && typeof parsed === "object") {
        rotationState = {
          seq: Number(parsed.seq) || 0,
          lastServed:
            parsed.lastServed && typeof parsed.lastServed === "object"
              ? parsed.lastServed
              : {},
        };
        return rotationState;
      }
    }
  } catch {
    // ignore corrupt cache file
  }
  rotationState = { seq: 0, lastServed: {} };
  return rotationState;
}

function saveRotationState() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(
      ROTATION_FILE,
      JSON.stringify(loadRotationState()),
      "utf8",
    );
  } catch {
    // non-fatal
  }
}

export function getVivaLabSummaries(items = []) {
  const map = new Map();
  for (const item of items) {
    const key = getLabKey(item.branch, item.subject);
    if (!map.has(key)) {
      map.set(key, {
        key,
        branch: item.branch,
        subject: item.subject,
        count: 0,
        maxCapacity: MAX_VIVA_BANK_SIZE,
      });
    }
    map.get(key).count += 1;
  }
  return [...map.values()].sort(
    (a, b) =>
      a.branch.localeCompare(b.branch) || a.subject.localeCompare(b.subject),
  );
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

export function normalizeVivaQuestion(raw = {}) {
  return {
    id:
      String(raw.id || "").trim() ||
      `viva-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    branch: String(raw.branch || "General / All Branches").trim(),
    subject: String(raw.subject || "General Lab Viva").trim(),
    question: String(raw.question || "").trim(),
    answer: String(raw.answer || "").trim(),
    tip: String(raw.tip || "").trim(),
    created_at: raw.created_at || new Date().toISOString(),
  };
}

export function filterVivaQuestions(items, filters = {}) {
  const branch = String(filters.branch || "").trim();
  const subject = String(filters.subject || "").trim();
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
  const targetCount = Math.max(
    1,
    Math.min(Number(count) || DEFAULT_SESSION_COUNT, items.length),
  );
  const pool = [...items];
  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, targetCount);
}

/**
 * Picks questions using least-recently-used (non-repeating) rotation across students
 * for each Department + Lab, then Fisher-Yates shuffles the picked set so the order
 * is always jumbled.
 */
export function pickNonRepeatingQuestions(
  items,
  count = DEFAULT_SESSION_COUNT,
) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const targetCount = Math.max(
    1,
    Math.min(Number(count) || DEFAULT_SESSION_COUNT, items.length),
  );

  const state = loadRotationState();
  const unseen = [];
  const seen = [];

  for (const item of items) {
    const labKey = getLabKey(item.branch, item.subject);
    const labUsage = state.lastServed[labKey];
    const lastUsed = labUsage ? Number(labUsage[item.id]) || 0 : 0;
    if (lastUsed === 0) {
      unseen.push(item);
    } else {
      seen.push({ item, lastUsed });
    }
  }

  // Shuffle unseen questions so students don't get them in predictable insertion order
  const shuffledUnseen = pickRandomQuestions(unseen, unseen.length);

  let selected = [];
  if (shuffledUnseen.length >= targetCount) {
    selected = shuffledUnseen.slice(0, targetCount);
  } else {
    selected = [...shuffledUnseen];
    const needed = targetCount - selected.length;
    // Pick the oldest (least recently served) questions first
    seen.sort((a, b) => a.lastUsed - b.lastUsed);
    const recycled = seen.slice(0, needed).map((entry) => entry.item);
    selected.push(...recycled);
  }

  // Mark selected questions with the latest sequence number
  for (const q of selected) {
    const labKey = getLabKey(q.branch, q.subject);
    if (!state.lastServed[labKey]) {
      state.lastServed[labKey] = {};
    }
    state.seq += 1;
    state.lastServed[labKey][q.id] = state.seq;
  }
  saveRotationState();

  // Final Fisher-Yates shuffle so the question order is jumbled for each student
  return pickRandomQuestions(selected, selected.length);
}

export async function getVivaQuestionsFromDB() {
  try {
    const { data, error } = await getClient()
      .from("mock_viva")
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
      .from("mock_viva")
      .insert({
        id: normalized.id,
        branch: normalized.branch,
        subject: normalized.subject,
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
  const updated = [normalized, ...existing];
  writeLocalItems(updated);
  return normalized;
}

export async function bulkDumpVivaQuestionsToDB(items, { replace = false } = {}) {
  const normalized = items
    .map(normalizeVivaQuestion)
    .filter((q) => q.question.length > 0 && q.answer.length > 0);

  if (normalized.length === 0) {
    const all = await getVivaQuestionsFromDB();
    return {
      inserted: [],
      skippedByCap: 0,
      total: all.length,
      labs: getVivaLabSummaries(all),
    };
  }

  // Group incoming questions by Department + Lab (branch + subject)
  const incomingByLab = new Map();
  for (const q of normalized) {
    const key = getLabKey(q.branch, q.subject);
    if (!incomingByLab.has(key)) incomingByLab.set(key, []);
    incomingByLab.get(key).push(q);
  }

  const allExisting = await getVivaQuestionsFromDB();
  const existingByLab = new Map();
  for (const q of allExisting) {
    const key = getLabKey(q.branch, q.subject);
    if (!existingByLab.has(key)) existingByLab.set(key, []);
    existingByLab.get(key).push(q);
  }

  const idsToDelete = [];
  const toInsert = [];
  let skippedByCap = 0;
  const affectedLabKeys = [];

  for (const [key, groupItems] of incomingByLab.entries()) {
    affectedLabKeys.push(key);
    const existingGroup = existingByLab.get(key) || [];

    if (replace) {
      idsToDelete.push(...existingGroup.map((e) => e.id));
      const allowed = groupItems.slice(0, MAX_VIVA_BANK_SIZE);
      skippedByCap += groupItems.length - allowed.length;
      toInsert.push(...allowed);
    } else {
      const remainingSlots = Math.max(
        0,
        MAX_VIVA_BANK_SIZE - existingGroup.length,
      );
      const allowed = groupItems.slice(0, remainingSlots);
      skippedByCap += groupItems.length - allowed.length;
      toInsert.push(...allowed);
    }
  }

  if (replace && affectedLabKeys.length > 0) {
    const state = loadRotationState();
    for (const key of affectedLabKeys) {
      delete state.lastServed[key];
    }
    saveRotationState();
  }

  if (toInsert.length === 0 && idsToDelete.length === 0) {
    return {
      inserted: [],
      skippedByCap,
      total: allExisting.length,
      labs: getVivaLabSummaries(allExisting),
    };
  }

  try {
    const client = getClient();
    if (replace && idsToDelete.length > 0) {
      const { error: delError } = await client
        .from("mock_viva")
        .delete()
        .in("id", idsToDelete);
      if (delError) throw delError;
    }

    const rows = toInsert.map((q) => ({
      id: q.id,
      branch: q.branch,
      subject: q.subject,
      question: q.question,
      answer: q.answer,
      tip: q.tip,
    }));

    const { data, error } = await client
      .from("mock_viva")
      .insert(rows)
      .select();

    if (!error && Array.isArray(data)) {
      const all = await getVivaQuestionsFromDB();
      return {
        inserted: data.map(normalizeVivaQuestion),
        skippedByCap,
        total: all.length,
        labs: getVivaLabSummaries(all),
      };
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

  const deleteSet = new Set(idsToDelete);
  const kept = readLocalItems().filter((item) => !deleteSet.has(item.id));
  const updated = [...toInsert, ...kept];
  writeLocalItems(updated);
  return {
    inserted: toInsert,
    skippedByCap,
    total: updated.length,
    labs: getVivaLabSummaries(updated),
  };
}

export async function deleteVivaQuestionFromDB(id) {
  try {
    const { error } = await getClient()
      .from("mock_viva")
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
      .from("mock_viva")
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
