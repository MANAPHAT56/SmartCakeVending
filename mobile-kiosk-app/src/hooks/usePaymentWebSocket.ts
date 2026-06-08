import { useEffect, useRef, useState } from "react";
import { getPaymentWebSocketUrl } from "@/lib/api";
import { th } from "@/i18n/th";

const TERMINAL_STATUSES = new Set(["SUCCEEDED", "FAILED", "CANCELLED"]);

export function usePaymentWebSocket(
  machineUuid: string | null | undefined,
  transactionId: number | null | undefined,
  enabled: boolean
) {
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!enabled || !machineUuid) {
      setPaymentStatus(null);
      setConnectionError(null);
      return undefined;
    }

    let closed = false;
    const ws = new WebSocket(getPaymentWebSocketUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      if (closed) return;
      setConnectionError(null);
      ws.send(
        JSON.stringify({
          action: "subscribe",
          machine_uuid: machineUuid,
        }),
      );
    };

    ws.onmessage = (event) => {
      if (closed) return;

      let message: {
        type?: string;
        transaction_id?: number;
        payment_status?: string;
        message?: string;
      };

      try {
        message = JSON.parse(event.data);
      } catch {
        return;
      }

      if (message.type === "error") {
        setConnectionError(message.message ?? th.wsError);
        return;
      }

      const isTargetTransaction = !transactionId || message.transaction_id === transactionId;

      if (!isTargetTransaction) {
        return;
      }

      if (message.type === "SESSION_INVALIDATED" && isTargetTransaction) {
        setPaymentStatus("INVALIDATED");
        setConnectionError(null);
        return;
      }

      if (message.type === "CART_UPDATED" && isTargetTransaction) {
        setPaymentStatus("CART_UPDATED");
        setConnectionError(null);
        return;
      }

      if (message.type === "KIOSK_SWITCH_CANCELLED" && isTargetTransaction) {
        setPaymentStatus("CANCELLED");
        setConnectionError(null);
        return;
      }

      if (
        (message.type === "payment.updated" ||
          message.type === "MOBILE_PAYMENT_SUCCESS" ||
          message.type === "CHECKOUT_TRANSFERRED_TO_KIOSK") &&
        isTargetTransaction
      ) {
        setPaymentStatus(
          message.type === "CHECKOUT_TRANSFERRED_TO_KIOSK"
            ? "SWITCH_TO_KIOSK"
            : message.payment_status ?? "SUCCEEDED",
        );
        setConnectionError(null);

        if (message.payment_status && TERMINAL_STATUSES.has(message.payment_status)) {
          ws.close();
        }
      }
    };

    ws.onerror = () => {
      if (!closed) {
        setConnectionError(th.wsConnectFailed);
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
