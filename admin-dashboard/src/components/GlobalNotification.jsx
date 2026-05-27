import React from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useNotif } from '../NotifContext';
import { CheckCircle, AlertCircle, X } from 'lucide-react';

const GlobalNotification = () => {
  const { notifications, videoNotifications, removeNotification, clearVideoNotification } = useNotif();
  const navigate = useNavigate();
  const videoNotifList = Object.values(videoNotifications);

  const portalTarget = document.getElementById('portal-root');
  if (!portalTarget) return null;

  return createPortal(
    <>
      {/* ✅ pointer-events-none บน wrapper, แต่ none บน card */}
      <div
        style={{ zIndex: 99999, pointerEvents: 'none' }}
        className="fixed inset-0"
      >
        <div
          style={{ pointerEvents: 'auto' }}
          className="absolute top-4 right-4 space-y-2 w-80"
        >
          {videoNotifList.map((notif) => (
            <div
              key={notif.videoId}
              className={`bg-white rounded-lg shadow-lg border-l-4 p-4 animate-slideIn
                ${notif.status === 'completed' ? 'border-green-500' : 'border-red-500'}`}
            >
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  {notif.status === 'completed'
                    ? <CheckCircle className="w-5 h-5 text-green-500" />
                    : <AlertCircle className="w-5 h-5 text-red-500" />}
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-medium text-gray-900">
                    {notif.status === 'completed' ? 'อัปโหลดสำเร็จ' : 'อัปโหลดล้มเหลว'}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    วิดีโอ "{notif.title}"{' '}
                    {notif.status === 'completed' ? 'พร้อมรับชมแล้ว' : 'ไม่สามารถประมวลผลได้'}
                  </p>
                  {notif.videoId && notif.status === 'completed' && (
                    <button
                      onClick={() => navigate(`/videoDetails/${notif.videoId}`)}
                      className="mt-2 text-sm text-blue-600 hover:text-blue-800 font-medium"
                    >
                      ดูวิดีโอ →
                    </button>
                  )}
                </div>
                <button
                  onClick={() => clearVideoNotification(notif.videoId)}
                  className="ml-4 flex-shrink-0 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}

          {notifications.map((notif) => (
            <div
              key={notif.id}
              className={`bg-white rounded-lg shadow-lg border-l-4 p-4 animate-slideIn
                ${notif.type === 'error' ? 'border-red-500' :
                  notif.type === 'success' ? 'border-green-500' : 'border-blue-500'}`}
            >
              <div className="flex justify-between items-start">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    {notif.type === 'error'
                      ? <AlertCircle className="w-5 h-5 text-red-500" />
                      : <CheckCircle className="w-5 h-5 text-green-500" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{notif.title}</p>
                    {notif.message && (
                      <p className="text-sm text-gray-500 mt-0.5">{notif.message}</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => removeNotification(notif.id)}
                  className="ml-4 flex-shrink-0 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to   { transform: translateX(0);    opacity: 1; }
        }
        .animate-slideIn { animation: slideIn 0.3s ease-out; }
      `}</style>
    </>,
    portalTarget  // ✅ mount ที่ #portal-root นอก #root ทั้งหมด
  );
};

export default GlobalNotification;
