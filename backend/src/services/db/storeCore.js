import {
  INITIAL_COURSES,
  INITIAL_LIBRARY_ITEMS,
  INITIAL_STUDENT_PERKS,
} from "../seedData.js";
import { appCache } from "../../utils/cache.js";

function loadLocalStore() {
  return {
    courses: [...INITIAL_COURSES],
    roadmaps: [],
    library_items: [...INITIAL_LIBRARY_ITEMS],
    student_perks: [...INITIAL_STUDENT_PERKS],
    updated_at: new Date().toISOString(),
  };
}

export function saveLocalStore(_data) {}

export const memoryStore = loadLocalStore();

const DB_STORE_CACHE_TTL_MS = 2 * 60 * 1000;

export async function getCached(key) {
  return appCache.get(`dbStore:${key}`) ?? null;
}

export async function setCached(key, data) {
  appCache.set(`dbStore:${key}`, data, DB_STORE_CACHE_TTL_MS);
}

export async function invalidateCache(key) {
  appCache.delete(`dbStore:${key}`);
}
