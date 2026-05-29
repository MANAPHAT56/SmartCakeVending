import { NavLink } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { fetchNotifications } from '../api/adminApi';
import { useAdminStream } from '../hooks/useAdminStream';

const NAV_ITEMS = [
  {
    to: '/machines',
    label: 'จัดการตู้',
    end: true,
    icon: (
      <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M9 3H5a2 2 0 00-2 2v14a2 2 0 002 2h4m6-17h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M9 3v18m6-18v18" />
      </svg>
    ),
  },
  {
    to: '/transactions',
    label: 'จัดการการชำระเงิน',
    end: false,
    icon: (
      <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
      </svg>
    ),
  },
  {
    to: '/notifications',
    label: 'การแจ้งเตือน',
    end: false,
    icon: (
      <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      </svg>
    ),
  },
];

// ─── Unread badge (ดึงครั้งแรก + อัปเดตผ่าน SSE) ─────────────────────────────

function useUnreadCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    fetchNotifications({ unreadOnly: true })
      .then((data) => setCount(Array.isArray(data) ? data.length : 0))
      .catch(() => {});
  }, []);

  useAdminStream((event) => {
    if (event.type === 'notification.updated') {
      setCount((prev) => {
        // notification ใหม่ที่ยังไม่อ่าน
        if (!event.notification.isRead && !event.notification.resolvedAt) {
          return prev + 1;
        }
        return prev;
      });
    }
    if (event.type === 'notification.resolved') {
      // resolved แล้วหัก 1 (ถ้ายังนับอยู่)
      setCount((prev) => Math.max(0, prev - 1));
    }
  });

  return count;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Navbar() {
  const unreadCount = useUnreadCount();

  return (
    <nav className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 flex items-center gap-6 h-12">

        {/* Brand */}
        <span className="text-sm font-bold text-slate-800 tracking-tight shrink-0">
          Vending <span className="text-indigo-600">Admin</span>
        </span>

        {/* Links */}
        <div className="flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `relative flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors touch-manipulation
                ${isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {/* icon — notifications ใส่ wrapper เพื่อแสดง badge dot */}
                  {item.to === '/notifications' ? (
                    <span className="relative shrink-0">
                      {item.icon}
                      {unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-red-500 text-white"
                          style={{ fontSize: 8, fontWeight: 600, lineHeight: 1 }}>
                          {unreadCount > 99 ? '99' : unreadCount}
                        </span>
                      )}
                    </span>
                  ) : item.icon}

                  {item.label}

                  {/* underline indicator */}
                  {isActive && (
                    <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-indigo-500" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
}