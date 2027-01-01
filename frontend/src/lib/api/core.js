const API_BASE = "/api";
const TOKEN_KEY = "amrita_auth_token";
const SESSION_KEY = "amrita_auth_session";

export const GENERIC_USER_ERROR = "Something went wrong. Please try again.";
export const RATE_LIMIT_ERROR =
  "Too many requests. Please wait a moment and try again.";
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

    if (
      /failed to fetch|networkerror|load failed|network request failed/i.test(
        trimmed,
      )
    ) {
      return NETWORK_ERROR;
    }

    if (trimmed.startsWith("<") || trimmed.includes("\n    at ")) {
      return fallback;
    }

    return trimmed;
  }

  return fallback;
}

export function getGenericErrorMessage(error, fallback = GENERIC_USER_ERROR) {
  return getErrorMessage(error, fallback);
}

export function getStoredToken() {
  return sessionStorage.getItem(TOKEN_KEY) || null;
}

export function setStoredSession(session) {
  // Remove any legacy tokens left in localStorage from older sessions.
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(SESSION_KEY);

  if (session?.access_token) {
    sessionStorage.setItem(TOKEN_KEY, session.access_token);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }
}

export function getStoredSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function buildQueryString(params = {}, { excludeAll = false } = {}) {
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

export async function request(endpoint, options = {}) {
  const token = getStoredToken();
  const headers = {
    ...(options.headers || {}),
  };

  if (token && !headers["Authorization"]) {
    headers["Authorization"] = `Bearer ${token}`;
  }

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
