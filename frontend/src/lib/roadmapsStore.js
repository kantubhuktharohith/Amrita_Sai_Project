import { CAREER_PATHS } from "@/data/careerData";

const STORAGE_KEY = "campusorbit_custom_roadmaps";
const DELETED_KEY = "campusorbit_deleted_roadmaps";

export const roadmapsStore = {
  getRoadmaps: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const custom = stored ? JSON.parse(stored) : [];
      const deleted = JSON.parse(localStorage.getItem(DELETED_KEY) || "[]");

      const activeBase = CAREER_PATHS.filter((r) => !deleted.includes(r.id));
      const activeCustom = custom.filter((r) => !deleted.includes(r.id));

      return [...activeCustom, ...activeBase];
    } catch {
      return CAREER_PATHS;
    }
  },

  addRoadmap: (roadmap) => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const custom = stored ? JSON.parse(stored) : [];
      const newRoadmap = {
        ...roadmap,
        id: roadmap.id || `custom-roadmap-${Date.now()}`,
        isCustom: true,
        createdAt: new Date().toISOString(),
      };
      custom.unshift(newRoadmap);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
      return newRoadmap;
    } catch (e) {
      console.error("Failed to add roadmap:", e);
      return null;
    }
  },

  deleteRoadmap: (id) => {
    try {
      const deleted = JSON.parse(localStorage.getItem(DELETED_KEY) || "[]");
      if (!deleted.includes(id)) {
        deleted.push(id);
        localStorage.setItem(DELETED_KEY, JSON.stringify(deleted));
      }
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const custom = JSON.parse(stored).filter((r) => r.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
      }
      return true;
    } catch (e) {
      console.error("Failed to delete roadmap:", e);
      return false;
    }
  },
};
