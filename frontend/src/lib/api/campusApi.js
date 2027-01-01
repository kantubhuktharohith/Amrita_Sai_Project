import { buildQueryString, request } from "./core";

export const campusApi = {
  career: {
    getCategories: () => request("/career/categories"),
    getCategoryById: (id) => request(`/career/categories/${id}`),
    getRoadmaps: (params = {}) =>
      request(`/career/roadmaps${buildQueryString(params)}`),
    createRoadmap: (data) =>
      request("/career/roadmaps", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    updateRoadmap: (id, data) =>
      request(`/career/roadmaps/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    deleteRoadmap: (id) =>
      request(`/career/roadmaps/${id}`, { method: "DELETE" }),
    getAiStatus: () => request("/career/ai-status"),
    generateRoadmap: ({ topic, category, experienceLevel, focusArea } = {}) =>
      request("/career/roadmaps/generate", {
        method: "POST",
        body: JSON.stringify({ topic, category, experienceLevel, focusArea }),
      }),
    analyzeRoadmapImage: ({
      file,
      imageBase64,
      mimeType,
      imageUrl,
      fileName,
      hintTitle,
      hintCategory,
    } = {}) => {
      if (file instanceof File) {
        const formData = new FormData();
        formData.append("file", file);
        if (hintTitle) formData.append("hintTitle", hintTitle);
        if (hintCategory) formData.append("hintCategory", hintCategory);
        return request("/career/roadmaps/analyze-image", {
          method: "POST",
          body: formData,
        });
      }
      return request("/career/roadmaps/analyze-image", {
        method: "POST",
        body: JSON.stringify({
          imageBase64,
          mimeType,
          imageUrl,
          fileName,
          hintTitle,
          hintCategory,
        }),
      });
    },
    getInterviewPrep: () => request("/career/interview-prep"),
    getAiAccess: () => request("/career/ai-access"),
    getResumeAnalyzeUsage: () => request("/career/resume/usage"),
    analyzeResume: (resume, fileName = "") =>
      request("/career/resume/analyze", {
        method: "POST",
        body: JSON.stringify({ resume, fileName }),
      }),
    mockInterview: {
      getUsage: () => request("/career/mock-interview/usage"),
      suggestRoles: (payload) =>
        request("/career/mock-interview/suggest-roles", {
          method: "POST",
          body: JSON.stringify(payload),
        }),
      start: (payload) =>
        request("/career/mock-interview/start", {
          method: "POST",
          body: JSON.stringify(payload),
        }),
      evaluate: (payload) =>
        request("/career/mock-interview/evaluate", {
          method: "POST",
          body: JSON.stringify(payload),
        }),
      chat: (payload) =>
        request("/career/mock-interview/chat", {
          method: "POST",
          body: JSON.stringify(payload),
        }),
      summary: (payload) =>
        request("/career/mock-interview/summary", {
          method: "POST",
          body: JSON.stringify(payload),
        }),
    },
  },

  roadmaps: {
    list: (params = {}) =>
      request(`/career/roadmaps${buildQueryString(params)}`),
    create: (data) =>
      request("/career/roadmaps", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    update: (id, data) =>
      request(`/career/roadmaps/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    delete: (id) => request(`/career/roadmaps/${id}`, { method: "DELETE" }),
  },

  courses: {
    list: (params = {}) => request(`/courses${buildQueryString(params)}`),
    create: (data) =>
      request("/courses", { method: "POST", body: JSON.stringify(data) }),
    generateModules: (data) =>
      request("/courses/generate-modules", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    delete: (id) => request(`/courses/${id}`, { method: "DELETE" }),
  },

  library: {
    list: (params = {}, options = {}) =>
      request(`/library${buildQueryString(params)}`, options),
    getCollegeBooks: (params = {}, options = {}) =>
      request(`/library/college-books${buildQueryString(params)}`, options),
    importCollegeBooks: (file) => {
      const formData = new FormData();
      formData.append("file", file);
      return request("/library/college-books/import", {
        method: "POST",
        body: formData,
      });
    },
    addCollegeBook: (data) =>
      request("/library/college-books", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    updateCollegeBook: (id, data) =>
      request(`/library/college-books/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    deleteCollegeBook: (id) =>
      request(`/library/college-books/${id}`, { method: "DELETE" }),
    requestBook: (data) =>
      request("/library/requests", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    getMyRequests: () => request("/library/requests/mine"),
    cancelRequest: (id) =>
      request(`/library/requests/${id}/cancel`, { method: "POST" }),
    getAdminStats: () => request("/library/admin/stats"),
    getAdminRequests: (params = {}) =>
      request(`/library/admin/requests${buildQueryString(params)}`),
    updateAdminRequest: (id, data) =>
      request(`/library/admin/requests/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    create: (data) =>
      request("/library", { method: "POST", body: JSON.stringify(data) }),
    delete: (id) => request(`/library/${id}`, { method: "DELETE" }),
  },

  studentPerks: {
    list: () => request("/student-perks"),
    create: (data) =>
      request("/student-perks", { method: "POST", body: JSON.stringify(data) }),
    delete: (id) => request(`/student-perks/${id}`, { method: "DELETE" }),
  },

  campusUpdates: {
    list: (params = {}) =>
      request(`/campus-updates${buildQueryString(params)}`),
    create: (data) =>
      request("/campus-updates", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    update: (id, data) =>
      request(`/campus-updates/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    delete: (id) => request(`/campus-updates/${id}`, { method: "DELETE" }),
  },

  news: {
    getFeed: () => request("/news"),
    getVideos: () => request("/news/videos"),
  },
};
