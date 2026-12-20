export function notFound(req, res, next) {
  res.status(404);
  const error = new Error(`Route not found: ${req.originalUrl}`);
  error.status = 404;
  error.code = "NOT_FOUND";
  next(error);
}

export function errorHandler(err, req, res, next) {
  const isProduction = process.env.NODE_ENV === "production";

  let status =
    err.statusCode ||
    err.status ||
    (res.statusCode && res.statusCode !== 200 ? res.statusCode : null) ||
    500;

  if (err.name === "ValidationError" || err.name === "CastError") {
    status = 400;
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    status = 401;
  } else if (err.code === 11000) {
    status = 409;
  } else if (err.type === "entity.parse.failed" || err instanceof SyntaxError) {
    status = 400;
  }

  status = status >= 400 && status <= 599 ? status : 500;
  const isServerError = status >= 500;

  if (isServerError) {
    console.error("Unexpected server error:", {
      method: req.method,
      path: req.originalUrl,
      status,
      message: err.message,
      stack: err.stack
    });
  }

  let message;
  if (isServerError) {
    message = isProduction ? "An unexpected error occurred" : err.message || "Server error";
  } else if (status === 400) {
    message = err.name === "ValidationError" || err.name === "CastError" || err.type === "entity.parse.failed"
      ? "Invalid request"
      : err.message || "Invalid request";
  } else if (status === 401) {
    message = err.message || "Authentication required";
  } else if (status === 403) {
    message = err.message || "Forbidden";
  } else if (status === 404) {
    message = err.code === "NOT_FOUND"
      ? (isProduction ? "Route not found" : err.message || "Route not found")
      : err.message || "Resource not found";
  } else if (status === 409) {
    message = err.code === 11000 ? "A record with this value already exists" : err.message || "Conflict";
  } else {
    message = isProduction ? "Request could not be completed" : err.message || "Request could not be completed";
  }

  res.status(status).json({
    message,
    ...(!isProduction && err.stack ? { stack: err.stack } : {})
  });
}
