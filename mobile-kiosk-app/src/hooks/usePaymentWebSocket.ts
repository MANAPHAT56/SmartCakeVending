import { useEffect, useRef, useState } from "react";
import { getPaymentWebSocketUrl } from "@/lib/api";
import { th } from "@/i18n/th";

const TERMINAL_STATUSES = new Set(["SUCCEEDED", "FAILED", "CANCELLED"]);

function normalizePaymentStatus(status: string | null | undefined) {
  if (!status) return null;
  const normalized = status.toUpperCase();

  if (normalized === "SUCCEEDED" || normalized === "SUCCESS" || normalized === "PAID") {
    return "SUCCEEDED";
  }

  if (normalized === "FAILED" || normalized === "PAYMENT_FAILED") {
    return "FAILED";
  }

  if (normalized === "CANCELED") {
    return "CANCELLED";
  }

  return normalized;
}
const HEARTBEAT_INTERVAL_MS = 30000; // 30 วินาที (ปรับเปลี่ยนเวลาได้ตามคอนฟิกของหลังบ้าน)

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
    let heartbeatIntervalId: number | undefined; // ตัวแปรสำหรับเก็บคำสั่งวนลูป Heartbeat
    
    const ws = new WebSocket(getPaymentWebSocketUrl());
    wsRef.current = ws;

    // ฟังก์ชันสำหรับเคลียร์ Heartbeat
    const stopHeartbeat = () => {
      if (heartbeatIntervalId !== undefined) {
        window.clearInterval(heartbeatIntervalId);
        heartbeatIntervalId = undefined;
      }
    };

    ws.onopen = () => {
      if (closed) return;
      setConnectionError(null);
      
      // 1. ส่งข้อมูลเพื่อลงทะเบียนเชื่อมต่อตามปกติ
     ws.send(JSON.stringify({
  action: "subscribe",
  machine_uuid: machineUuid,
  transaction_id: transactionId, // เพิ่มบรรทัดนี้
}));

      // 2. เริ่มทำงานระบบ Heartbeat ส่ง 'ping' ไปหาเซิร์ฟเวอร์เป็นระยะ
      stopHeartbeat(); // เคลียร์ของเก่าก่อนเพื่อความปลอดภัย
      heartbeatIntervalId = window.setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ action: "ping" }));
        }
      }, HEARTBEAT_INTERVAL_MS);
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

      // ดักข้อความที่เป็นผลลัพธ์ของ Heartbeat (ถ้าเซิร์ฟเวอร์ยิง "pong" กลับมา) 
      // เพื่อไม่ให้โค้ดส่วนล่างทำงานโดยไม่จำเป็น
      if (message.type === "pong") {
        return;
      }

      if (message.type === "error") {
        setConnectionError(message.message ?? th.wsError);
        return;
      }

      const isTargetTransaction =
        !transactionId || Number(message.transaction_id) === Number(transactionId);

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

      // if (message.type === "KIOSK_SWITCH_CANCELLED" && isTargetTransaction) {
      //   setPaymentStatus("CANCELLED");
      //   setConnectionError(null);
      //   return;
      // }

      if (
        (message.type === "payment.updated" ||
          message.type === "MOBILE_PAYMENT_SUCCESS" ||
          message.type === "CHECKOUT_TRANSFERRED_TO_KIOSK") &&
        isTargetTransaction
      ) {
        const status = normalizePaymentStatus(
          message.type === "CHECKOUT_TRANSFERRED_TO_KIOSK"
            ? "SWITCH_TO_KIOSK"
            : message.payment_status ?? "SUCCEEDED",
        );
        setPaymentStatus(status);
        setConnectionError(null);

        if (status && TERMINAL_STATUSES.has(status)) {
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
      stopHeartbeat(); // หยุดระบบ Heartbeat ทันทีเมื่อ WebSocket ถูกสั่งปิด
    };

    // คืนค่าฟังก์ชัน Cleanup เมื่อ Component ถูก Unmount หรือค่า Dependency เปลี่ยนแแปลง
    return () => {
      closed = true;
      stopHeartbeat(); // หยุดทำงานระบบวนลูปหน่วงเวลาทันทีป้องกัน Memory Leak
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
      wsRef.current = null;
    };
  }, [transactionId, machineUuid, enabled]); // เพิ่ม machineUuid เข้าใน dependency array เพื่อความถูกต้องของกฎ React Hooks

  return { paymentStatus, connectionError };
}
