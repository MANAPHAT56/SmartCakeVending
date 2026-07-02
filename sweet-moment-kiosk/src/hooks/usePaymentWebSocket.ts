import { useCallback, useEffect, useRef } from "react";
import { getPaymentWebSocketUrl } from "@/lib/api/client";
import { th } from "@/i18n/th";

const HEARTBEAT_INTERVAL_MS = 30000;
const REALTIME_UNAVAILABLE_MS = Math.max(
  5000,
  Number.parseInt(import.meta.env.VITE_REALTIME_UNAVAILABLE_MS ?? "15000", 10),
);

export type PaymentWsEvent =
  | { type: "STATUS"; status: string; message?: string; payload: Record<string, unknown> }
  | { type: "KIOSK_CHECKOUT"; payload: Record<string, unknown> }
  | { type: "CONNECTION_ERROR"; message: string }
  | { type: "CONNECTION_RESTORED" };

const SIMPLE_STATUS_MAP: Record<string, string> = {
  KIOSK_SWITCH_CANCELLED: "KIOSK_SWITCH_CANCELLED",
  CART_UPDATED: "CART_UPDATED",
  SESSION_INVALIDATED: "INVALIDATED",
  PAYMENT_INVALIDATED: "INVALIDATED",
  MOBILE_PAYMENT_SUCCESS: "SUCCEEDED",
  locker_opening: "LOCKER_OPENING",
  locker_opened: "LOCKER_OPENED",
  locker_open_failed: "LOCKER_OPEN_FAILED",
};

function normalizePaymentStatus(status: string | null | undefined) {
  if (!status) return null;
  const normalized = status.toUpperCase();
  if (normalized === "SUCCEEDED" || normalized === "SUCCESS" || normalized === "PAID") return "SUCCEEDED";
  if (normalized === "FAILED" || normalized === "PAYMENT_FAILED") return "FAILED";
  if (normalized === "CANCELED") return "CANCELLED";
  return normalized;
}

export function usePaymentWebSocket(
  machineUuid: string | null | undefined,
  transactionId: number | null | undefined,
  enabled: boolean,
  onEvent: (event: PaymentWsEvent) => void,
) {
  const wsRef = useRef<WebSocket | null>(null);
  const onEventRef = useRef(onEvent);
  const latestVersionRef = useRef(0);
  const versionOwnerRef = useRef<number | null>(null);

  useEffect(() => {
    onEventRef.current = onEvent;
  });

  const sendJson = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    ws.send(JSON.stringify(payload));
    return true;
  }, []);

  const sendOpenLockerRequest = useCallback(
    (requestTransactionId: number) =>
      sendJson({
        action: "open_locker_request",
        type: "open_locker_request",
        transaction_id: requestTransactionId,
      }),
    [sendJson],
  );

  useEffect(() => {
    if (!enabled || !machineUuid) return undefined;

    let closed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
    let unavailableTimer: ReturnType<typeof setTimeout> | null = null;
    let reconnectDelay = 2000;

    const emit = (event: PaymentWsEvent) => onEventRef.current(event);

    const stopHeartbeat = () => {
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
    };

    const startHeartbeat = (ws: WebSocket) => {
      stopHeartbeat();
      heartbeatTimer = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ action: "ping" }));
        }
      }, HEARTBEAT_INTERVAL_MS);
    };

    const handleMessage = (raw: string) => {
      let message: Record<string, unknown>;
      try {
        message = JSON.parse(raw);
      } catch {
        return;
      }

      if (message.type === "pong") return;

      if (message.version != null) {
        const messageTransactionId =
          message.transaction_id == null ? null : Number(message.transaction_id);
        if (
          messageTransactionId != null &&
          Number.isFinite(messageTransactionId) &&
          versionOwnerRef.current !== messageTransactionId
        ) {
          versionOwnerRef.current = messageTransactionId;
          latestVersionRef.current = 0;
        }

        const version = Number(message.version);
        if (Number.isFinite(version)) {
          if (version <= latestVersionRef.current) return;
          latestVersionRef.current = version;
        }
      }

      if (message.type === "error") {
        emit({ type: "CONNECTION_ERROR", message: String(message.message ?? th.wsError) });
        return;
      }

      const isTargetTransaction =
        !transactionId || Number(message.transaction_id) === Number(transactionId);

      if (message.type === "SHOW_KIOSK_QR" && isTargetTransaction) {
        emit({ type: "KIOSK_CHECKOUT", payload: message });
        return;
      }

      if (
        (message.type === "mobile.switch_to_kiosk" ||
          message.type === "CHECKOUT_TRANSFERRED_TO_KIOSK") &&
        isTargetTransaction
      ) {
        emit({ type: "STATUS", status: "SWITCH_TO_KIOSK", payload: message });
        return;
      }

      const mapped = typeof message.type === "string" ? SIMPLE_STATUS_MAP[message.type] : null;
      if (mapped && isTargetTransaction) {
        emit({
          type: "STATUS",
          status: mapped,
          message: typeof message.message === "string" ? message.message : undefined,
          payload: message,
        });
        return;
      }

      if (
        (message.type === "payment.updated" || message.type === "payment_success") &&
        isTargetTransaction
      ) {
        const status = normalizePaymentStatus(
          typeof message.payment_status === "string" ? message.payment_status : null,
        );
        if (status) emit({ type: "STATUS", status, payload: message });
      }
    };

    const connect = () => {
      if (closed) return;

      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }

      const ws = new WebSocket(getPaymentWebSocketUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        if (closed) return;
        if (unavailableTimer) {
          clearTimeout(unavailableTimer);
          unavailableTimer = null;
        }
        reconnectDelay = 2000;
        emit({ type: "CONNECTION_RESTORED" });
        ws.send(
          JSON.stringify({
            action: "subscribe",
            machine_uuid: machineUuid,
            transaction_id: transactionId,
          }),
        );
        startHeartbeat(ws);
      };

      ws.onmessage = (event) => {
        if (!closed) handleMessage(event.data);
      };

      ws.onerror = () => {
        if (!closed) emit({ type: "CONNECTION_ERROR", message: th.wsConnectFailed });
      };

      ws.onclose = () => {
        stopHeartbeat();
        if (wsRef.current === ws) wsRef.current = null;
        if (closed) return;

        if (!unavailableTimer) {
          unavailableTimer = setTimeout(() => {
            emit({ type: "CONNECTION_ERROR", message: "ขออภัย ตู้ไม่พร้อมให้บริการ" });
          }, REALTIME_UNAVAILABLE_MS);
        }

        reconnectTimer = setTimeout(() => {
          reconnectDelay = Math.min(reconnectDelay * 1.5, 10000);
          connect();
        }, reconnectDelay);
      };
    };

    connect();

    return () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      stopHeartbeat();
      if (unavailableTimer) clearTimeout(unavailableTimer);
      if (
        wsRef.current &&
        (wsRef.current.readyState === WebSocket.OPEN ||
          wsRef.current.readyState === WebSocket.CONNECTING)
      ) {
        wsRef.current.close();
      }
      wsRef.current = null;
    };
  }, [enabled, machineUuid, transactionId]);

  return { sendOpenLockerRequest };
}
