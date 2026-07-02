import { WebSocketServer } from 'ws';
import { prisma } from '../lib/prisma.js';
import { getRedisClient } from '../lib/redis.js';
import { publishOpenDoorByCustomer } from '../services/mqttService.js';
import { getTransactionStatus } from '../services/transactionService.js';
import { resolveMachineRef } from '../utils/resolveMachine.js';
import {
  buildPaymentUpdatedPayload,
  notifyCustomEventDual,
  subscribeToRoom,
  unsubscribeSocket,
} from '../services/paymentEventService.js';
import { logApplication } from '../services/loggingService.js';

const WS_PATH = '/api/payments/ws';
const LOCKER_OPEN_TTL_SECONDS = 60 * 60 * 24;

async function claimLockerOpen(transactionId) {
  const client = await getRedisClient();
  const result = await client.set(`locker_opened:transaction:${transactionId}`, '1', {
    NX: true,
    EX: LOCKER_OPEN_TTL_SECONDS,
  });
  return result === 'OK';
}

async function handleOpenLockerRequest(ws, data) {
  const transactionId = Number.parseInt(data.transaction_id, 10);
  if (!Number.isInteger(transactionId) || transactionId < 1) {
    ws.send(JSON.stringify({ type: 'error', message: 'transaction_id is invalid' }));
    return;
  }

  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
    select: { id: true, paymentStatus: true, machineId: true, slotNumber: true },
  });

  if (!transaction) {
    ws.send(JSON.stringify({ type: 'error', message: 'Transaction not found', transaction_id: transactionId }));
    return;
  }

  if (transaction.paymentStatus !== 'SUCCEEDED') {
    ws.send(
      JSON.stringify({
        type: 'locker_open_failed',
        transaction_id: transactionId,
        machine_id: transaction.machineId,
        slot_number: transaction.slotNumber,
        message: 'Payment has not succeeded',
      }),
    );
    return;
  }

  const claimed = await claimLockerOpen(transactionId);
  if (!claimed) {
    await notifyCustomEventDual(transaction.machineId, transaction.id, {
      type: 'locker_opened',
      transaction_id: transaction.id,
      machine_id: transaction.machineId,
      slot_number: transaction.slotNumber,
      duplicate: true,
      at: new Date().toISOString(),
    });
    return;
  }

  await notifyCustomEventDual(transaction.machineId, transaction.id, {
    type: 'locker_opening',
    transaction_id: transaction.id,
    machine_id: transaction.machineId,
    slot_number: transaction.slotNumber,
    at: new Date().toISOString(),
  });

  try {
    const mqttResult = await publishOpenDoorByCustomer(transaction.machineId, transaction.slotNumber);
    await notifyCustomEventDual(transaction.machineId, transaction.id, {
      type: 'locker_opened',
      transaction_id: transaction.id,
      machine_id: transaction.machineId,
      slot_number: transaction.slotNumber,
      mqtt: {
        published: true,
        topic: mqttResult.topic,
        payload: mqttResult.payload,
      },
      at: new Date().toISOString(),
    });
  } catch (err) {
    await notifyCustomEventDual(transaction.machineId, transaction.id, {
      type: 'locker_open_failed',
      transaction_id: transaction.id,
      machine_id: transaction.machineId,
      slot_number: transaction.slotNumber,
      message: err.message,
      code: err.code ?? 'MQTT_PUBLISH_ERROR',
      at: new Date().toISOString(),
    });
  }
}

export function attachPaymentWebSocket(httpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: WS_PATH });

  wss.on('connection', (ws) => {
    ws.on('message', async (raw) => {
      let data;
      try {
        data = JSON.parse(raw.toString());
      } catch {
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid JSON' }));
        return;
      }

      if (data.action === 'ping') {
        ws.send(JSON.stringify({ type: 'pong' }));
        return;
      }

      if (data.action === 'open_locker_request' || data.type === 'open_locker_request') {
        await handleOpenLockerRequest(ws, data);
        return;
      }

      if (data.action !== 'subscribe') {
        ws.send(JSON.stringify({ type: 'error', message: 'Unknown action' }));
        return;
      }

      let subscribed = false;

      if (data.transaction_id) {
        const transactionId = Number.parseInt(data.transaction_id, 10);
        if (!Number.isInteger(transactionId) || transactionId < 1) {
          ws.send(JSON.stringify({ type: 'error', message: 'transaction_id is invalid' }));
          return;
        }

        subscribeToRoom(`transaction:${transactionId}`, ws);

        try {
          const current = await getTransactionStatus(transactionId);
          ws.send(
            JSON.stringify(
              buildPaymentUpdatedPayload({
                transaction_id: current.transaction_id,
                payment_status: current.payment_status,
                machine_id: current.machine_id,
                slot_number: current.slot_number,
              }),
            ),
          );
        } catch (err) {
          ws.send(
            JSON.stringify({
              type: 'error',
              message: err.message ?? 'Failed to load transaction',
              code: err.code ?? 'TRANSACTION_ERROR',
            }),
          );
        }

        logApplication('info', 'payments.ws.subscribed', 'Client subscribed to transaction updates', {
          transaction_id: transactionId,
        });
        subscribed = true;
      }
      
      if (data.machine_id || data.machine_uuid) {
        let machineId;
        if (data.machine_uuid) {
          try {
            const resolved = await resolveMachineRef(data.machine_uuid);
            machineId = resolved.id;
          } catch (err) {
            ws.send(JSON.stringify({ type: 'error', message: 'invalid machine_uuid' }));
            return;
          }
        } else {
          machineId = Number.parseInt(data.machine_id, 10);
        }

        if (!Number.isInteger(machineId) || machineId < 1) {
          ws.send(JSON.stringify({ type: 'error', message: 'machine_id is invalid' }));
          return;
        }

        subscribeToRoom(`machine:${machineId}`, ws);
        
        logApplication('info', 'payments.ws.subscribed', 'Client subscribed to machine updates', {
          machine_id: machineId,
        });
        subscribed = true;
      }
      
      if (!subscribed) {
        ws.send(JSON.stringify({ type: 'error', message: 'transaction_id or machine_id is required' }));
        return;
      }
    });

    ws.on('close', () => {
      unsubscribeSocket(ws);
    });

    ws.on('error', () => {
      unsubscribeSocket(ws);
    });
  });

  wss.on('listening', () => {
    logApplication('info', 'payments.ws.ready', 'Payment WebSocket server ready', {
      path: WS_PATH,
    });
  });

  return wss;
}
