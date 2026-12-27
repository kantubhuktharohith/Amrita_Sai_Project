/**
 * Safe error handling helpers for Express routes.
 *
 * Pattern used across the backend:
 * 1. Always log full error details privately on the server (`logPrivateError`).
 * 2. Always return a clean, user-friendly message to the browser (`sendGenericError`)
 *    so stack traces, SQL messages, or internal keys never leak to users.
 */

export const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again.";
export const GENERIC_RATE_LIMIT_MESSAGE = "Too many requests. Please wait a moment and try again.";

/**
 * Logs structured error details (timestamp, route context, request metadata, stack)
 * to server stderr for debugging.
 */
export function logPrivateError(context, error, req = null) {
  const entry = {
    time: new Date().toISOString(),
    context,
    ...(req && {
      request: {
        method: req.method,
        path: req.originalUrl || req.url,
        ip: req.ip || req.socket?.remoteAddress || "unknown",
        userId: req.user?.id || null,
      },
    }),
    error:
      error instanceof Error
        ? {
            name: error.name,
            message: error.message,
            code: error.code,
            status: error.status,
            stack: error.stack,
          }
        : error,
  };

  console.error(`[error] ${context}`, JSON.stringify(entry));
}

/**
 * Logs an error privately and sends a safe JSON response `{ success: false, error }`.
 * Defaults to HTTP 500 if the provided status is outside 400-599.
 */
export function sendGenericError(
  res,
  error,
  { context = "UnhandledError", status = 500, req = null, message = null } = {},
) {
  logPrivateError(context, error, req);
  const code = status >= 400 && status <= 599 ? status : 500;
  const text = typeof message === "string" && message.trim()
    ? message.trim()
    : GENERIC_ERROR_MESSAGE;

  return res.status(code).json({
    success: false,
    error: text,
  });
}
