/**
 * Unified Client API module for CampusOrbit (Amrita Sai Study Hub).
 *
 * Every HTTP call from React pages goes through this file so that:
 * - Auth tokens (`Bearer <jwt>`) are attached automatically.
 * - HTTP error codes are converted into safe, user-friendly `ApiError` messages.
 * - Base URL `/api` is proxied to the Express backend (`http://localhost:5000`) by Vite.
 */

import { recordNoteDownload } from "./noteDownloadHistory";

const API_BASE = "/api";
const TOKEN_KEY = "amrita_auth_token";
const SESSION_KEY = "amrita_auth_session";

// Error Handling & Friendly Status Messages

export const GENERIC_USER_ERROR = "Something went wrong. Please try again.";
export const RATE_LIMIT_ERROR = "Too many requests. Please wait a moment and try again.";
export const NETWORK_ERROR =
  "Unable to reach the server. Please check your internet connection and try again.";

const STATUS_FALLBACK_MESSAGES = {
  400: "Please check your input and try again.",
  401: "Your session has expired. Please sign in again.",
  403: "You do not have permission to perform this action.",
  404: "The requested resource could not be found.",
  405: "This action is not supported.",
  408: "The request timed out. Please try again.",
  409: "This item already exists or conflicts with existing data.",
  413: "The uploaded file is too large. Please choose a smaller file.",
  415: "This file type is not supported.",
  422: "Some submitted details are invalid. Please review and try again.",
  429: RATE_LIMIT_ERROR,
  500: "A server error occurred. Please try again in a moment.",
  502: "The server is temporarily unavailable. Please try again shortly.",
  503: "The service is temporarily unavailable. Please try again shortly.",
  504: "The server took too long to respond. Please try again.",
};

export class ApiError extends Error {
  constructor(message, { status = 0, data = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export function getStatusErrorMessage(status) {
  return STATUS_FALLBACK_MESSAGES[status] || GENERIC_USER_ERROR;
}

export function getErrorMessage(error, fallback = GENERIC_USER_ERROR) {
  if (!error) return fallback;

  const raw = typeof error === "string" ? error : error?.message;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return fallback;

    // Friendly network failure message for browser fetch errors
    if (
      /failed to fetch|networkerror|load failed|network request failed/i.test(
        trimmed,
      )
    ) {
      return NETWORK_ERROR;
    }

    // Never expose raw HTML error pages or stack traces in a toast
    if (trimmed.startsWith("<") || trimmed.includes("\n    at ")) {
      return fallback;
    }

    return trimmed;
  }

  return fallback;
}

// Kept for backward compatibility across existing imports; now returns clear, safe error messages.
export function getGenericErrorMessage(error, fallback = GENERIC_USER_ERROR) {
  return getErrorMessage(error, fallback);
}

// Local Session Storage Helpers

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || null;
}

export function setStoredSession(session) {
  if (session?.access_token) {
    localStorage.setItem(TOKEN_KEY, session.access_token);
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(SESSION_KEY);
  }
}

export function getStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Core Request & Query Helpers

/**
 * Builds a URL query string from a plain object, skipping empty values.
 * Pass `{ excludeAll: true }` to also skip the UI sentinel value `"All"`.
 */
function buildQueryString(params = {}, { excludeAll = false } = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    const isEmpty = value === undefined || value === null || value === "";
    if (!isEmpty && !(excludeAll && value === "All")) {
      query.append(key, value);
    }
  });
  const encoded = query.toString();
  return encoded ? `?${encoded}` : "";
}

async function request(endpoint, options = {}) {
  const token = getStoredToken();
  const headers = {
    ...(options.headers || {}),
  };

  if (token && !headers["Authorization"]) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // If not FormData, default to JSON content-type
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  let res;
  try {
    res = await fetch(
      `${API_BASE}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`,
      {
        ...options,
        credentials: options.credentials || "include",
        headers,
      },
    );
  } catch (err) {
    if (err?.name === "AbortError") {
      throw err;
    }
    throw new ApiError(NETWORK_ERROR, { status: 0 });
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const serverMessage =
      (typeof data?.error === "string" && data.error.trim()) ||
      (typeof data?.message === "string" && data.message.trim()) ||
      "";
    const message = serverMessage || getStatusErrorMessage(res.status);
    throw new ApiError(message, { status: res.status, data });
  }

  return data;
}

// Public API Client (grouped by backend feature route)

export const api = {
  // Generic HTTP shortcuts
  get: (endpoint) => request(endpoint, { method: "GET" }),
  post: (endpoint, body) =>
    request(endpoint, { method: "POST", body: JSON.stringify(body) }),
  put: (endpoint, body) =>
    request(endpoint, { method: "PUT", body: JSON.stringify(body) }),
  delete: (endpoint, body) =>
    request(endpoint, {
      method: "DELETE",
      body: body ? JSON.stringify(body) : undefined,
    }),

  // Health & Stats
  checkHealth: () => request("/health"),
  getStats: () => request("/stats"),

  // Auth API (student signup & Google OAuth restricted to @amritasai.org.in)
  auth: {
    async signup({ email, password, fullName, department, year }) {
      const res = await request("/auth/signup", {
        method: "POST",
        body: JSON.stringify({ email, password, fullName, department, year }),
      });
      if (res.session) setStoredSession(res.session);
      return res;
    },

    async login({ email, password }) {
      const res = await request("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (res.session) setStoredSession(res.session);
      return res;
    },

    async adminLogin({ identifier, password }) {
      const res = await request("/auth/admin-login", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      });
      if (res.session) setStoredSession(res.session);
      return res;
    },

    async libraryAdminLogin({ identifier, password }) {
      const res = await request("/auth/library-admin-login", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      });
      if (res.session) setStoredSession(res.session);
      return res;
    },

    isLibraryAdmin() {
      return request("/auth/is-library-admin");
    },

    async getGoogleOAuthUrl(redirectTo) {
      const targetRedirect =
        redirectTo ||
        (typeof window !== "undefined"
          ? `${window.location.origin}/auth/callback`
          : undefined);
      const query = targetRedirect
        ? `?redirectTo=${encodeURIComponent(targetRedirect)}`
        : "";
      return request(`/auth/google${query}`);
    },

    async exchangeOAuthCode(code) {
      const res = await request("/auth/callback", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      if (res.session) setStoredSession(res.session);
      return res;
    },

    async syncOAuthSession({ access_token, refresh_token, expires_in }) {
      const res = await request("/auth/callback", {
        method: "POST",
        body: JSON.stringify({ access_token, refresh_token, expires_in }),
      });
      if (res.session) setStoredSession(res.session);
      return res;
    },

    async logout() {
      try {
        await request("/auth/logout", { method: "POST" });
      } finally {
        setStoredSession(null);
      }
    },

    async getSession() {
      const token = getStoredToken();
      const storedSession = getStoredSession();
      const refreshToken = storedSession?.refresh_token;
      if (!token && !refreshToken) return { user: null, session: null };
      try {
        const res = await request("/auth/session", {
          headers: refreshToken ? { "X-Refresh-Token": refreshToken } : {},
        });
        if (res.session) {
          const mergedSession = {
            ...res.session,
            refresh_token: res.session.refresh_token || refreshToken,
          };
          setStoredSession(mergedSession);
          return { ...res, session: mergedSession };
        }
        setStoredSession(null);
        return res;
      } catch (err) {
        console.warn(
          "[auth] Session verification failed, keeping cached session:",
          err?.message,
        );
        return {
          user: storedSession?.user || null,
          session: storedSession || null,
        };
      }
    },

    async isAdmin() {
      const token = getStoredToken();
      if (!token) return false;
      try {
        const res = await request("/auth/is-admin");
        return !!res.isAdmin;
      } catch {
        return false;
      }
    },

    async resetPassword(email) {
      return request("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
    },
  },

  // Upload API (Multipart for small files, direct signed URL for large files up to 50MB)
  upload: {
    async uploadFile(file, bucket = "notes") {
      const MAX_BYTES = 50 * 1024 * 1024; // 50MB
      const DIRECT_UPLOAD_THRESHOLD = 10 * 1024 * 1024; // 10MB

      if (file?.size > MAX_BYTES) {
        throw new ApiError(
          "The uploaded file is too large (max 50 MB). Please choose a smaller file.",
          { status: 413 },
        );
      }

      if (file?.size > DIRECT_UPLOAD_THRESHOLD) {
        const signed = await request("/upload/signed-url", {
          method: "POST",
          body: JSON.stringify({ fileName: file.name, bucket }),
        });

        let putRes;
        try {
          putRes = await fetch(signed.signedUrl, {
            method: "PUT",
            headers: {
              "Content-Type": file.type || "application/octet-stream",
            },
            body: file,
          });
        } catch {
          throw new ApiError(NETWORK_ERROR, { status: 0 });
        }

        if (!putRes.ok) {
          throw new ApiError(
            "Failed to upload the file to storage. Please try again.",
            { status: putRes.status },
          );
        }

        return {
          success: true,
          url: signed.url,
          path: signed.path,
          bucket: signed.bucket,
          fileName: signed.fileName || file.name,
          fileSize: file.size,
          fileType: signed.fileType,
        };
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("bucket", bucket);

      return request("/upload", {
        method: "POST",
        body: formData,
      });
    },

    async deleteFile(path, bucket = "notes") {
      return request("/upload", {
        method: "DELETE",
        body: JSON.stringify({ path, bucket }),
      });
    },
  },

  // Notes API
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

  // Exam Papers API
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

  // Question Banks API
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

  // Profiles API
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

  // Admin API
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

  // Visual Represent API
  visualRepresent: {
    list: () => request("/visual-represent"),
    create: (data) =>
      request("/visual-represent", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    delete: (id) =>
      request(`/visual-represent/${id}`, { method: "DELETE" }),
  },

  // Mock Lab Viva Question Bank API (100-question per lab dump, random non-repeating sessions)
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

  // Career & Roadmaps API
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

  // Convenience alias mirroring the roadmap methods under `api.career`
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

  // Courses API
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

  // Library API (digital resources, physical college books, and student requests)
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

  // Student Perks API
  studentPerks: {
    list: () => request("/student-perks"),
    create: (data) =>
      request("/student-perks", { method: "POST", body: JSON.stringify(data) }),
    delete: (id) => request(`/student-perks/${id}`, { method: "DELETE" }),
  },

  // Campus Live Updates API (Exam Schedules & Upcoming Events)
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

  // News API
  news: {
    getFeed: () => request("/news"),
    getVideos: () => request("/news/videos"),
  },
};
