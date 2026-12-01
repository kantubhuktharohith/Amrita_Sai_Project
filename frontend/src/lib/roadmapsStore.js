import { CAREER_PATHS } from "@/data/careerData";
import { api } from "@/lib/api";

const STORAGE_KEY = "campusorbit_custom_roadmaps";

let inMemoryRoadmaps = CAREER_PATHS;
try {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    inMemoryRoadmaps = JSON.parse(stored);
  }
} catch {
  inMemoryRoadmaps = CAREER_PATHS;
}

// Background initial sync with database
(async () => {
  try {
    const res = await api.career.getRoadmaps();
    if (res?.data && Array.isArray(res.data) && res.data.length > 0) {
      inMemoryRoadmaps = res.data;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data));
    }
  } catch (err) {
    console.debug("[roadmapsStore] Initial background fetch:", err.message);
  }
})();

export const roadmapsStore = {
  // Synchronous read (returns cached database roadmaps)
  getRoadmaps: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch { /* ignore storage errors */ }
    return inMemoryRoadmaps || CAREER_PATHS;
  },

  // Async read directly from database
  fetchRoadmaps: async (params = {}) => {
    try {
      const res = await api.career.getRoadmaps(params);
      if (res?.data && Array.isArray(res.data) && res.data.length > 0) {
        inMemoryRoadmaps = res.data;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data));
        return res.data;
      }
    } catch (err) {
      console.warn("[roadmapsStore] Fetch failed, falling back to cache:", err);
    }
    return roadmapsStore.getRoadmaps();
  },

  // Add roadmap to database
  addRoadmap: async (roadmap) => {
    try {
      const res = await api.career.createRoadmap(roadmap);
      const created = res?.data || {
        ...roadmap,
        id: roadmap.id || `roadmap-${Date.now()}`,
        created_at: new Date().toISOString(),
      };

      inMemoryRoadmaps = [created, ...inMemoryRoadmaps.filter((r) => r.id !== created.id)];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryRoadmaps));
      } catch { /* ignore storage errors */ }
      return created;
    } catch (e) {
      console.error("[roadmapsStore] Failed to add roadmap to database:", e);
      // Local fallback
      const fallback = {
        ...roadmap,
        id: roadmap.id || `custom-roadmap-${Date.now()}`,
        created_at: new Date().toISOString(),
      };
      inMemoryRoadmaps = [fallback, ...inMemoryRoadmaps];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryRoadmaps));
      } catch { /* ignore storage errors */ }
      return fallback;
    }
  },

  // Update existing roadmap in database
  updateRoadmap: async (id, updates) => {
    try {
      const res = await api.career.updateRoadmap(id, updates);
      const updated = res?.data || { ...updates, id };
      inMemoryRoadmaps = inMemoryRoadmaps.map((r) => (r.id === id ? { ...r, ...updated } : r));
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryRoadmaps));
      } catch { /* ignore storage errors */ }
      return updated;
    } catch (e) {
      console.warn("[roadmapsStore] Failed to update roadmap in database, using local fallback:", e);
      inMemoryRoadmaps = inMemoryRoadmaps.map((r) => (r.id === id ? { ...r, ...updates } : r));
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryRoadmaps));
      } catch { /* ignore storage errors */ }
      return inMemoryRoadmaps.find((r) => r.id === id);
    }
  },

  // Delete roadmap from database
  deleteRoadmap: async (id) => {
    try {
      await api.career.deleteRoadmap(id);
    } catch (e) {
      console.warn("[roadmapsStore] Backend delete warning:", e.message);
    }

    inMemoryRoadmaps = inMemoryRoadmaps.filter((r) => r.id !== id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryRoadmaps));
    } catch { /* ignore storage errors */ }
    return true;
  },
};
