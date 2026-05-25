import { useEffect, useRef, useState } from 'react';
import { getPaymentWebSocketUrl } from '../api/client';

const TERMINAL_STATUSES = new Set(['SUCCEEDED', 'FAILED', 'CANCELLED']);

/**
 * Listens for payment.updated events from the backend (emitted when Stripe webhooks fire).
 * No HTTP polling.
 */
export function usePaymentWebSocket(transactionId, enabled) {
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [connectionError, setConnectionError] = useState(null);
  const wsRef = useRef(null);

  useEffect(() => {
    if (!enabled || !transactionId) {
      setPaymentStatus(null);
      setConnectionError(null);
      return undefined;
    }

    let closed = false;
    const ws = new WebSocket(getPaymentWebSocketUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      if (closed) {
        return;
      }
      setConnectionError(null);
      ws.send(
        JSON.stringify({
          action: 'subscribe',
          transaction_id: transactionId,
        }),
      );
    };

    ws.onmessage = (event) => {
      if (closed) {
        return;
      }

      let message;
      try {
        message = JSON.parse(event.data);
      } catch {
        return;
      }

      if (message.type === 'error') {
        setConnectionError(message.message ?? 'WebSocket error');
        return;
      }

      if (
        message.type === 'payment.updated' &&
        message.transaction_id === transactionId
      ) {
        setPaymentStatus(message.payment_status);
        setConnectionError(null);

        if (TERMINAL_STATUSES.has(message.payment_status)) {
          ws.close();
        }
      }
    };

    ws.onerror = () => {
      if (!closed) {
        setConnectionError('ไม่สามารถเชื่อมต่อรอการชำระเงินได้');
      }
    };

    ws.onclose = () => {
      wsRef.current = null;
    };

    return () => {
      closed = true;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
      wsRef.current = null;
    };
  }, [transactionId, enabled]);

  return { paymentStatus, connectionError };
}
