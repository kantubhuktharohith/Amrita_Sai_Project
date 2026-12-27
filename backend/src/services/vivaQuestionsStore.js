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

export const MAX_VIVA_BANK_SIZE = 100; // Per Department + Lab (branch + subject)
export const DEFAULT_SESSION_COUNT = 5;

let rotationState = null;
let settingsCache = null;
let warnedMissingVivaRuntimeTables = false;
let warnedMissingVivaYearSemCols = false;

function isMissingYearSemColumn(error) {
  const msg = String(error?.message || "");
  return (
    error?.code === "PGRST204" ||
    /column.*(year|semester)|'(year|semester)'/i.test(msg)
  );
}

function warnMissingVivaYearSemOnce() {
  if (warnedMissingVivaYearSemCols) return;
  warnedMissingVivaYearSemCols = true;
  console.warn(
    "[vivaQuestionsStore] Columns year/semester not found on public.mock_viva. Run backend/supabase/add_viva_year_semester.sql in Supabase SQL Editor."
  );
}

export function normalizeAcademicField(value) {
  const s = String(value ?? "").trim();
  if (!s || /^all/i.test(s)) return "All";
  const digitMatch = s.match(/\d+/);
  return digitMatch ? digitMatch[0] : s;
}

function isMissingRuntimeTable(error) {
  const msg = String(error?.message || "");
  return (
    error?.code === "PGRST205" ||
    error?.code === "42P01" ||
    /viva_settings|viva_rotation/i.test(msg)
  );
}

function warnMissingVivaTablesOnce() {
  if (warnedMissingVivaRuntimeTables) return;
  warnedMissingVivaRuntimeTables = true;
  console.warn(
    "[vivaQuestionsStore] Tables public.viva_settings / public.viva_rotation not found. Run backend/supabase/full_schema.sql to persist viva settings and rotation across restarts."
  );
}

function clampSessionCount(value) {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n) || n < 1) return DEFAULT_SESSION_COUNT;
  return Math.min(n, MAX_VIVA_BANK_SIZE);
}

export async function getVivaSettings() {
  if (settingsCache && Date.now() < settingsCache.expiresAt) {
    return settingsCache.value;
  }

  try {
    const { data, error } = await getClient()
      .from("viva_settings")
      .select("questions_per_student")
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      if (isMissingRuntimeTable(error)) {
        warnMissingVivaTablesOnce();
      } else {
        console.warn("[vivaQuestionsStore] Settings read error:", error.message);
      }
    } else if (data) {
      const value = {
        questionsPerStudent: clampSessionCount(data.questions_per_student),
      };
      settingsCache = { value, expiresAt: Date.now() + 60_000 };
      return value;
    }
  } catch (err) {
    console.warn("[vivaQuestionsStore] Settings read exception:", err.message);
  }

  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf8"));
      const value = {
        questionsPerStudent: clampSessionCount(parsed?.questionsPerStudent),
      };
      settingsCache = { value, expiresAt: Date.now() + 60_000 };
      return value;
    }
  } catch {
    // ignore corrupt settings file
  }
  const value = { questionsPerStudent: DEFAULT_SESSION_COUNT };
  settingsCache = { value, expiresAt: Date.now() + 60_000 };
  return value;
}

export async function updateVivaSettings({ questionsPerStudent } = {}) {
  const next = {
    questionsPerStudent: clampSessionCount(questionsPerStudent),
  };
  settingsCache = { value: next, expiresAt: Date.now() + 60_000 };

  try {
    const { error } = await getClient().from("viva_settings").upsert(
      {
        id: 1,
        questions_per_student: next.questionsPerStudent,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );
    if (error && isMissingRuntimeTable(error)) {
      warnMissingVivaTablesOnce();
    } else if (error) {
      console.warn("[vivaQuestionsStore] Settings upsert error:", error.message);
    }
  } catch (err) {
    console.warn("[vivaQuestionsStore] Settings upsert exception:", err.message);
  }

  return next;
}

function getClient() {
  return getSupabaseAdminClient() || supabase;
}

export function getLabKey(branch, subject, year = "All", semester = "All") {
  const b = String(branch || "General / All Branches")
    .trim()
    .toLowerCase();
  const s = String(subject || "General Lab Viva")
    .trim()
    .toLowerCase();
  const y = normalizeAcademicField(year);
  const sem = normalizeAcademicField(semester);
  if (y === "All" && sem === "All") {
    return `${b}::${s}`;
  }
  return `${b}::${s}::y${y.toLowerCase()}::s${sem.toLowerCase()}`;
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
  // Kept in-memory only; durable rotation is persisted asynchronously to Supabase public.viva_rotation.
}

async function persistRotationRows(selected) {
  if (!Array.isArray(selected) || selected.length === 0) return;
  try {
    const nowIso = new Date().toISOString();
    const rows = selected.map((q) => ({
      lab_key: getLabKey(q.branch, q.subject, q.year, q.semester),
      question_id: q.id,
      last_served_at: nowIso,
    }));
    const { error } = await getClient()
      .from("viva_rotation")
      .upsert(rows, { onConflict: "lab_key,question_id" });
    if (error && isMissingRuntimeTable(error)) {
      warnMissingVivaTablesOnce();
    } else if (error) {
      console.warn("[vivaQuestionsStore] Rotation upsert error:", error.message);
    }
  } catch (err) {
    console.warn("[vivaQuestionsStore] Rotation upsert exception:", err.message);
  }
}

async function clearRotationKeysInDb(labKeys) {
  if (!Array.isArray(labKeys) || labKeys.length === 0) return;
  try {
    const { error } = await getClient()
      .from("viva_rotation")
      .delete()
      .in("lab_key", labKeys);
    if (error && isMissingRuntimeTable(error)) {
      warnMissingVivaTablesOnce();
    }
  } catch {
    // non-fatal
  }
}

export function getVivaLabSummaries(items = []) {
  const map = new Map();
  for (const item of items) {
    const key = getLabKey(item.branch, item.subject, item.year, item.semester);
    if (!map.has(key)) {
      map.set(key, {
        key,
        branch: item.branch,
        subject: item.subject,
        year: normalizeAcademicField(item.year),
        semester: normalizeAcademicField(item.semester),
        count: 0,
        maxCapacity: MAX_VIVA_BANK_SIZE,
      });
    }
    map.get(key).count += 1;
  }
  return [...map.values()].sort(
    (a, b) =>
      a.branch.localeCompare(b.branch) ||
      a.year.localeCompare(b.year) ||
      a.semester.localeCompare(b.semester) ||
      a.subject.localeCompare(b.subject),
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
    year: normalizeAcademicField(raw.year),
    semester: normalizeAcademicField(raw.semester),
    question: String(raw.question || "").trim(),
    answer: String(raw.answer || "").trim(),
    tip: String(raw.tip || "").trim(),
    created_at: raw.created_at || new Date().toISOString(),
  };
}

export function filterVivaQuestions(items, filters = {}) {
  const branch = String(filters.branch || "").trim();
  const subject = String(filters.subject || "").trim();
  const year = normalizeAcademicField(filters.year);
  const semester = normalizeAcademicField(filters.semester);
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
    if (year !== "All") {
      const itemYear = normalizeAcademicField(item.year);
      if (itemYear !== "All" && itemYear !== year) return false;
    }
    if (semester !== "All") {
      const itemSem = normalizeAcademicField(item.semester);
      if (itemSem !== "All" && itemSem !== semester) return false;
    }
    if (search) {
      const haystack = [item.question, item.answer, item.subject, item.branch, item.year, item.semester, item.tip]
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
export async function pickNonRepeatingQuestions(
  items,
  count = DEFAULT_SESSION_COUNT,
) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const targetCount = Math.max(
    1,
    Math.min(Number(count) || DEFAULT_SESSION_COUNT, items.length),
  );

  const state = loadRotationState();
  const labKeys = [
    ...new Set(items.map((item) => getLabKey(item.branch, item.subject, item.year, item.semester))),
  ];

  // Hydrate latest timestamps from Supabase when available
  if (labKeys.length > 0) {
    try {
      const { data, error } = await getClient()
        .from("viva_rotation")
        .select("lab_key, question_id, last_served_at")
        .in("lab_key", labKeys);
      if (error) {
        if (isMissingRuntimeTable(error)) {
          warnMissingVivaTablesOnce();
        }
      } else if (Array.isArray(data)) {
        for (const row of data) {
          if (!state.lastServed[row.lab_key]) {
            state.lastServed[row.lab_key] = {};
          }
          const ts = new Date(row.last_served_at).getTime() || 0;
          if (ts > (Number(state.lastServed[row.lab_key][row.question_id]) || 0)) {
            state.lastServed[row.lab_key][row.question_id] = ts;
          }
        }
      }
    } catch {
      // fallback to in-memory state
    }
  }

  const unseen = [];
  const seen = [];

  for (const item of items) {
    const labKey = getLabKey(item.branch, item.subject, item.year, item.semester);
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

  // Mark selected questions with the latest timestamp
  const nowTs = Date.now();
  for (const q of selected) {
    const labKey = getLabKey(q.branch, q.subject, q.year, q.semester);
    if (!state.lastServed[labKey]) {
      state.lastServed[labKey] = {};
    }
    state.seq += 1;
    state.lastServed[labKey][q.id] = nowTs + (state.seq % 1000);
  }
  await persistRotationRows(selected);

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
    const fullRow = {
      id: normalized.id,
      branch: normalized.branch,
      subject: normalized.subject,
      year: normalized.year,
      semester: normalized.semester,
      question: normalized.question,
      answer: normalized.answer,
      tip: normalized.tip,
    };
    let { data, error } = await getClient()
      .from("mock_viva")
      .insert(fullRow)
      .select()
      .single();

    if (error && isMissingYearSemColumn(error)) {
      warnMissingVivaYearSemOnce();
      const { year: _y, semester: _s, ...legacyRow } = fullRow;
      ({ data, error } = await getClient()
        .from("mock_viva")
        .insert(legacyRow)
        .select()
        .single());
    }

    if (!error && data) {
      return normalizeVivaQuestion({ ...data, year: data.year ?? normalized.year, semester: data.semester ?? normalized.semester });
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

  // Group incoming questions by Department + Lab + Year + Semester
  const incomingByLab = new Map();
  for (const q of normalized) {
    const key = getLabKey(q.branch, q.subject, q.year, q.semester);
    if (!incomingByLab.has(key)) incomingByLab.set(key, []);
    incomingByLab.get(key).push(q);
  }

  const allExisting = await getVivaQuestionsFromDB();
  const existingByLab = new Map();
  for (const q of allExisting) {
    const key = getLabKey(q.branch, q.subject, q.year, q.semester);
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
    await clearRotationKeysInDb(affectedLabKeys);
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
      year: q.year,
      semester: q.semester,
      question: q.question,
      answer: q.answer,
      tip: q.tip,
    }));

    let { data, error } = await client
      .from("mock_viva")
      .insert(rows)
      .select();

    if (error && isMissingYearSemColumn(error)) {
      warnMissingVivaYearSemOnce();
      const legacyRows = rows.map(({ year: _y, semester: _s, ...rest }) => rest);
      ({ data, error } = await client
        .from("mock_viva")
        .insert(legacyRows)
        .select());
    }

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

export async function clearVivaLabQuestionsFromDB(branch, subject, year = "All", semester = "All") {
  const labKey = getLabKey(branch, subject, year, semester);
  const all = await getVivaQuestionsFromDB();
  const idsToDelete = all
    .filter((q) => getLabKey(q.branch, q.subject, q.year, q.semester) === labKey)
    .map((q) => q.id);

  if (idsToDelete.length === 0) {
    return { deletedCount: 0 };
  }

  const state = loadRotationState();
  delete state.lastServed[labKey];
  await clearRotationKeysInDb([labKey]);

  try {
    const { error } = await getClient()
      .from("mock_viva")
      .delete()
      .in("id", idsToDelete);

    if (!error) {
      const deleteSet = new Set(idsToDelete);
      const local = readLocalItems();
      if (local.some((x) => deleteSet.has(x.id))) {
        writeLocalItems(local.filter((x) => !deleteSet.has(x.id)));
      }
      return { deletedCount: idsToDelete.length };
    }
  } catch {
    // Fallback to local JSON store
  }

  const deleteSet = new Set(idsToDelete);
  const local = readLocalItems();
  writeLocalItems(local.filter((x) => !deleteSet.has(x.id)));
  return { deletedCount: idsToDelete.length };
}

export async function clearVivaQuestionsFromDB() {
  const all = await getVivaQuestionsFromDB();
  const labKeys = [
    ...new Set(all.map((q) => getLabKey(q.branch, q.subject, q.year, q.semester))),
  ];

  const state = loadRotationState();
  state.lastServed = {};
  state.seq = 0;
  if (labKeys.length > 0) {
    await clearRotationKeysInDb(labKeys);
  }

  try {
    const { error } = await getClient()
      .from("mock_viva")
      .delete()
      .neq("id", "");

    if (!error) {
      writeLocalItems([]);
      return { deletedCount: all.length };
    }
  } catch {
    // Fallback to local JSON store
  }

  writeLocalItems([]);
  return { deletedCount: all.length };
}
