export const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again.";
export const GENERIC_RATE_LIMIT_MESSAGE = "Too many requests. Please wait a moment and try again.";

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
