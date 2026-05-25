import { logApiAccess } from '../services/loggingService.js';

export function accessLogMiddleware(req, res, next) {
  const startedAt = process.hrtime.bigint();

  res.on('finish', () => {
    const elapsedNs = process.hrtime.bigint() - startedAt;
    const durationMs = Number(elapsedNs / 1_000_000n);

    logApiAccess({
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs,
      clientIp: req.ip,
      userAgent: req.get('user-agent'),
    });
  });

  next();
}
