import { WebSocketServer } from 'ws';
import { getTransactionStatus } from '../services/transactionService.js';
import {
  buildPaymentUpdatedPayload,
  subscribeToTransaction,
  unsubscribeSocket,
} from '../services/paymentEventService.js';
import { logApplication } from '../services/loggingService.js';

const WS_PATH = '/api/payments/ws';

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

      if (data.action !== 'subscribe') {
        ws.send(JSON.stringify({ type: 'error', message: 'Unknown action' }));
        return;
      }

      const transactionId = Number.parseInt(data.transaction_id, 10);
      if (!Number.isInteger(transactionId) || transactionId < 1) {
        ws.send(JSON.stringify({ type: 'error', message: 'transaction_id is required' }));
        return;
      }

      subscribeToTransaction(transactionId, ws);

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

      logApplication('info', 'payments.ws.subscribed', 'Client subscribed to payment updates', {
        transaction_id: transactionId,
      });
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
