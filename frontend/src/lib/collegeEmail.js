export const ALLOWED_COLLEGE_EMAIL_DOMAIN = (
  import.meta.env.VITE_ALLOWED_COLLEGE_EMAIL_DOMAIN || "amritasai.org.in"
)
  .trim()
  .toLowerCase()
  .replace(/^@+/, "");

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const COLLEGE_EMAIL_REGEX = new RegExp(
  `^[^@\\s]+@${escapeRegex(ALLOWED_COLLEGE_EMAIL_DOMAIN)}$`,
  "i"
);

export function isCollegeEmail(email) {
  if (!email || typeof email !== "string") return false;
  return COLLEGE_EMAIL_REGEX.test(email.trim().toLowerCase());
}

export const ALLOWED_ADMIN_EMAILS = new Set(
  (import.meta.env.VITE_ALLOWED_ADMIN_EMAILS || "kantubhuktharohith@gmail.com,sanjeevchintala111@gmail.com")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

export function isAllowedAdminEmail(email) {
  if (!email || typeof email !== "string") return false;
  return ALLOWED_ADMIN_EMAILS.has(email.trim().toLowerCase());
}

export function getCollegeEmailErrorMessage() {
  return `Only college student emails (@${ALLOWED_COLLEGE_EMAIL_DOMAIN}) are allowed.`;
}
