// hooks/useMachineStream.js
// ใช้สำหรับหน้า detail เครื่องเดียว — ไม่เปลี่ยนแปลง
import { useEffect, useRef } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

export function useMachineStream(machineId, onMessage) {
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  useEffect(() => {
    if (!machineId) return;

    const es = new EventSource(`${API_BASE}/api/admin/machines/${machineId}/stream`);

    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        onMessageRef.current(data);
      } catch {
        // ignore malformed
      }
    };

    es.onerror = () => {
      // browser จะ reconnect อัตโนมัติ
    };

    return () => es.close();
  }, [machineId]);
}