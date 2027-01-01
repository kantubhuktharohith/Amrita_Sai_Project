/**
 * Unified Client API module for CampusOrbit (Amrita Sai Study Hub).
 * Domain implementations live under `./api/` and are composed here so
 * all existing imports from `@/lib/api` remain unchanged.
 */

import { request } from "./api/core";
import { authApi, uploadApi } from "./api/authApi";
import { academicApi } from "./api/academicApi";
import { campusApi } from "./api/campusApi";

export {
  GENERIC_USER_ERROR,
  RATE_LIMIT_ERROR,
  NETWORK_ERROR,
  ApiError,
  getStatusErrorMessage,
  getErrorMessage,
  getGenericErrorMessage,
  getStoredToken,
  setStoredSession,
  getStoredSession,
} from "./api/core";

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

  auth: authApi,
  upload: uploadApi,
  ...academicApi,
  ...campusApi,
};
