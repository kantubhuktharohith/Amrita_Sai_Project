import { recordNoteDownload } from "../noteDownloadHistory";
import { buildQueryString, request } from "./core";

export const academicApi = {
  notes: {
    list: (params = {}, options = {}) =>
      request(`/notes${buildQueryString(params)}`, options),
    get: (id, options = {}) => request(`/notes/${id}`, options),
    create: (data) =>
      request("/notes", { method: "POST", body: JSON.stringify(data) }),
    update: (id, data) =>
      request(`/notes/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    delete: (id) => request(`/notes/${id}`, { method: "DELETE" }),
    download: (id) => {
      recordNoteDownload(id);
      return request(`/notes/${id}/download`, { method: "POST" });
    },
    getDriveLink: (options = {}) => request("/notes/drive-link", options),
    updateDriveLink: (payload) =>
      request("/notes/drive-link", {
        method: "PUT",
        body: JSON.stringify(
          typeof payload === "string" ? { driveUrl: payload } : payload,
        ),
      }),
  },

  examPapers: {
    list: (params = {}, options = {}) =>
      request(`/exam-papers${buildQueryString(params)}`, options),
    get: (id, options = {}) => request(`/exam-papers/${id}`, options),
    create: (data) =>
      request("/exam-papers", { method: "POST", body: JSON.stringify(data) }),
    update: (id, data) =>
      request(`/exam-papers/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    delete: (id) => request(`/exam-papers/${id}`, { method: "DELETE" }),
    download: (id) =>
      request(`/exam-papers/${id}/download`, { method: "POST" }),
  },

  questionBanks: {
    list: (params = {}, options = {}) =>
      request(`/question-banks${buildQueryString(params)}`, options),
    get: (id, options = {}) => request(`/question-banks/${id}`, options),
    create: (data) =>
      request("/question-banks", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    delete: (id) => request(`/question-banks/${id}`, { method: "DELETE" }),
    download: (id) =>
      request(`/question-banks/${id}/download`, { method: "POST" }),
  },

  profiles: {
    list: () => request("/profiles"),
    get: (userId) => request(`/profiles/${userId}`),
    update: (userId, data) =>
      request(`/profiles/${userId}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    getActivity: (userId) => request(`/profiles/${userId}/activity`),
    syncActivity: (userId, data) =>
      request(`/profiles/${userId}/activity`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),
  },

  admin: {
    allUploads: () => request("/admin/all-uploads"),
    updateNoteStatus: (id, status) =>
      request(`/admin/notes/${id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      }),
    updatePaperStatus: (id, status) =>
      request(`/admin/exam-papers/${id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      }),
    getStudents: () => request("/admin/students"),
    getStudentTracking: () => request("/admin/student-tracking"),
    createStudent: (data) =>
      request("/admin/students", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    importStudents: (file) => {
      const formData = new FormData();
      formData.append("file", file);
      return request("/admin/students/import", {
        method: "POST",
        body: formData,
      });
    },
    deleteStudent: (id) =>
      request(`/admin/students/${id}`, { method: "DELETE" }),
    createUser: (data) =>
      request("/admin/create-user", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    getAiSettings: () => request("/admin/ai-settings"),
    updateAiSettings: (payload) =>
      request("/admin/ai-settings", {
        method: "PATCH",
        body: JSON.stringify(
          typeof payload === "boolean" ? { globalAiEnabled: payload } : payload,
        ),
      }),
    updateStudentAiAccess: (userId, aiEnabled) =>
      request(`/admin/students/${encodeURIComponent(userId)}/ai-access`, {
        method: "PATCH",
        body: JSON.stringify({ aiEnabled }),
      }),
  },

  visualRepresent: {
    list: () => request("/visual-represent"),
    create: (data) =>
      request("/visual-represent", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    delete: (id) => request(`/visual-represent/${id}`, { method: "DELETE" }),
  },

  viva: {
    list: (params = {}) =>
      request(`/viva${buildQueryString(params, { excludeAll: true })}`),
    getSession: (params = {}) =>
      request(`/viva/session${buildQueryString(params, { excludeAll: true })}`),
    create: (data) =>
      request("/viva", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    bulkDump: ({ questions, replace = false }) =>
      request("/viva/bulk", {
        method: "POST",
        body: JSON.stringify({ questions, replace }),
      }),
    getSettings: () => request("/viva/settings"),
    updateSettings: (data) =>
      request("/viva/settings", {
        method: "PUT",
        body: JSON.stringify(data),
      }),
    delete: (id) => request(`/viva/${id}`, { method: "DELETE" }),
    deleteAll: (params = {}) =>
      request(`/viva${buildQueryString(params, { excludeAll: true })}`, {
        method: "DELETE",
      }),
  },
};
