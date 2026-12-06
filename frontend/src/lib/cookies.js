const CONSENT_COOKIE = "amrita_cookie_consent";

export function getCookie(name) {
  if (typeof document === "undefined") return null;
  const encodedName = `${encodeURIComponent(name)}=`;
  const parts = document.cookie.split("; ");
  for (const part of parts) {
    if (part.startsWith(encodedName)) {
      return decodeURIComponent(part.slice(encodedName.length));
    }
  }
  return null;
}

export function setCookie(
  name,
  value,
  { days = 365, path = "/", sameSite = "Lax" } = {},
) {
  if (typeof document === "undefined") return;
  const maxAge = Math.max(0, Math.floor(days * 24 * 60 * 60));
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(
    value,
  )}; Max-Age=${maxAge}; Path=${path}; SameSite=${sameSite}${secure}`;
}

export function deleteCookie(name, path = "/") {
  if (typeof document === "undefined") return;
  document.cookie = `${encodeURIComponent(
    name,
  )}=; Max-Age=0; Path=${path}; SameSite=Lax`;
}

export function getCookieConsent() {
  const raw = getCookie(CONSENT_COOKIE);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setCookieConsent({ essential = true, preferences = true } = {}) {
  const payload = {
    essential: Boolean(essential),
    preferences: Boolean(preferences),
    updatedAt: new Date().toISOString(),
  };
  setCookie(CONSENT_COOKIE, JSON.stringify(payload), { days: 365 });
  return payload;
}
