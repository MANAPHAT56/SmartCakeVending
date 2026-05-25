import { error as sendError } from '../utils/apiResponse.js';

export function notFoundHandler(req, res) {
  sendError(res, `Route ${req.method} ${req.originalUrl} not found`, 404, 'NOT_FOUND');
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.statusCode ?? 500;
  const code = err.code ?? 'INTERNAL_ERROR';
  const message = err.message ?? 'An unexpected error occurred';

  if (process.env.NODE_ENV === 'development') {
    console.error(err);
  }

  sendError(res, message, statusCode, code);
}
