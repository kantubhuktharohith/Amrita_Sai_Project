import { api } from "@/lib/api";

let inMemoryLibrary = [];

export const libraryStore = {
  getLibraryItems: () => inMemoryLibrary,

  fetchLibraryItems: async (params = {}) => {
    try {
      const res = await api.library.list(params);
      if (res?.data && Array.isArray(res.data)) {
        inMemoryLibrary = res.data;
        return res.data;
      }
    } catch (err) {
      console.warn("[libraryStore] Fetch failed:", err);
    }
    return inMemoryLibrary;
  },

  addLibraryItem: async (item) => {
    const res = await api.library.create(item);
    const created = res?.data || {
      ...item,
      id: item.id || `lib-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    inMemoryLibrary = [
      created,
      ...inMemoryLibrary.filter((i) => i.id !== created.id),
    ];
    return created;
  },

  deleteLibraryItem: async (id) => {
    await api.library.delete(id);
    inMemoryLibrary = inMemoryLibrary.filter((i) => i.id !== id);
    return true;
  },
};
