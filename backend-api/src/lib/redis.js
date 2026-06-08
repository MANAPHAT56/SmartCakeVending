import { createClient } from 'redis';
import { logApplication } from '../services/loggingService.js';

let redisClient = null;
let redisSubscriber = null;
let redisConnectPromise = null;

export function getRedisUrl() {
  return process.env.REDIS_URL ?? 'redis://localhost:6379';
}

function createRedisClientInstance(role = 'default') {
  const client = createClient({
    url: getRedisUrl(),
    socket: {
      reconnectStrategy: (retries) => Math.min(retries * 100, 3000),
    },
  });

  client.on('error', (err) => {
    logApplication('error', `redis.${role}.error`, 'Redis client error', {
      message: err.message,
    });
  });

  return client;
}

export async function connectRedis() {
  if (redisClient?.isOpen && redisSubscriber?.isOpen) {
    return { client: redisClient, subscriber: redisSubscriber };
  }

  if (!redisClient) {
    redisClient = createRedisClientInstance('main');
  }
  if (!redisSubscriber) {
    redisSubscriber = createRedisClientInstance('subscriber');
  }

  if (!redisConnectPromise) {
    redisConnectPromise = Promise.all([
      redisClient.isOpen ? Promise.resolve() : redisClient.connect(),
      redisSubscriber.isOpen ? Promise.resolve() : redisSubscriber.connect(),
    ])
      .then(() => {
        logApplication('info', 'redis.connected', 'Redis clients connected', {
          url: getRedisUrl(),
        });
        return { client: redisClient, subscriber: redisSubscriber };
      })
      .finally(() => {
        redisConnectPromise = null;
      });
  }

  return redisConnectPromise;
}

export async function getRedisClient() {
  const { client } = await connectRedis();
  return client;
}

export async function getRedisSubscriber() {
  const { subscriber } = await connectRedis();
  return subscriber;
}

export async function disconnectRedis() {
  const promises = [];
  if (redisClient?.isOpen) {
    promises.push(redisClient.quit());
  }
  if (redisSubscriber?.isOpen) {
    promises.push(redisSubscriber.quit());
  }
  
  await Promise.allSettled(promises);
  
  redisClient = null;
  redisSubscriber = null;
  redisConnectPromise = null;
}
