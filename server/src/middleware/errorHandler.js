/**
 * Centralized error handling.
 * Any error thrown in a controller ends up here so we always
 * send a clean JSON response instead of crashing.
 */

// 404 - route not found
export function notFound(req, res, next) {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
}

// General error handler (must have 4 arguments)
export function errorHandler(err, req, res, next) {
  console.error("🔥 Error:", err.message);

  let status = err.statusCode || 500;
  let message = err.message || "Server error";

  // Duplicate key (e.g. email already registered)
  if (err.code === 11000) {
    status = 400;
    message = `Duplicate value for: ${Object.keys(err.keyValue).join(", ")}`;
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  }

  // Bad ObjectId
  if (err.name === "CastError") {
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  res.status(status).json({ message });
}

/**
 * Wraps an async controller so we don't need try/catch everywhere.
 * Any rejected promise is forwarded to errorHandler.
 */
export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}
