import { api } from "@/lib/api";

let inMemoryRoadmaps = [];

export const roadmapsStore = {
  getRoadmaps: () => inMemoryRoadmaps || [],

  fetchRoadmaps: async (params = {}) => {
    try {
      const res = await api.career.getRoadmaps(params);
      if (res?.data && Array.isArray(res.data)) {
        inMemoryRoadmaps = res.data;
        return res.data;
      }
    } catch (err) {
      console.warn("[roadmapsStore] Fetch failed:", err);
    }
    return inMemoryRoadmaps || [];
  },

  addRoadmap: async (roadmap) => {
    const res = await api.career.createRoadmap(roadmap);
    const created = res?.data || {
      ...roadmap,
      id: roadmap.id || `roadmap-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    inMemoryRoadmaps = [
      created,
      ...inMemoryRoadmaps.filter((r) => r.id !== created.id),
    ];
    return created;
  },

  updateRoadmap: async (id, updates) => {
    const res = await api.career.updateRoadmap(id, updates);
    const updated = res?.data || { ...updates, id };
    inMemoryRoadmaps = inMemoryRoadmaps.map((r) =>
      r.id === id ? { ...r, ...updated } : r,
    );
    return updated;
  },

  deleteRoadmap: async (id) => {
    await api.career.deleteRoadmap(id);
    inMemoryRoadmaps = inMemoryRoadmaps.filter((r) => r.id !== id);
    return true;
  },
};
