// Common error format for every service: { error: "CODE", message: "..." } + HTTP status.
class ApiError extends Error {
  constructor(status, code, message, extra) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

// Lets async controllers throw: the error goes to errorHandler instead of crashing the process.
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const notFound = (req, res, next) =>
  next(new ApiError(404, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} introuvable.`));

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'Erreur interne.';
  if (err.name === 'ValidationError') {          // Mongoose schema validation
    status = 400; code = 'VALIDATION_ERROR';
    message = Object.values(err.errors).map((e) => e.message).join(' ');
  } else if (err.name === 'CastError') {         // bad ObjectId
    status = 400; code = 'INVALID_ID'; message = `Identifiant invalide : ${err.value}`;
  } else if (err.code === 11000) {               // unique index
    status = 409; code = 'DUPLICATE'; message = `Déjà existant : ${Object.keys(err.keyValue || {}).join(', ')}`;
  } else if (err.type === 'entity.parse.failed') {
    status = 400; code = 'INVALID_JSON'; message = 'Corps JSON invalide.';
  }
  if (status >= 500) console.error(`[error] ${req.method} ${req.originalUrl}`, err);
  res.status(status).json({ error: code, message, ...(err.extra || {}) });
}

module.exports = { ApiError, asyncHandler, notFound, errorHandler };
