import { Code2, Layers, Cpu, BookOpen } from "lucide-react";

export const BASE_COURSES = [];

const STORAGE_KEY = "campusorbit_custom_courses";
const DELETED_KEY = "campusorbit_deleted_courses";

export const coursesStore = {
  getCourses: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const custom = stored ? JSON.parse(stored) : [];
      const deleted = JSON.parse(localStorage.getItem(DELETED_KEY) || "[]");
      
      const activeBase = BASE_COURSES.filter((c) => !deleted.includes(c.id));
      const activeCustom = custom.filter((c) => !deleted.includes(c.id));
      
      return [...activeCustom, ...activeBase];
    } catch {
      return BASE_COURSES;
    }
  },

  addCourse: (course) => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const custom = stored ? JSON.parse(stored) : [];
      const newCourse = {
        ...course,
        id: course.id || `custom-course-${Date.now()}`,
        isCustom: true,
        createdAt: new Date().toISOString(),
      };
      custom.unshift(newCourse);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
      return newCourse;
    } catch (e) {
      console.error("Failed to add course:", e);
      return null;
    }
  },

  deleteCourse: (id) => {
    try {
      // Add to deleted set
      const deleted = JSON.parse(localStorage.getItem(DELETED_KEY) || "[]");
      if (!deleted.includes(id)) {
        deleted.push(id);
        localStorage.setItem(DELETED_KEY, JSON.stringify(deleted));
      }
      // Remove from custom list
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const custom = JSON.parse(stored).filter((c) => c.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
      }
      return true;
    } catch (e) {
      console.error("Failed to delete course:", e);
      return false;
    }
  },
};
