import { useEffect, useRef, useState } from 'react';
import { getPaymentWebSocketUrl } from '../api/client';

const TERMINAL = new Set(['SUCCEEDED', 'FAILED', 'CANCELLED']);

export function usePaymentWebSocket(transactionId, enabled) {
  const [paymentStatus,  setPaymentStatus]  = useState(null);
  const [connectionError, setConnectionError] = useState(null);
  const wsRef = useRef(null);

  useEffect(() => {
    if (!enabled || !transactionId) {
      setPaymentStatus(null);
      setConnectionError(null);
      return undefined;
    }

    let closed = false;
    const ws   = new WebSocket(getPaymentWebSocketUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      if (closed) return;
      setConnectionError(null);
      ws.send(JSON.stringify({ action: 'subscribe', transaction_id: transactionId }));
    };

    ws.onmessage = (event) => {
      if (closed) return;
      let msg;
      try { msg = JSON.parse(event.data); } catch { return; }

      if (msg.type === 'error') {
        setConnectionError(msg.message ?? 'WebSocket error');
        return;
      }
      if (msg.type === 'payment.updated' && msg.transaction_id === transactionId) {
        setPaymentStatus(msg.payment_status);
        setConnectionError(null);
        if (TERMINAL.has(msg.payment_status)) ws.close();
      }
    };

    ws.onerror  = () => { if (!closed) setConnectionError('ไม่สามารถเชื่อมต่อรอการชำระเงินได้'); };
    ws.onclose  = () => { wsRef.current = null; };

    return () => {
      closed = true;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) ws.close();
      wsRef.current = null;
    };
  }, [transactionId, enabled]);

  return { paymentStatus, connectionError };
}