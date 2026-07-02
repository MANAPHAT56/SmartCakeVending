import { useCallback, useEffect, useRef } from "react";
import { getPaymentWebSocketUrl } from "@/lib/api";
import { th } from "@/i18n/th";

const HEARTBEAT_INTERVAL_MS = 30000;
const REALTIME_UNAVAILABLE_MS = Math.max(
  5000,
  Number.parseInt(import.meta.env.VITE_REALTIME_UNAVAILABLE_MS ?? "15000", 10),
);

export interface KioskCheckoutPayload {
  amount: number;
  slot_number: number;
  transaction_id: number;
  promptpay?: { image_url_png?: string; image_url_svg?: string } | null;
}

export type PaymentEvent =
  | { type: "STATUS"; status: string; message?: string }
  | { type: "KIOSK_CHECKOUT"; payload: KioskCheckoutPayload }
  | { type: "CONNECTION_ERROR"; message: string }
  | { type: "CONNECTION_RESTORED" };

function normalizePaymentStatus(status: string | null | undefined): string | null {
  if (!status) return null;
  const s = status.toUpperCase();
  if (s === "SUCCEEDED" || s === "SUCCESS" || s === "PAID") return "SUCCEEDED";
  if (s === "FAILED" || s === "PAYMENT_FAILED") return "FAILED";
  if (s === "CANCELED") return "CANCELLED";
  return s;
}

const SIMPLE_STATUS_MAP: Record<string, string> = {
  SESSION_INVALIDATED: "INVALIDATED",
  CART_UPDATED: "CART_UPDATED",
  KIOSK_SWITCH_CANCELLED: "KIOSK_SWITCH_CANCELLED",
  locker_opening: "LOCKER_OPENING",
  locker_opened: "LOCKER_OPENED",
  locker_open_failed: "LOCKER_OPEN_FAILED",
};

export function usePaymentWebSocket(
  machineUuid: string | null | undefined,
  transactionId: number | null | undefined,
  enabled: boolean,
  onEvent: (event: PaymentEvent) => void,
): { sendOpenLockerRequest: (requestTransactionId: number) => boolean } {
  const onEventRef = useRef(onEvent);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    onEventRef.current = onEvent;
  });

  const sendOpenLockerRequest = useCallback((requestTransactionId: number) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    ws.send(
      JSON.stringify({
        action: "open_locker_request",
        type: "open_locker_request",
        transaction_id: requestTransactionId,
      }),
    );
    return true;
  }, []);

  useEffect(() => {
    if (!enabled || !machineUuid) return;

    let closed = false;
    let heartbeatId: number | undefined;
    let reconnectId: number | undefined;
    let unavailableId: number | undefined;
    let reconnectDelay = 1000;

    const emit = (event: PaymentEvent) => onEventRef.current(event);

    const stopHeartbeat = () => {
      if (heartbeatId !== undefined) {
        window.clearInterval(heartbeatId);
        heartbeatId = undefined;
      }
    };

    const scheduleReconnect = () => {
      if (closed) return;
      if (unavailableId === undefined) {
        unavailableId = window.setTimeout(() => {
          emit({ type: "CONNECTION_ERROR", message: "ขออภัย ตู้ไม่พร้อมให้บริการ" });
        }, REALTIME_UNAVAILABLE_MS);
      }
      reconnectId = window.setTimeout(() => {
        reconnectDelay = Math.min(reconnectDelay * 1.5, 10000);
        connect();
      }, reconnectDelay);
    };

    const connect = () => {
      if (closed) return;

      const ws = new WebSocket(getPaymentWebSocketUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        if (closed) return;
        reconnectDelay = 1000;
        if (unavailableId !== undefined) {
          window.clearTimeout(unavailableId);
          unavailableId = undefined;
        }
        emit({ type: "CONNECTION_RESTORED" });
        ws.send(
          JSON.stringify({
            action: "subscribe",
            machine_uuid: machineUuid,
            transaction_id: transactionId,
          }),
        );
        stopHeartbeat();
        heartbeatId = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ action: "ping" }));
          }
        }, HEARTBEAT_INTERVAL_MS);
      };

      ws.onmessage = (event) => {
        if (closed) return;

        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(event.data as string);
        } catch {
          return;
        }

        if (msg.type === "pong") return;

        if (msg.type === "error") {
          emit({ type: "CONNECTION_ERROR", message: (msg.message as string) ?? th.wsError });
          return;
        }

        const isTarget = !transactionId || Number(msg.transaction_id) === Number(transactionId);
        if (!isTarget) return;

        if (msg.type === "KIOSK_CHECKOUT") {
          emit({
            type: "KIOSK_CHECKOUT",
            payload: {
              amount: (msg.amount as number) ?? 0,
              slot_number: (msg.slot_number as number) ?? 0,
              transaction_id: (msg.transaction_id as number) ?? 0,
              promptpay: (msg.promptpay as KioskCheckoutPayload["promptpay"]) ?? null,
            },
          });
          return;
        }

        const mapped = msg.type ? SIMPLE_STATUS_MAP[msg.type as string] : null;
        if (mapped) {
          emit({ type: "STATUS", status: mapped, message: msg.message as string | undefined });
          return;
        }

        if (
          msg.type === "payment.updated" ||
          msg.type === "payment_success" ||
          msg.type === "MOBILE_PAYMENT_SUCCESS" ||
          msg.type === "CHECKOUT_TRANSFERRED_TO_KIOSK"
        ) {
          const rawStatus =
            msg.type === "CHECKOUT_TRANSFERRED_TO_KIOSK"
              ? "SWITCH_TO_KIOSK"
              : ((msg.payment_status as string) ?? "SUCCEEDED");
          const status = normalizePaymentStatus(rawStatus);
          if (status) emit({ type: "STATUS", status });
        }
      };

      ws.onerror = () => {
        if (!closed) emit({ type: "CONNECTION_ERROR", message: th.wsConnectFailed });
      };

      ws.onclose = () => {
        stopHeartbeat();
        if (wsRef.current === ws) wsRef.current = null;
        scheduleReconnect();
      };
    };

    connect();

    return () => {
      closed = true;
      stopHeartbeat();
      if (reconnectId !== undefined) window.clearTimeout(reconnectId);
      if (unavailableId !== undefined) window.clearTimeout(unavailableId);
      if (
        wsRef.current?.readyState === WebSocket.OPEN ||
        wsRef.current?.readyState === WebSocket.CONNECTING
      ) {
        wsRef.current.close();
      }
      wsRef.current = null;
    };
  }, [transactionId, machineUuid, enabled]);

  return { sendOpenLockerRequest };
}
