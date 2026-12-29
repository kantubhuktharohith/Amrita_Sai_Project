import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { getSupabaseAdminClient, supabase } from "./supabase.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, "../../data");
const DATA_FILE = path.join(DATA_DIR, "visual_representations.json");

function getClient() {
  return getSupabaseAdminClient() || supabase;
}

const isCloudflareWorker =
  typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

function readLocalItems() {
  if (isCloudflareWorker) return [];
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
  if (isCloudflareWorker) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2), "utf8");
  } catch (err) {
    console.warn("[visualRepresentStore] Local write failed:", err.message);
  }
}

export async function getVisualRepresentationsFromDB() {
  try {
    const { data, error } = await getClient()
      .from("visual_represent")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      return data;
    }
  } catch {
    // Fallback to local JSON store
  }
  return readLocalItems();
}

export async function addVisualRepresentationToDB(item) {
  const newItem = {
    id: `vis-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: String(item.title || "").trim(),
    url: String(item.url || "").trim(),
    created_at: new Date().toISOString(),
  };

  try {
    const { data, error } = await getClient()
      .from("visual_represent")
      .insert({
        title: newItem.title,
        url: newItem.url,
      })
      .select()
      .single();

    if (!error && data) {
      return data;
    }
    if (error) {
      console.warn(
        "[visualRepresentStore] Supabase insert fallback to local JSON:",
        error.message
      );
    }
  } catch (err) {
    console.warn(
      "[visualRepresentStore] Supabase insert error fallback:",
      err.message
    );
  }

  const existing = readLocalItems();
  const updated = [newItem, ...existing];
  writeLocalItems(updated);
  return newItem;
}

export async function deleteVisualRepresentationFromDB(id) {
  try {
    const { error } = await getClient()
      .from("visual_represent")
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
