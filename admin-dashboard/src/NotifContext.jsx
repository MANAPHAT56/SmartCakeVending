// NotifContext.jsx
import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';

const NotifContext = createContext();

export const useNotif = () => {
  const context = useContext(NotifContext);
  if (!context) throw new Error('useNotif must be used within NotifProvider');
  return context;
};

let _globalStopWatching = null;
export const triggerGlobalStopWatching = () => {
  if (_globalStopWatching) _globalStopWatching();
};

export const NotifProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [videoNotifications, setVideoNotifications] = useState({});
  const timerRefs = useRef({});

  // ── WS refs (ไม่ใช้ state เพื่อไม่ trigger re-render) ────────────
  const wsRef = useRef(null);
  const reconnectRef = useRef(null);
  const reconnectCount = useRef(0);
  const processingVideoIdRef = useRef(null);
  const processingVideoTitleRef = useRef('');
  const MAX_RECONNECT = 10;

  // ── notification helpers ─────────────────────────────────────────
  const removeNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
    clearTimeout(timerRefs.current[id]);
    delete timerRefs.current[id];
  }, []);

  const addNotification = useCallback((notification) => {
    const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newNotif = { id, timestamp: new Date(), read: false, ...notification };
    setNotifications(prev => [newNotif, ...prev]);
    timerRefs.current[id] = setTimeout(() => removeNotification(id), 5000);
    return id;
  }, [removeNotification]);

  const markAsRead = useCallback((id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  }, []);

  const addVideoNotification = useCallback((videoId, notification) => {
    setVideoNotifications(prev => ({
      ...prev,
      [videoId]: { ...notification, timestamp: new Date(), videoId },
    }));
    setTimeout(() => {
      setVideoNotifications(prev => {
        const next = { ...prev };
        delete next[videoId];
        return next;
      });
    }, 10000);
  }, []);

  const clearVideoNotification = useCallback((videoId) => {
    setVideoNotifications(prev => {
      const next = { ...prev };
      delete next[videoId];
      return next;
    });
  }, []);

  // ── WS (ย้ายมาอยู่ใน context — ไม่ unmount เมื่อเปลี่ยนหน้า) ────

  const disconnectWs = useCallback(() => {
    clearTimeout(reconnectRef.current);
    if (wsRef.current) {
      wsRef.current.onopen = null;
      wsRef.current.onmessage = null;
      wsRef.current.onclose = null;
      wsRef.current.onerror = null;
      wsRef.current.close();
      wsRef.current = null;
    }
  }, []);

  const connectWs = useCallback((videoId) => {
    disconnectWs();
    const ws = new WebSocket(`${import.meta.env.VITE_WS_URL}?videoId=${videoId}`);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('✅ WS connected (context):', videoId);
      reconnectCount.current = 0;
    };

    ws.onmessage = (event) => {
      try {
        const raw = JSON.parse(event.data);
        // ✅ unwrap room_event
        const data = raw.type === 'room_event' ? raw.data : raw;
        console.log('📨 WS event (context):', data);

        if (data.type === 'transcode_completed') {
          addVideoNotification(data.videoId, {
            status: 'completed',
            title: processingVideoTitleRef.current,
          });
          processingVideoIdRef.current = null;
          disconnectWs();

        } else if (data.type === 'transcode_failed') {
          addVideoNotification(data.videoId, {
            status: 'failed',
            title: processingVideoTitleRef.current,
          });
          processingVideoIdRef.current = null;
          disconnectWs();
        }
      } catch (err) {
        console.error('WS parse error:', err);
      }
    };

    ws.onclose = (e) => {
      console.log('WS closed:', e.code);
      // ✅ อ่านจาก ref — ไม่ stale แม้เปลี่ยนหน้า
      if (processingVideoIdRef.current && reconnectCount.current < MAX_RECONNECT) {
        const delay = 3000 * Math.pow(1.5, reconnectCount.current);
        reconnectRef.current = setTimeout(() => {
          reconnectCount.current++;
          if (processingVideoIdRef.current) {
            connectWs(processingVideoIdRef.current);
          }
        }, delay);
      }
    };

    ws.onerror = () => {}; // suppress — onclose จัดการ retry
  }, [addVideoNotification, disconnectWs]);

  // ── public API สำหรับ Video.jsx ──────────────────────────────────

  const startWatching = useCallback((videoId, title) => {
    processingVideoIdRef.current = videoId;
    processingVideoTitleRef.current = title;
    reconnectCount.current = 0;
    connectWs(videoId);
  }, [connectWs]);

  const stopWatching = useCallback(() => {
    processingVideoIdRef.current = null;
    processingVideoTitleRef.current = '';
    disconnectWs();
  }, [disconnectWs]);

  // ✅ register หลัง declare stopWatching
  useEffect(() => {
    _globalStopWatching = stopWatching;
    return () => { _globalStopWatching = null; };
  }, [stopWatching]);

  useEffect(() => () => disconnectWs(), [disconnectWs]);

  return (
    <NotifContext.Provider value={{
      notifications,
      videoNotifications,
      addNotification,
      removeNotification,
      markAsRead,
      addVideoNotification,
      clearVideoNotification,
      startWatching,
      stopWatching,
    }}>
      {children}
    </NotifContext.Provider>
  );
};