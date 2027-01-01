import {
  ApiError,
  NETWORK_ERROR,
  getStoredSession,
  getStoredToken,
  request,
  setStoredSession,
} from "./core";

export const authApi = {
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
};

export const uploadApi = {
  async uploadFile(file, bucket = "notes") {
    const MAX_BYTES = 50 * 1024 * 1024;
    const DIRECT_UPLOAD_THRESHOLD = 10 * 1024 * 1024;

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
};
