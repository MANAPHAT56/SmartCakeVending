// hooks/useAdminStream.js
// ใช้สำหรับ Admin Dashboard — 1 stream รวมทุกเครื่อง
import { useEffect, useRef } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

export function useAdminStream(onMessage) {
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  useEffect(() => {
  const es = new EventSource(
  `${API_BASE}/api/admin/stream`,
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
  }, []); // [] = connect ครั้งเดียวตลอด lifetime ของ dashboard
}