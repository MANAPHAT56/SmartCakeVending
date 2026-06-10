import { getRedisClient } from '../lib/redis.js';

const MAX_REQUESTS = 12;
const WINDOW_SECONDS = 60;

export async function paymentRateLimit(req, res, next) {
  try {
    const machineId = req.kioskMachine?.id;
    if (!machineId) return next();

    const redis = await getRedisClient();
    const key = `ratelimit:machine:${machineId}`;

    const pipeline = redis.multi();
    pipeline.incr(key);
    pipeline.expire(key, WINDOW_SECONDS, 'NX');
    const [count] = await pipeline.exec();

    if (count > MAX_REQUESTS) {
      const ttl = await redis.ttl(key); // วินาทีที่เหลือใน window
      return res.status(429).json({
        success: false,
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please wait a moment and try again.',
        retryAfter: ttl > 0 ? ttl : WINDOW_SECONDS,
      });
    }

    next();
  } catch (err) {
    console.error('Rate limit error:', err);
    next(); // fail open ถ้า Redis มีปัญหา
  }
}