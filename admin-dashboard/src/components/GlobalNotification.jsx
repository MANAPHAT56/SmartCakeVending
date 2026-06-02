// GlobalNotification.jsx — Cake Bin themed (logic unchanged)
import React from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { useNotif } from '../NotifContext';

const GlobalNotification = () => {
  const { notifications, videoNotifications, removeNotification, clearVideoNotification } = useNotif();
  const navigate = useNavigate();
  const videoNotifList = Object.values(videoNotifications);

  const portalTarget = typeof document !== 'undefined' ? document.getElementById('portal-root') : null;
  if (!portalTarget) return null;

  return createPortal(
    <div
      style={{ zIndex: 99999, pointerEvents: 'none' }}
      className="fixed inset-0"
    >
      <div
        style={{ pointerEvents: 'auto' }}
        className="absolute right-3 top-3 w-[min(360px,calc(100vw-24px))] space-y-2 sm:right-4 sm:top-4"
      >
        <AnimatePresence initial={false}>
          {videoNotifList.map((notif) => (
            <motion.div
              key={notif.videoId}
              initial={{ opacity: 0, x: 80, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 80, scale: 0.9 }}
              transition={{ type: 'spring', damping: 22, stiffness: 280 }}
              className={`cb-card flex items-start gap-3 p-4 ${
                notif.status === 'completed'
                  ? 'border-l-4 !border-l-cb-success'
                  : 'border-l-4 !border-l-cb-error'
              }`}
            >
              <div className="mt-0.5 flex-shrink-0">
                {notif.status === 'completed'
                  ? <CheckCircle2 className="h-5 w-5 text-cb-success" />
                  : <AlertCircle  className="h-5 w-5 text-cb-error" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-cb-ink">
                  {notif.status === 'completed' ? '🎉 สำเร็จแล้ว' : 'อัปโหลดล้มเหลว'}
                </p>
                <p className="mt-0.5 text-sm text-cb-ink-soft">
                  "{notif.title}" {notif.status === 'completed' ? 'พร้อมใช้งานแล้ว' : 'ไม่สามารถประมวลผลได้'}
                </p>
                {notif.videoId && notif.status === 'completed' && (
                  <button
                    onClick={() => navigate(`/videoDetails/${notif.videoId}`)}
                    className="mt-2 text-sm font-bold text-cb-primary-deep hover:underline"
                  >
                    ดูรายละเอียด →
                  </button>
                )}
              </div>
              <button
                onClick={() => clearVideoNotification(notif.videoId)}
                className="ml-1 flex-shrink-0 rounded-full p-1 text-cb-ink-faint transition hover:bg-cb-bg-soft hover:text-cb-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}

          {notifications.map((notif) => (
            <motion.div
              key={notif.id}
              initial={{ opacity: 0, x: 80, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 80, scale: 0.9 }}
              transition={{ type: 'spring', damping: 22, stiffness: 280 }}
              className={`cb-card flex items-start gap-3 p-4 ${
                notif.type === 'error'
                  ? 'border-l-4 !border-l-cb-error'
                  : notif.type === 'success'
                    ? 'border-l-4 !border-l-cb-success'
                    : 'border-l-4 !border-l-cb-primary'
              }`}
            >
              <div className="mt-0.5 flex-shrink-0">
                {notif.type === 'error'
                  ? <AlertCircle  className="h-5 w-5 text-cb-error" />
                  : <CheckCircle2 className="h-5 w-5 text-cb-success" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-cb-ink">{notif.title}</p>
                {notif.message && <p className="mt-0.5 text-sm text-cb-ink-soft">{notif.message}</p>}
              </div>
              <button
                onClick={() => removeNotification(notif.id)}
                className="ml-1 flex-shrink-0 rounded-full p-1 text-cb-ink-faint transition hover:bg-cb-bg-soft hover:text-cb-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>,
    portalTarget,
  );
};

export default GlobalNotification;
