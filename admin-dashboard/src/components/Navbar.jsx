// Navbar.jsx
import { NavLink } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { fetchNotifications } from '../api/adminApi'; // เช็ค path ให้ตรงกับโปรเจกต์คุณด้วยนะครับ
import { useAdminStream } from '../hooks/useAdminStream';

const NAV_ITEMS = [
  {
    to: '/machines',
    label: 'จัดการตู้',
    shortLabel: 'ตู้',
    end: true,
    icon: (
      <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M9 3H5a2 2 0 00-2 2v14a2 2 0 002 2h4m6-17h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M9 3v18m6-18v18" />
      </svg>
    ),
  },
  {
    to: '/products',
    label: 'จัดการสินค้า',
    shortLabel: 'สินค้า',
    end: false,
    icon: (
      <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
          d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
      </svg>
    ),
  },
  {
    to: '/transactions',
    label: 'จัดการการชำระเงิน',
    shortLabel: 'ชำระเงิน',
    end: false,
    icon: (
      <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
      </svg>
    ),
  },
  {
    to: '/notifications',
    label: 'การแจ้งเตือน',
    shortLabel: 'แจ้งเตือน',
    end: false,
    icon: (
      <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      </svg>
    ),
  },
  {
    to: '/logs',
    label: 'ประวัติแอดมิน',
    shortLabel: 'ประวัติ',
    end: false,
    icon: (
      <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
  },
];

// ─── Unread badge ─────────────────────────────────────────────────────────────

function useUnreadCount() {
  const [count, setCount] = useState(0);

// Initial fetch
useEffect(() => {
  fetchNotifications({ unreadOnly: true })
    .then((res) => {
      // 1. ถ้าระบบส่งกลับมาเป็น Array ตรงๆ (โค้ดเก่า)
      if (Array.isArray(res)) {
        setCount(res.length);
      } 
      // 2. ถ้าระบบส่งมาเป็นแบบ Pagination (โค้ดใหม่)
      // ให้ใช้ res.meta.total เพื่อให้ได้จำนวนที่ยังไม่อ่าน "ทั้งหมด" (ไม่ใช่แค่ 20 รายการแรก)
      else if (res && res.data) {
        setCount(res.meta?.total ?? res.data.length ?? 0);
      } 
      // 3. ป้องกันบั๊กอื่นๆ
      else {
        setCount(0);
      }
    })
    .catch(() => {});
}, []);
  // Custom event: same-tab instant feedback
  useEffect(() => {
    const handler = (e) => setCount((prev) => Math.max(0, prev - (e.detail?.count ?? 1)));
    window.addEventListener('notif:read', handler);
    return () => window.removeEventListener('notif:read', handler);
  }, []);

  // SSE: cross-admin sync
  useAdminStream((event) => {
    if (event.type === 'notification.updated') {
      setCount((prev) => {
        const { isRead, resolvedAt } = event.notification;
        if (!isRead && !resolvedAt) return prev + 1;
        if (isRead || resolvedAt) return Math.max(0, prev - 1);
        return prev;
      });
    }
    if (event.type === 'notification.resolved') {
      setCount((prev) => Math.max(0, prev - 1));
    }
  });

  return count;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Navbar() {
  const unreadCount = useUnreadCount();

  return (
    <>
      <style>{`
        /* ── Top bar (desktop) ── */
        .navbar {
          position: sticky;
          top: 0;
          z-index: 30;
          border-bottom: 1px solid #e2e8f0;
          background: rgba(255,255,255,0.92);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
        }
        .navbar-inner {
          display: flex;
          align-items: center;
          gap: 24px;
          height: 48px;
          max-width: 1152px;
          margin: 0 auto;
          padding: 0 16px;
        }
        .navbar-brand {
          font-size: 14px;
          font-weight: 700;
          color: #1e293b;
          letter-spacing: -0.01em;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .navbar-brand span { color: #4f46e5; }
        .navbar-links {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .nav-icon {
          width: 16px;
          height: 16px;
          flex-shrink: 0;
        }
        .nav-link {
          position: relative;
          display: flex;
          align-items: center;
          gap: 6px;
          white-space: nowrap;
          border-radius: 8px;
          padding: 6px 12px;
          font-size: 14px;
          font-weight: 500;
          color: #64748b;
          text-decoration: none;
          transition: background 0.12s, color 0.12s;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }
        .nav-link:hover { background: #f1f5f9; color: #1e293b; }
        .nav-link.active { background: #eef2ff; color: #4338ca; }
        .nav-underline {
          position: absolute;
          bottom: 0;
          left: 12px;
          right: 12px;
          height: 2px;
          border-radius: 999px;
          background: #6366f1;
        }
        .badge {
          position: absolute;
          top: -4px;
          right: -4px;
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 14px;
          height: 14px;
          border-radius: 999px;
          background: #ef4444;
          color: white;
          font-size: 8px;
          font-weight: 600;
          line-height: 1;
          padding: 0 3px;
        }

        /* ── Bottom tab bar (mobile) ── */
        .bottom-nav {
          display: none;
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          z-index: 50;
          background: rgba(255,255,255,0.96);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border-top: 1px solid #e2e8f0;
          
          /* Safe Area สำหรับมือถือทุกทิศทาง */
          padding-bottom: env(safe-area-inset-bottom, 0px);
          padding-left: env(safe-area-inset-left, 0px);
          padding-right: env(safe-area-inset-right, 0px);
        }
        .bottom-nav-inner {
          display: flex;
          align-items: stretch;
          height: 56px;
        }
        .bottom-nav-item {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 3px;
          text-decoration: none;
          color: #94a3b8;
          font-size: 10px;
          font-weight: 500;
          transition: color 0.12s;
          -webkit-tap-highlight-color: transparent;
          touch-action: manipulation;
          position: relative;
          padding: 6px 4px;
          min-height: 48px; /* พื้นที่สัมผัสขั้นต่ำ */
        }
        .bottom-nav-item.active { color: #4f46e5; }
        .bottom-nav-item.active .bottom-nav-icon {
          background: #eef2ff;
          border-radius: 8px;
        }
        .bottom-nav-icon {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 28px;
          transition: background 0.12s;
        }
        .bottom-nav-icon svg { width: 20px; height: 20px; }
        .bottom-badge {
          position: absolute;
          top: -2px;
          right: -2px;
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 15px;
          height: 15px;
          border-radius: 999px;
          background: #ef4444;
          color: white;
          font-size: 8px;
          font-weight: 700;
          line-height: 1;
          padding: 0 3px;
          border: 1.5px solid white;
        }

        /* ── Responsive Rules ── */
        @media (max-width: 768px) {
          .navbar-links { display: none; }
          .bottom-nav { display: block; }
          body { padding-bottom: calc(56px + env(safe-area-inset-bottom, 0px)) !important; }
          .navbar-inner { height: 44px; }
        }
        
        /* Tablet: โชว์ไอคอน + ข้อความสั้น */
        @media (min-width: 769px) and (max-width: 900px) {
          .nav-link-label { display: none; }
          .nav-link-short { display: inline; }
          .nav-link { padding: 6px 10px; gap: 5px; font-size: 13px; }
        }

        /* Desktop: โชว์ข้อความเต็ม */
        @media (min-width: 901px) {
          .nav-link-label { display: inline; }
          .nav-link-short { display: none; }
        }

        /* จอเล็กมาก (เช่น iPhone SE) */
        @media (max-width: 380px) {
          .navbar-inner { gap: 12px; }
          .bottom-nav-item { font-size: 9px; }
        }

        /* จอมือถือแนวนอน (Landscape) - ซ่อน Bottom Nav ไปไว้ข้างบนแทน */
        @media (max-height: 450px) and (max-width: 900px) {
          .bottom-nav { display: none; }
          .navbar-links { display: flex; }
          body { padding-bottom: 0 !important; }
          .nav-link-label { display: none; }
          .nav-link-short { display: inline; }
        }
      `}</style>

      {/* ── Top Navbar ── */}
      <nav className="navbar">
        <div className="navbar-inner">
          <span className="navbar-brand">
            Vending <span>Admin</span>
          </span>
          <div className="navbar-links">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                {({ isActive }) => (
                  <>
                    {item.to === '/notifications' ? (
                      <span style={{ position: 'relative', flexShrink: 0, display: 'flex' }}>
                        {item.icon}
                        {unreadCount > 0 && (
                          <span className="badge">
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        )}
                      </span>
                    ) : item.icon}
                    <span className="nav-link-label">{item.label}</span>
                    <span className="nav-link-short">{item.shortLabel}</span>
                    {isActive && <span className="nav-underline" />}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </div>
      </nav>

      {/* ── Bottom Tab Bar (mobile) ── */}
      <nav className="bottom-nav" aria-label="เมนูหลัก">
        <div className="bottom-nav-inner">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `bottom-nav-item${isActive ? ' active' : ''}`}
            >
              <span className="bottom-nav-icon">
                {item.icon}
                {item.to === '/notifications' && unreadCount > 0 && (
                  <span className="bottom-badge">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </span>
              <span>{item.shortLabel}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </>
  );
}