import { getRedisClient, getRedisSubscriber } from '../lib/redis.js';
import { logApplication } from './loggingService.js';
import { getTransactionState } from './redisStateService.js';

/** @type {Map<string, Set<import('ws').WebSocket>>} */
const subscribersByRoom = new Map();

/** @type {Map<import('ws').WebSocket, Set<string>>} */
const roomsBySocket = new Map();

let isRedisSubscribed = false;

export async function ensureRedisSubscription() {
  if (isRedisSubscribed) return;
  isRedisSubscribed = true;
  try {
    const subscriber = await getRedisSubscriber();
    await subscriber.subscribe('payment_events', (message) => {
      try {
        const payload = JSON.parse(message);
        const room = payload._room;
        if (room) {
          delete payload._room; // Remove internal routing key before sending
          notifyLocalRoom(room, payload);
        }
      } catch (err) {
        logApplication('error', 'payment_events.parse_error', 'Failed to parse incoming Redis event', { error: err.message });
      }
    });
  } catch (err) {
    isRedisSubscribed = false;
    logApplication('error', 'payment_events.subscribe_error', 'Failed to subscribe to Redis events', { error: err.message });
  }
}

export function subscribeToRoom(room, ws) {
  if (!subscribersByRoom.has(room)) {
    subscribersByRoom.set(room, new Set());
  }
  subscribersByRoom.get(room).add(ws);

  if (!roomsBySocket.has(ws)) {
    roomsBySocket.set(ws, new Set());
  }
  roomsBySocket.get(ws).add(room);
  
  ensureRedisSubscription().catch(() => {});
}

export function unsubscribeSocket(ws) {
  const rooms = roomsBySocket.get(ws);
  if (!rooms) {
    return;
  }

  for (const room of rooms) {
    const set = subscribersByRoom.get(room);
    if (set) {
      set.delete(ws);
      if (set.size === 0) {
        subscribersByRoom.delete(room);
      }
    }
  }

  roomsBySocket.delete(ws);
}

export function buildPaymentUpdatedPayload({
  transaction_id,
  payment_status,
  machine_id,
  slot_number,
  mqtt,
}) {
  const normalizedStatus = String(payment_status ?? '').toUpperCase();
  const type = normalizedStatus === 'SUCCEEDED' ? 'payment_success' : 'payment.updated';

  return {
    type,
    transaction_id,
    payment_status,
    machine_id: machine_id ?? null,
    slot_number: slot_number ?? null,
    mqtt: mqtt ?? null,
    at: new Date().toISOString(),
  };
}

function notifyLocalRoom(room, payload) {
  const set = subscribersByRoom.get(room);
  if (!set || set.size === 0) {
    return 0;
  }

  const message = JSON.stringify(payload);
  let delivered = 0;

  for (const ws of set) {
    if (ws.readyState === ws.OPEN) {
      ws.send(message);
      delivered += 1;
    }
  }

  return delivered;
}

export async function publishEventToRoom(room, payload) {
  try {
    const client = await getRedisClient();
    const event = { ...payload, _room: room };
    await client.publish('payment_events', JSON.stringify(event));
  } catch (err) {
    logApplication('error', 'payment_events.publish_error', 'Failed to publish event to Redis', { room, error: err.message });
  }
}

export async function notifyPaymentUpdated(payload) {
  const state = payload.transaction_id ? await getTransactionState(payload.transaction_id) : null;
  const enrichedPayload = { ...payload, version: state?.version ?? payload.version };
  
  if (payload.transaction_id) {
    await publishEventToRoom(`transaction:${payload.transaction_id}`, enrichedPayload);
  }
  if (payload.machine_id) {
    await publishEventToRoom(`machine:${payload.machine_id}`, enrichedPayload);
  }
}

export async function notifyCustomEventToMachine(machineId, payload) {
  await publishEventToRoom(`machine:${machineId}`, payload);
}

export async function notifyCustomEventToTransaction(transactionId, payload) {
  await publishEventToRoom(`transaction:${transactionId}`, payload);
}

export async function notifyCustomEvent(transactionId, payload) {
  const state = await getTransactionState(transactionId);
  const enrichedPayload = { ...payload, version: state?.version ?? payload.version };
  await notifyCustomEventToTransaction(transactionId, enrichedPayload);
}

export async function notifyCustomEventDual(machineId, transactionId, payload) {
  const state = transactionId ? await getTransactionState(transactionId) : null;
  const enrichedPayload = { ...payload, version: state?.version ?? payload.version };
  
  if (transactionId) {
    await notifyCustomEventToTransaction(transactionId, enrichedPayload);
  }
  if (machineId) {
    await notifyCustomEventToMachine(machineId, enrichedPayload);
  }
}
