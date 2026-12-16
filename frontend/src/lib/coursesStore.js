import { api } from "@/lib/api";

let inMemoryCourses = [];

export const coursesStore = {
  getCourses: () => inMemoryCourses,

  fetchCourses: async (params = {}) => {
    try {
      const res = await api.courses.list(params);
      if (res?.data && Array.isArray(res.data)) {
        inMemoryCourses = res.data;
        return res.data;
      }
    } catch (err) {
      console.warn("[coursesStore] Fetch failed:", err);
    }
    return inMemoryCourses;
  },

  addCourse: async (course) => {
    const res = await api.courses.create(course);
    const created = res?.data || {
      ...course,
      id: course.id || `course-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    inMemoryCourses = [
      created,
      ...inMemoryCourses.filter((c) => c.id !== created.id),
    ];
    return created;
  },

  deleteCourse: async (id) => {
    await api.courses.delete(id);
    inMemoryCourses = inMemoryCourses.filter((c) => c.id !== id);
    return true;
  },
};
