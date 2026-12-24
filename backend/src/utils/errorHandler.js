export const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again.";
export const GENERIC_RATE_LIMIT_MESSAGE = "Too many requests. Please wait a moment and try again.";

/**
 * Logs error details privately on the server (never sent to clients).
 */
export function logPrivateError(context, error, req = null) {
  const timestamp = new Date().toISOString();
  const requestInfo = req
    ? {
        method: req.method,
        path: req.originalUrl || req.url,
        ip: req.ip || req.socket?.remoteAddress || "unknown",
        userId: req.user?.id || null,
      }
    : undefined;

  const errorDetails =
    error instanceof Error
      ? {
          name: error.name,
          message: error.message,
          code: error.code,
          status: error.status,
          stack: error.stack,
        }
      : typeof error === "object" && error !== null
        ? error
        : { message: String(error) };

  console.error(
    `[PRIVATE_ERROR] [${timestamp}] ${context}`,
    JSON.stringify({
      ...(requestInfo ? { request: requestInfo } : {}),
      error: errorDetails,
    }),
  );
}

/**
 * Logs the full error privately and sends a safe, user-friendly error response.
 * Pass `message` to give the client a clear, actionable message without leaking internals.
 */
export function sendGenericError(
  res,
  error,
  { context = "UnhandledError", status = 500, req = null, message = null } = {},
) {
  logPrivateError(context, error, req);
  const safeStatus =
    Number.isInteger(status) && status >= 400 && status <= 599 ? status : 500;
  const safeMessage =
    typeof message === "string" && message.trim()
      ? message.trim()
      : GENERIC_ERROR_MESSAGE;
  return res.status(safeStatus).json({
    success: false,
    error: safeMessage,
  });
}
