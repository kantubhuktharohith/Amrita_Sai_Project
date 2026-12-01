import { api } from "@/lib/api";

const STORAGE_KEY = "campusorbit_library_items";

let inMemoryLibrary = [];
try {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    inMemoryLibrary = JSON.parse(stored);
  }
} catch {
  inMemoryLibrary = [];
}

// Background initial sync with database
(async () => {
  try {
    const res = await api.library.list();
    if (res?.data && Array.isArray(res.data) && res.data.length > 0) {
      inMemoryLibrary = res.data;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data));
    }
  } catch (err) {
    console.debug("[libraryStore] Initial background fetch:", err.message);
  }
})();

export const libraryStore = {
  // Synchronous read (returns cached database library items)
  getLibraryItems: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch { /* ignore storage errors */ }
    return inMemoryLibrary;
  },

  // Async read directly from database
  fetchLibraryItems: async (params = {}) => {
    try {
      const res = await api.library.list(params);
      if (res?.data && Array.isArray(res.data)) {
        inMemoryLibrary = res.data;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data));
        return res.data;
      }
    } catch (err) {
      console.warn("[libraryStore] Fetch failed, falling back to cache:", err);
    }
    return libraryStore.getLibraryItems();
  },

  // Add library item to database
  addLibraryItem: async (item) => {
    try {
      const res = await api.library.create(item);
      const created = res?.data || {
        ...item,
        id: item.id || `lib-${Date.now()}`,
        created_at: new Date().toISOString(),
      };

      inMemoryLibrary = [created, ...inMemoryLibrary.filter((i) => i.id !== created.id)];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryLibrary));
      return created;
    } catch (e) {
      console.error("[libraryStore] Failed to add item to database:", e);
      const fallback = {
        ...item,
        id: item.id || `custom-lib-${Date.now()}`,
        created_at: new Date().toISOString(),
      };
      inMemoryLibrary = [fallback, ...inMemoryLibrary];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryLibrary));
      return fallback;
    }
  },

  // Delete library item from database
  deleteLibraryItem: async (id) => {
    try {
      await api.library.delete(id);
    } catch (e) {
      console.warn("[libraryStore] Backend delete warning:", e.message);
    }

    inMemoryLibrary = inMemoryLibrary.filter((i) => i.id !== id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryLibrary));
    } catch { /* ignore storage errors */ }
    return true;
  },
};
