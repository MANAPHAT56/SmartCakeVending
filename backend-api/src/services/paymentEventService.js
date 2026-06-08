/**
 * In-memory pub/sub for WebSocket updates.
 * Supports subscribing to rooms (e.g. 'transaction:123', 'machine:456').
 */

/** @type {Map<string, Set<import('ws').WebSocket>>} */
const subscribersByRoom = new Map();

/** @type {Map<import('ws').WebSocket, Set<string>>} */
const roomsBySocket = new Map();

export function subscribeToRoom(room, ws) {
  if (!subscribersByRoom.has(room)) {
    subscribersByRoom.set(room, new Set());
  }
  subscribersByRoom.get(room).add(ws);

  if (!roomsBySocket.has(ws)) {
    roomsBySocket.set(ws, new Set());
  }
  roomsBySocket.get(ws).add(room);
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
  return {
    type: 'payment.updated',
    transaction_id,
    payment_status,
    machine_id: machine_id ?? null,
    slot_number: slot_number ?? null,
    mqtt: mqtt ?? null,
    at: new Date().toISOString(),
  };
}

export function notifyRoom(room, payload) {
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

export function notifyPaymentUpdated(payload) {
  let delivered = 0;
  
  // Dual-emit for zero-downtime migration
  if (payload.transaction_id) {
    delivered += notifyRoom(`transaction:${payload.transaction_id}`, payload);
  }
  if (payload.machine_id) {
    delivered += notifyRoom(`machine:${payload.machine_id}`, payload);
  }
  
  return delivered;
}

export function notifyCustomEventToMachine(machineId, payload) {
  return notifyRoom(`machine:${machineId}`, payload);
}

export function notifyCustomEventToTransaction(transactionId, payload) {
  return notifyRoom(`transaction:${transactionId}`, payload);
}

export function notifyCustomEvent(transactionId, payload) {
  // Alias for backward compatibility
  return notifyCustomEventToTransaction(transactionId, payload);
}

export function notifyCustomEventDual(machineId, transactionId, payload) {
  let delivered = 0;
  if (transactionId) {
    delivered += notifyCustomEventToTransaction(transactionId, payload);
  }
  if (machineId) {
    delivered += notifyCustomEventToMachine(machineId, payload);
  }
  return delivered;
}
