export function createError(message, statusCode = 500, code = 'INTERNAL_ERROR') {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}
