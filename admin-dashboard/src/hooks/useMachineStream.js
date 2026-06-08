// hooks/useMachineStream.js
// ใช้สำหรับหน้า detail เครื่องเดียว
import { useEffect, useRef } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

export function useMachineStream(machineUuid, onMessage) {
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  useEffect(() => {
    if (!machineUuid) return;

  const es = new EventSource(
  `${API_BASE}/api/admin/machines/${encodeURIComponent(machineUuid)}/stream`,
  { withCredentials: true }
);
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
  }, [machineUuid]);
}
