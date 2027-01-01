export const IMAGE_EXTS = ["png", "jpg", "jpeg", "webp", "gif"];
export const OFFICE_EXTS = ["doc", "ppt", "pptx", "xls", "xlsx"];

export function getExtension(raw, isUrl = false) {
  if (!raw) return "";
  let target = String(raw).trim();
  if (isUrl) {
    try {
      target = new URL(target, window.location.origin).pathname.split("/").pop() || "";
    } catch {
      target = target.split(/[?#]/)[0];
    }
  }
  const dotIdx = target.lastIndexOf(".");
  return dotIdx !== -1 ? target.slice(dotIdx + 1).toLowerCase() : "";
}

export function safeDestroy(obj) {
  try {
    Promise.resolve(obj?.destroy?.()).catch(() => {});
  } catch {
    // ignore destroy error
  }
}

export function safeCancel(task) {
  try {
    task?.cancel?.();
  } catch {
    // ignore cancel error
  }
}
