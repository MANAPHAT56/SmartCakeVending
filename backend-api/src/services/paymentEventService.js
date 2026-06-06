/**
 * In-memory pub/sub: Stripe webhook handlers push payment updates;
 * WebSocket clients subscribed by transaction_id receive them (no client polling).
 */

/** @type {Map<number, Set<import('ws').WebSocket>>} */
const subscribersByTransaction = new Map();

/** @type {Map<import('ws').WebSocket, Set<number>>} */
const transactionsBySocket = new Map();

export function subscribeToTransaction(transactionId, ws) {
  if (!subscribersByTransaction.has(transactionId)) {
    subscribersByTransaction.set(transactionId, new Set());
  }
  subscribersByTransaction.get(transactionId).add(ws);

  if (!transactionsBySocket.has(ws)) {
    transactionsBySocket.set(ws, new Set());
  }
  transactionsBySocket.get(ws).add(transactionId);
}

export function unsubscribeSocket(ws) {
  const transactionIds = transactionsBySocket.get(ws);
  if (!transactionIds) {
    return;
  }

  for (const transactionId of transactionIds) {
    const set = subscribersByTransaction.get(transactionId);
    if (set) {
      set.delete(ws);
      if (set.size === 0) {
        subscribersByTransaction.delete(transactionId);
      }
    }
  }

  transactionsBySocket.delete(ws);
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

export function notifyPaymentUpdated(payload) {
  const set = subscribersByTransaction.get(payload.transaction_id);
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

export function notifyCustomEvent(transactionId, payload) {
  const set = subscribersByTransaction.get(transactionId);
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
