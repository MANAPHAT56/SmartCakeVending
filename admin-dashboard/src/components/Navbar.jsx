// Navbar.jsx — Cake Bin themed (logic + API calls unchanged)
import { NavLink, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Cake, Boxes, Receipt, Bell, ScrollText, LogOut, Menu, X, Sparkles, ClipboardList, KeyRound,
} from 'lucide-react';
import { fetchNotifications } from '../api/adminApi';
import { useAdminStream } from '../hooks/useAdminStream';
import { useAuth } from '../AuthContext';

const NAV_ITEMS = [
  { to: '/machines',      label: 'จัดการตู้',         shortLabel: 'ตู้',      end: true,  Icon: Cake },
  { to: '/products',      label: 'จัดการเมนู',        shortLabel: 'เมนู',     end: false, Icon: Boxes },
  { to: '/transactions',  label: 'การชำระเงิน',       shortLabel: 'ชำระเงิน', end: false, Icon: Receipt },
  { to: '/notifications', label: 'การแจ้งเตือน',      shortLabel: 'แจ้งเตือน', end: false, Icon: Bell },  { to: '/registration-requests', label: 'คำขอลงทะเบียน', shortLabel: 'คำขอ', end: false, Icon: ClipboardList },
  { to: '/registration-codes', label: 'รหัสลงทะเบียน', shortLabel: 'รหัส', end: false, Icon: KeyRound },
 
  { to: '/logs',          label: 'ประวัติแอดมิน',     shortLabel: 'ประวัติ',   end: false, Icon: ScrollText },
];

// ── Unread badge hook (logic preserved verbatim) ──
function useUnreadCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    fetchNotifications({ unreadOnly: true })
      .then((res) => {
        if (Array.isArray(res)) setCount(res.length);
        else if (res && res.data) setCount(res.meta?.total ?? res.data.length ?? 0);
        else setCount(0);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handler = (e) => setCount((prev) => Math.max(0, prev - (e.detail?.count ?? 1)));
    window.addEventListener('notif:read', handler);
    return () => window.removeEventListener('notif:read', handler);
  }, []);

  useAdminStream((event) => {
    if (event.type === 'notification.updated') {
      setCount((prev) => {
        const { resolvedAt } = event.notification;
        if (event.shouldAlert && !resolvedAt) return prev + 1;
        return prev;
      });
    }
    if (event.type === 'notification.resolved') setCount((prev) => Math.max(0, prev - 1));
  });

  return count;
}

// ── Brand ──
function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <motion.div
        initial={{ rotate: -8 }}
        animate={{ rotate: [-8, 8, -8] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        className="grid h-9 w-9 place-items-center rounded-2xl shadow-[var(--shadow-cb-sm)] overflow-hidden bg-white/50"
      >
        <img src="/logo-v1.png" alt="Logo" className="w-full h-full object-cover" />
      </motion.div>
        <div className="leading-tight">
        <p className="font-display text-base font-extrabold text-cb-ink">
          บ้านกล่องเค้ก<span className="cb-gradient-text">-Management</span>
        </p>
      </div>
    </div>
  );
}

// ── Desktop link ──
function DesktopLink({ to, end, label, Icon, badge }) {
  return (
    <NavLink to={to} end={end}>
      {({ isActive }) => (
        <motion.span
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.96 }}
          className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
            isActive
              ? 'bg-white text-cb-primary-deep shadow-[var(--shadow-cb-sm)]'
              : 'text-cb-ink-soft hover:bg-white/60 hover:text-cb-ink'
          }`}
        >
          <Icon className="h-4 w-4" />
          <span>{label}</span>
          {badge > 0 && (
            <span className="grid min-w-[18px] place-items-center rounded-full bg-cb-error px-1.5 text-[10px] font-extrabold leading-none text-white">
              {badge > 99 ? '99+' : badge}
            </span>
          )}
        </motion.span>
      )}
    </NavLink>
  );
}

// ── Bottom-tab (mobile) ──
function BottomTab({ to, end, shortLabel, Icon, badge }) {
  return (
    <NavLink to={to} end={end} className="flex-1">
      {({ isActive }) => (
        <div className={`flex flex-col items-center justify-center gap-0.5 py-1.5 ${
          isActive ? 'text-cb-primary-deep' : 'text-cb-ink-faint'
        }`}>
          <div className={`relative grid h-9 w-12 place-items-center rounded-2xl transition-all ${
            isActive ? 'bg-cb-secondary scale-105' : ''
          }`}>
            <Icon className="h-[18px] w-[18px]" />
            {badge > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid min-w-[16px] place-items-center rounded-full bg-cb-error px-1 text-[9px] font-extrabold leading-none text-white ring-2 ring-cb-bg">
                {badge > 9 ? '9+' : badge}
              </span>
            )}
          </div>
          <span className="text-[10px] font-bold">{shortLabel}</span>
        </div>
      )}
    </NavLink>
  );
}

export default function Navbar() {
  const unreadCount = useUnreadCount();
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth() || {};
  const navigate = useNavigate();

  return (
    <>
      {/* ── Top bar ── */}
      <header className="sticky top-0 z-30 border-b border-cb-secondary/60 bg-cb-bg/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:h-16 sm:px-6">
          <button
            onClick={() => navigate('/machines')}
            className="flex-shrink-0"
            aria-label="บ้านกล่องเค้ก Home"
          >
            <Brand />
          </button>

          <nav className="ml-auto hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map(({ to, end, label, Icon }) => (
              <DesktopLink
                key={to}
                to={to}
                end={end}
                label={label}
                Icon={Icon}
                badge={to === '/notifications' ? unreadCount : 0}
              />
            ))}
            {user && (
              <div className="flex items-center gap-2 ml-4 border-l border-cb-secondary/60 pl-4">
                {user.picture ? (
                  <img src={user.picture} alt="Profile" className="h-8 w-8 rounded-full object-cover shadow-[var(--shadow-cb-sm)]" />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-cb-primary-deep text-white text-xs font-bold shadow-[var(--shadow-cb-sm)]">
                    {(user.name || user.email || 'A')[0].toUpperCase()}
                  </div>
                )}
                <button
                  onClick={logout}
                  className="cb-btn cb-btn-ghost !py-1.5 text-sm"
                  aria-label="ออกจากระบบ"
                >
                  <LogOut className="h-4 w-4" /> ออก
                </button>
              </div>
            )}
          </nav>

          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="ml-auto grid h-10 w-10 place-items-center rounded-2xl bg-white shadow-[var(--shadow-cb-sm)] md:hidden"
            aria-label="Toggle menu"
          >
            <AnimatePresence mode="wait" initial={false}>
              {menuOpen
                ? <motion.span key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}><X className="h-5 w-5 text-cb-ink" /></motion.span>
                : <motion.span key="m" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}><Menu className="h-5 w-5 text-cb-ink" /></motion.span>}
            </AnimatePresence>
          </button>
        </div>

        {/* Mobile dropdown sheet */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="overflow-hidden border-t border-cb-secondary/60 bg-cb-bg/95 backdrop-blur md:hidden"
            >
              <div className="space-y-1 px-4 py-3">
                {user && (
                  <div className="mb-2 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-[var(--shadow-cb-sm)]">
                    {user.picture ? (
                      <img src={user.picture} alt="Profile" className="h-10 w-10 rounded-full object-cover shadow-sm" />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cb-primary-deep text-white text-lg font-bold shadow-sm">
                        {(user.name || user.email || 'A')[0].toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="truncate font-bold text-cb-ink">{user.name ?? user.email ?? 'Admin'}</p>
                      <p className="truncate text-xs text-cb-ink-faint">ยินดีต้อนรับกลับมา</p>
                    </div>
                    <button onClick={logout} className="cb-btn cb-btn-secondary !px-3 !py-1.5 text-xs">
                      <LogOut className="h-3.5 w-3.5" /> ออก
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ── Bottom tab bar (mobile) ── */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-cb-secondary/60 bg-cb-bg/95 backdrop-blur-md md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="mx-auto flex max-w-md items-stretch">
          {NAV_ITEMS.map(({ to, end, shortLabel, Icon }) => (
            <BottomTab
              key={to}
              to={to}
              end={end}
              shortLabel={shortLabel}
              Icon={Icon}
              badge={to === '/notifications' ? unreadCount : 0}
            />
          ))}
        </div>
      </nav>

      {/* spacer so content isn't covered by bottom-nav on mobile */}
      <div className="h-14 md:hidden" aria-hidden />
    </>
  );
}
