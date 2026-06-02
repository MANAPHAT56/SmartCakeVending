import { createClient } from 'redis';
import { logApplication } from '../services/loggingService.js';

let redisClient = null;
let redisConnectPromise = null;

export function getRedisUrl() {
  return process.env.REDIS_URL ?? 'redis://localhost:6379';
}

export async function connectRedis() {
  if (redisClient?.isOpen) {
    return redisClient;
  }

  if (!redisClient) {
    redisClient = createClient({
      url: getRedisUrl(),
      socket: {
        reconnectStrategy: (retries) => Math.min(retries * 100, 3000),
      },
    });

    redisClient.on('error', (err) => {
      logApplication('error', 'redis.error', 'Redis client error', {
        message: err.message,
      });
    });
  }

  if (!redisConnectPromise) {
    redisConnectPromise = redisClient.connect()
      .then(() => {
        logApplication('info', 'redis.connected', 'Redis client connected', {
          url: getRedisUrl(),
        });
        return redisClient;
      })
      .finally(() => {
        redisConnectPromise = null;
      });
  }

  return redisConnectPromise;
}

export async function getRedisClient() {
  return connectRedis();
}

export async function disconnectRedis() {
  if (!redisClient) {
    return;
  }

  if (redisClient.isOpen) {
    await redisClient.quit();
  }

  redisClient = null;
  redisConnectPromise = null;
}
