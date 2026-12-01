import { api } from "@/lib/api";

const STORAGE_KEY = "campusorbit_custom_courses";

let inMemoryCourses = [];
try {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    inMemoryCourses = JSON.parse(stored);
  }
} catch {
  inMemoryCourses = [];
}

// Background initial sync with database
(async () => {
  try {
    const res = await api.courses.list();
    if (res?.data && Array.isArray(res.data)) {
      inMemoryCourses = res.data;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data));
    }
  } catch (err) {
    console.debug("[coursesStore] Initial background fetch:", err.message);
  }
})();

export const coursesStore = {
  // Synchronous read (returns cached database courses)
  getCourses: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch { /* ignore storage errors */ }
    return inMemoryCourses;
  },

  // Async read directly from database
  fetchCourses: async (params = {}) => {
    try {
      const res = await api.courses.list(params);
      if (res?.data && Array.isArray(res.data)) {
        inMemoryCourses = res.data;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data));
        return res.data;
      }
    } catch (err) {
      console.warn("[coursesStore] Fetch failed, falling back to cache:", err);
    }
    return coursesStore.getCourses();
  },

  // Add course to database
  addCourse: async (course) => {
    try {
      const res = await api.courses.create(course);
      const created = res?.data || {
        ...course,
        id: course.id || `course-${Date.now()}`,
        created_at: new Date().toISOString(),
      };

      inMemoryCourses = [created, ...inMemoryCourses.filter((c) => c.id !== created.id)];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryCourses));
      return created;
    } catch (e) {
      console.error("[coursesStore] Failed to add course to database:", e);
      // Local fallback
      const fallback = {
        ...course,
        id: course.id || `custom-course-${Date.now()}`,
        created_at: new Date().toISOString(),
      };
      inMemoryCourses = [fallback, ...inMemoryCourses];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryCourses));
      return fallback;
    }
  },

  // Delete course from database
  deleteCourse: async (id) => {
    try {
      await api.courses.delete(id);
    } catch (e) {
      console.warn("[coursesStore] Backend delete warning:", e.message);
    }

    inMemoryCourses = inMemoryCourses.filter((c) => c.id !== id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryCourses));
    } catch { /* ignore storage errors */ }
    return true;
  },
};
