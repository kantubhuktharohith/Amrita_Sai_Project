import { getSupabaseAdminClient, supabase } from "../supabase.js";
import { deleteStorageFileByUrl } from "../supabaseStorage.js";
import {
  memoryStore,
  saveLocalStore,
  getCached,
  setCached,
  invalidateCache,
} from "./storeCore.js";

const libraryKey = (item) =>
  `${(item.title || "").trim().toLowerCase()}::${(item.url || "").trim().toLowerCase()}`;
const studentPerkKey = (item) =>
  `${(item.name || "").trim().toLowerCase()}::${(item.url || "").trim().toLowerCase()}`;

function filterLibraryItems(list, resourceType, department, search) {
  let results = list;
  if (resourceType) {
    results = results.filter(
      (item) => (item.resource_type || item.resourceType) === resourceType,
    );
  }
  if (department && department !== "All Departments") {
    results = results.filter(
      (item) =>
        item.department === department || item.department === "All Departments",
    );
  }
  if (search) {
    const s = search.toLowerCase();
    results = results.filter(
      (item) =>
        item.title?.toLowerCase().includes(s) ||
        item.author?.toLowerCase().includes(s) ||
        item.description?.toLowerCase().includes(s),
    );
  }
  return results;
}

/* =========================================================================
 * LIBRARY ITEMS (Books, Digital Repositories, Portals)
 * ========================================================================= */

export async function getLibraryItemsFromDB({
  resourceType,
  department,
  search,
} = {}) {
  const cached = await getCached("library_items");
  if (cached)
    return filterLibraryItems(cached, resourceType, department, search);

  try {
    const { data, error } = await supabase
      .from("technical_bodies")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      if (data.length === 0 && memoryStore.library_items.length > 0) {
        // Seed initial library items to Supabase
        try {
          await supabase.from("technical_bodies").upsert(
            memoryStore.library_items.map((item) => ({
              id: item.id,
              title: item.title,
              author: item.author || "",
              category: item.category || "General",
              department: item.department || "All Departments",
              resource_type: item.resource_type || item.resourceType || "book",
              url: item.url,
              cover_url: item.cover_url || item.coverUrl || "",
              badge: item.badge || "",
              description: item.description || "",
            })),
          );
        } catch {
          // Ignore seed sync errors; fallback data remains in memory
        }
      } else if (data.length > 0) {
        await setCached("library_items", data);
        return filterLibraryItems(data, resourceType, department, search);
      }
    }
  } catch {
    // Supabase unavailable or table missing - fallback to local store
  }

  return filterLibraryItems(
    memoryStore.library_items || [],
    resourceType,
    department,
    search,
  );
}

export async function addLibraryItemToDB(itemData) {
  const newItem = {
    id:
      itemData.id ||
      `lib-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    title: itemData.title?.trim(),
    author: itemData.author?.trim() || "",
    category: itemData.category || "General",
    department: itemData.department || "All Departments",
    resource_type: itemData.resource_type || itemData.resourceType || "book",
    url: itemData.url?.trim(),
    cover_url: itemData.cover_url || itemData.coverUrl || "",
    badge: itemData.badge || "",
    description: itemData.description?.trim() || "",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const writeClient = getSupabaseAdminClient() || supabase;
  const { error } = await writeClient.from("technical_bodies").insert([
    {
      id: newItem.id,
      title: newItem.title,
      author: newItem.author,
      category: newItem.category,
      department: newItem.department,
      resource_type: newItem.resource_type,
      url: newItem.url,
      cover_url: newItem.cover_url,
      badge: newItem.badge,
      description: newItem.description,
    },
  ]);
  if (error) {
    throw new Error(error.message || "Failed to add library item to database");
  }

  const newKey = libraryKey(newItem);
  memoryStore.library_items = [
    newItem,
    ...memoryStore.library_items.filter(
      (l) => l.id !== newItem.id && libraryKey(l) !== newKey,
    ),
  ];
  saveLocalStore(memoryStore);
  await invalidateCache("library_items");
  return newItem;
}

export async function deleteLibraryItemFromDB(id) {
  const writeClient = getSupabaseAdminClient() || supabase;
  const { data: existing } = await writeClient
    .from("technical_bodies")
    .select("url, cover_url")
    .eq("id", id)
    .maybeSingle();

  const { error } = await writeClient.from("technical_bodies").delete().eq("id", id);
  if (error) {
    throw new Error(
      error.message || "Failed to delete library item from database",
    );
  }

  const useAdminClient = Boolean(getSupabaseAdminClient());
  for (const fileUrl of [existing?.url, existing?.cover_url]) {
    if (!fileUrl) continue;
    try {
      await deleteStorageFileByUrl(fileUrl, { useAdminClient });
    } catch (storageErr) {
      console.warn("[LibraryStorageDeleteWarning]", storageErr?.message || storageErr);
    }
  }

  memoryStore.library_items = (memoryStore.library_items || []).filter(
    (l) => l.id !== id,
  );
  saveLocalStore(memoryStore);
  await invalidateCache("library_items");
  return true;
}

/* =========================================================================
 * STUDENT PERKS CRUD
 * ========================================================================= */

export async function getStudentPerksFromDB() {
  const cached = await getCached("student_perks");
  if (cached) return cached;

  try {
    const { data, error } = await supabase
      .from("student_perks")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      if (data.length === 0 && memoryStore.student_perks.length > 0) {
        try {
          await supabase.from("student_perks").upsert(
            memoryStore.student_perks.map((item) => ({
              id: item.id,
              name: item.name,
              provider: item.provider || "",
              category: item.category || "ai",
              badge: item.badge || "",
              benefit: item.benefit || "",
              how_to_claim: item.how_to_claim || item.howToClaim || "",
              url: item.url,
            })),
          );
        } catch {
          // Ignore seed sync errors; fallback data remains in memory
        }
      } else if (data.length > 0) {
        await setCached("student_perks", data);
        return data;
      }
    }
  } catch {
    // Supabase unavailable or table missing - fallback to local store
  }

  return memoryStore.student_perks || [];
}

export async function addStudentPerkToDB(perkData) {
  const newPerk = {
    id:
      perkData.id ||
      `perk-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    name: perkData.name?.trim(),
    provider: perkData.provider?.trim() || "",
    category: perkData.category || "ai",
    badge: perkData.badge?.trim() || "Free for Students",
    benefit: perkData.benefit?.trim() || "",
    how_to_claim:
      perkData.how_to_claim?.trim() || perkData.howToClaim?.trim() || "",
    url: perkData.url?.trim(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const writeClient = getSupabaseAdminClient() || supabase;
  const { error } = await writeClient.from("student_perks").insert([
    {
      id: newPerk.id,
      name: newPerk.name,
      provider: newPerk.provider,
      category: newPerk.category,
      badge: newPerk.badge,
      benefit: newPerk.benefit,
      how_to_claim: newPerk.how_to_claim,
      url: newPerk.url,
    },
  ]);
  if (error) {
    throw new Error(error.message || "Failed to add student perk to database");
  }

  const newKey = studentPerkKey(newPerk);
  memoryStore.student_perks = [
    newPerk,
    ...(memoryStore.student_perks || []).filter(
      (p) => p.id !== newPerk.id && studentPerkKey(p) !== newKey,
    ),
  ];
  saveLocalStore(memoryStore);
  await invalidateCache("student_perks");
  return newPerk;
}

export async function deleteStudentPerkFromDB(id) {
  const writeClient = getSupabaseAdminClient() || supabase;
  const { error } = await writeClient.from("student_perks").delete().eq("id", id);
  if (error) {
    throw new Error(
      error.message || "Failed to delete student perk from database",
    );
  }

  memoryStore.student_perks = (memoryStore.student_perks || []).filter(
    (p) => p.id !== id,
  );
  saveLocalStore(memoryStore);
  await invalidateCache("student_perks");
  return true;
}
