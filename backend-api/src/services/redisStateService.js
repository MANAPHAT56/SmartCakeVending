import { getRedisClient } from '../lib/redis.js';

const STATE_TTL = 24 * 60 * 60; // 24 hours

export async function getTransactionState(transactionId) {
  const client = await getRedisClient();
  const key = `transaction:${transactionId}`;
  
  const data = await client.hGetAll(key);
  if (!data || Object.keys(data).length === 0) {
    return null;
  }
  
  return {
    transactionId: Number(data.transactionId),
    status: data.status,
    checkoutOwner: data.checkoutOwner,
    paymentChannel: data.paymentChannel,
    cartVersion: Number(data.cartVersion) || 1,
    version: Number(data.version) || 1,
    paymentIntentId: data.paymentIntentId || null,
    updatedAt: data.updatedAt,
  };
}

export async function updateTransactionState(transactionId, updates, options = {}) {
  const client = await getRedisClient();
  const key = `transaction:${transactionId}`;
  
  const now = new Date().toISOString();
  
  const obj = {
    transactionId: String(transactionId),
    updatedAt: now,
  };
  
  if (updates.status !== undefined) obj.status = updates.status;
  if (updates.checkoutOwner !== undefined) obj.checkoutOwner = updates.checkoutOwner;
  if (updates.paymentChannel !== undefined) obj.paymentChannel = updates.paymentChannel;
  if (updates.paymentIntentId !== undefined) obj.paymentIntentId = updates.paymentIntentId ?? '';

  const multi = client.multi();
  
  // Set object fields
  for (const [k, v] of Object.entries(obj)) {
    multi.hSet(key, k, v);
  }
  
  multi.hIncrBy(key, 'version', 1);
  
  if (options.incrementCart) {
    multi.hIncrBy(key, 'cartVersion', 1);
  } else {
    multi.hSetNX(key, 'cartVersion', '1');
  }
  
  multi.expire(key, STATE_TTL);
  
  await multi.exec();
  
  return getTransactionState(transactionId);
}
