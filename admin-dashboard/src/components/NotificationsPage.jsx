// NotificationsPage.jsx
import { useEffect, useState, useCallback, useRef } from 'react';
import {
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  resolveNotification,
} from '../api/adminApi';

import { useAdminStream } from '../hooks/useAdminStream';
import Navbar from './Navbar';

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

function timeAgo(dateStr) {
  const d = Date.now() - new Date(dateStr).getTime();

  if (d < 60000) return 'เมื่อกี้';
  if (d < 3600000) return `${Math.floor(d / 60000)} นาทีที่แล้ว`;
  if (d < 86400000) return `${Math.floor(d / 3600000)} ชม. ที่แล้ว`;

  return `${Math.floor(d / 86400000)} วันที่แล้ว`;
}

const TYPE_META = {
  OUT_OF_STOCK: {
    icon: 'ti-package-off',
    label: 'สินค้าหมด',
    iconBg: '#FAEEDA',
    iconColor: '#854F0B',
    badgeBg: '#FAEEDA',
    badgeColor: '#854F0B',
    borderColor: '#BA7517',
  },

  ERROR: {
    icon: 'ti-alert-triangle',
    label: 'ข้อผิดพลาด',
    iconBg: '#E6F1FB',
    iconColor: '#185FA5',
    badgeBg: '#E6F1FB',
    badgeColor: '#185FA5',
    borderColor: '#378ADD',
  },

  OFFLINE: {
    icon: 'ti-wifi-off',
    label: 'ขาดการติดต่อ',
    iconBg: '#FCE8E8',
    iconColor: '#C92A2A',
    badgeBg: '#FCE8E8',
    badgeColor: '#C92A2A',
    borderColor: '#E03131',
  },
};

function notifyRead(count = 1) {
  window.dispatchEvent(
    new CustomEvent('notif:read', {
      detail: { count },
    }),
  );
}

const sectionCard = {
  background: 'var(--color-background-primary)',
  border: '1px solid var(--color-border-tertiary)',
  borderRadius: 22,
  padding: '1rem',
  boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
};

// ─────────────────────────────────────────────────────────────
// Metric Card
// ─────────────────────────────────────────────────────────────

function MetricCard({ label, value, valueColor, icon }) {
  return (
    <div
      style={{
        background: 'var(--color-background-primary)',
        border: '1px solid var(--color-border-tertiary)',
        borderRadius: 20,
        padding: '1rem',
        minHeight: 100,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'all 0.15s ease',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 13,
          color: 'var(--color-text-secondary)',
        }}
      >
        <i
          className={`ti ${icon}`}
          style={{
            fontSize: 18,
          }}
        />

        {label}
      </div>

      <div
        style={{
          fontSize: 30,
          fontWeight: 700,
          color: valueColor ?? 'var(--color-text-primary)',
        }}
      >
        {value}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Notification Card
// ─────────────────────────────────────────────────────────────

function NotifCard({ notif, onRead, onResolve }) {
  const meta = TYPE_META[notif.type] ?? TYPE_META.ERROR;

  const isResolved = !!notif.resolvedAt;
  const isUnread = !notif.isRead && !isResolved;

  return (
    <div
      style={{
        background: 'var(--color-background-primary)',
        border: isUnread
          ? `1.5px solid ${meta.borderColor}`
          : '1px solid var(--color-border-tertiary)',

        borderRadius: 22,
        padding: '1rem 1.2rem',

        boxShadow: isUnread
          ? `0 0 0 4px ${meta.borderColor}12`
          : '0 1px 4px rgba(0,0,0,0.03)',

        opacity: isResolved ? 0.55 : 1,

        transition: 'all 0.15s ease',

        transform: isUnread ? 'translateY(-1px)' : 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          gap: 12,
          alignItems: 'flex-start',
        }}
      >
        {/* unread dot */}

        {isUnread && (
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: '#5F9D1A',
              marginTop: 7,
              flexShrink: 0,
            }}
          />
        )}

        {/* icon */}

        <div
          style={{
            width: 42,
            height: 42,
            borderRadius: 14,
            background: meta.iconBg,
            color: meta.iconColor,

            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',

            flexShrink: 0,

            fontSize: 18,
          }}
        >
          <i className={`ti ${meta.icon}`} />
        </div>

        {/* content */}

        <div
          style={{
            flex: 1,
            minWidth: 0,
          }}
        >
          {/* Header */}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
              alignItems: 'flex-start',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  color: 'var(--color-text-primary)',
                }}
              >
                {notif.title}
              </div>

              <div
                style={{
                  fontSize: 13,
                  color: 'var(--color-text-secondary)',
                  marginTop: 4,
                  lineHeight: 1.5,
                }}
              >
                {notif.message}
              </div>
            </div>

            <div
              style={{
                fontSize: 12,
                color: 'var(--color-text-tertiary)',
                whiteSpace: 'nowrap',
              }}
            >
              {timeAgo(notif.createdAt)}
            </div>
          </div>

          {/* Items */}

          {notif.items?.length > 0 && (
            <div
              style={{
                marginTop: 12,
                background: 'var(--color-background-secondary)',
                borderRadius: 16,
                padding: '10px 12px',
                border: '1px solid var(--color-border-tertiary)',
              }}
            >
              {notif.items.map((item, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '4px 0',
                    fontSize: 13,
                    color: 'var(--color-text-secondary)',
                  }}
                >
                  <i className="ti ti-archive" />

                  <span>
                    ช่อง {item.slotNumber} — {item.productName}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Badges */}

          <div
            style={{
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
              alignItems: 'center',
              marginTop: 12,
            }}
          >
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                padding: '4px 10px',
                borderRadius: 999,

                background: meta.badgeBg,
                color: meta.badgeColor,

                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <i className={`ti ${meta.icon}`} />

              {meta.label}
            </span>

            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                padding: '4px 10px',
                borderRadius: 999,

                background: isUnread
                  ? '#EAF3DE'
                  : 'var(--color-background-secondary)',

                color: isUnread
                  ? '#3B6D11'
                  : 'var(--color-text-secondary)',
              }}
            >
              {notif.isRead ? 'อ่านแล้ว' : 'ยังไม่อ่าน'}
            </span>

            {isResolved && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: 'var(--color-background-secondary)',
                  color: 'var(--color-text-secondary)',
                }}
              >
                resolved
              </span>
            )}

            {notif.machine && (
              <span
                style={{
                  fontSize: 12,
                  color: 'var(--color-text-secondary)',

                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <i className="ti ti-map-pin" />

                {notif.machine.location}
              </span>
            )}
          </div>

          {/* Actions */}

          {!isResolved && (
            <div
              style={{
                display: 'flex',
                gap: 8,
                marginTop: 14,
                paddingTop: 12,
                borderTop: '1px solid var(--color-border-tertiary)',
                flexWrap: 'wrap',
              }}
            >
              {!notif.isRead && (
                <button
                  onClick={() => onRead(notif.id)}
                  style={{
                    fontSize: 12,
                    padding: '7px 12px',
                    borderRadius: 12,
                    border: '1px solid var(--color-border-info)',
                    background: 'transparent',
                    color: 'var(--color-text-info)',
                    cursor: 'pointer',

                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <i className="ti ti-eye" />

                  ทำเครื่องหมายว่าอ่าน
                </button>
              )}

              {notif.isRead && (
                <button
                  onClick={() => onResolve(notif.id)}
                  style={{
                    fontSize: 12,
                    padding: '7px 12px',
                    borderRadius: 12,
                    border: '1px solid var(--color-border-secondary)',
                    background: 'transparent',
                    color: 'var(--color-text-secondary)',
                    cursor: 'pointer',

                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <i className="ti ti-circle-check" />

                  Resolved
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Pagination — same style as TransactionsPage
// ─────────────────────────────────────────────────────────────

function Pagination({ page, totalPages, totalItems, perPage, onChange }) {
  if (totalPages <= 1) return null;

  const from = (page - 1) * (perPage ?? 20) + 1;
  const to   = Math.min(page * (perPage ?? 20), totalItems ?? page * (perPage ?? 20));

  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
    if (totalPages <= 5) return i + 1;
    if (page <= 3) return i + 1;
    if (page >= totalPages - 2) return totalPages - 4 + i;
    return page - 2 + i;
  });

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mt-8">
      <p className="text-sm text-cb-ink-soft">
        {totalItems != null ? (
          <>
            แสดง <span className="font-medium text-cb-ink">{from}–{to}</span> จาก{' '}
            <span className="font-medium text-cb-ink">{totalItems.toLocaleString()}</span> รายการ
          </>
        ) : (
          <>หน้า <span className="font-medium text-cb-ink">{page}</span> จาก <span className="font-medium text-cb-ink">{totalPages}</span></>
        )}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(1)}
          disabled={page === 1}
          className="rounded-lg px-2.5 py-1.5 text-sm text-cb-ink-soft hover:bg-cb-bg-soft disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >«</button>
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page === 1}
          className="rounded-lg px-2.5 py-1.5 text-sm text-cb-ink-soft hover:bg-cb-bg-soft disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >‹</button>

        {pages.map(p => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            className={`rounded-lg min-w-[34px] px-2.5 py-1.5 text-sm font-medium transition-colors
              ${p === page
                ? 'cb-btn cb-btn-primary'
                : 'text-cb-ink-soft hover:bg-cb-bg-soft'}`}
          >{p}</button>
        ))}

        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page === totalPages}
          className="rounded-lg px-2.5 py-1.5 text-sm text-cb-ink-soft hover:bg-cb-bg-soft disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >›</button>
        <button
          type="button"
          onClick={() => onChange(totalPages)}
          disabled={page === totalPages}
          className="rounded-lg px-2.5 py-1.5 text-sm text-cb-ink-soft hover:bg-cb-bg-soft disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >»</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [meta, setMeta] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [page, setPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const initialLoadDone = useRef(false);

  const [actionLoading, setActionLoading] = useState(false);

  const [filters, setFilters] = useState({
    type: 'ALL',
    unreadOnly: false,
    includeResolved: false,
    searchQuery: '',
  });

  function updateFilter(key, value) {
    setFilters((p) => ({
      ...p,
      [key]: value,
    }));

    setPage(1);
  }

  // ── Scroll to top on page change ──────────────────────────
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page]);

  // ─────────────────────────────────────────────────────────

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const currentType =
        filters.type === 'ALL' ? '' : filters.type;

      const res = await fetchNotifications({
        type: currentType,
        unreadOnly: filters.unreadOnly,
        includeResolved: filters.includeResolved,
        searchQuery: filters.searchQuery,
        page,
        limit: 20,
      });

      if (!res) {
        setNotifications([]);
        return;
      }

      if (Array.isArray(res)) {
        setNotifications(res);
        setMeta(null);
      } else if (res && Array.isArray(res.data)) {
        setNotifications(res.data);
        setMeta(res.meta || null);
      } else {
        setNotifications([]);
      }
    } catch (err) {
      if (err.message !== 'SESSION_EXPIRED') {
        setError(err.message);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const isRefresh = initialLoadDone.current;
      load(isRefresh);
      initialLoadDone.current = true;
    }, 300);

    return () => clearTimeout(timer);
  }, [load]);

  // ── SSE ───────────────────────────────────────────────────

  useAdminStream((event) => {
    if (event.type === 'notification.updated') {
      setNotifications((prev) => {
        const idx = prev.findIndex(
          (n) => n.id === event.notification.id,
        );

        if (idx !== -1) {
          const updated = [...prev];

          updated[idx] = {
            ...updated[idx],
            ...event.notification,
          };

          return updated;
        }

        return [event.notification, ...prev];
      });
    }

    if (event.type === 'notification.resolved') {
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === event.notificationId
            ? {
                ...n,
                resolvedAt: new Date().toISOString(),
              }
            : n,
        ),
      );
    }
  });

  // ── Actions ───────────────────────────────────────────────

  async function handleRead(id) {
    try {
      await markNotificationRead(id);

      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id
            ? {
                ...n,
                isRead: true,
              }
            : n,
        ),
      );

      notifyRead(1);
    } catch (err) {
      if (err.message !== 'SESSION_EXPIRED') {
        alert(err.message);
      }
    }
  }

  async function handleResolve(id) {
    try {
      await resolveNotification(id);

      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id
            ? {
                ...n,
                resolvedAt: new Date().toISOString(),
                isRead: true,
              }
            : n,
        ),
      );

      notifyRead(1);
    } catch (err) {
      if (err.message !== 'SESSION_EXPIRED') {
        alert(err.message);
      }
    }
  }

  async function handleMarkAllRead() {
    setActionLoading(true);

    try {
      await markAllNotificationsRead(filters.type);

      const unreadCount = notifications.filter(
        (n) => !n.isRead && !n.resolvedAt,
      ).length;

      setNotifications((prev) =>
        prev.map((n) =>
          !n.resolvedAt
            ? {
                ...n,
                isRead: true,
              }
            : n,
        ),
      );

      notifyRead(unreadCount);
    } catch (err) {
      if (err.message !== 'SESSION_EXPIRED') {
        alert(err.message);
      }
    } finally {
      setActionLoading(false);
    }
  }

  // ─────────────────────────────────────────────────────────

  const active = notifications.filter((n) => !n.resolvedAt);

  const resolved = notifications.filter(
    (n) => n.resolvedAt,
  );

  const metrics = {
    total: meta?.total ?? 0,

    unread: notifications.filter(
      (n) => !n.isRead && !n.resolvedAt,
    ).length,



    stock: notifications.filter(
      (n) =>
        n.type === 'OUT_OF_STOCK' &&
        !n.resolvedAt,
    ).length,

    error: notifications.filter(
      (n) =>
        n.type === 'ERROR' &&
        !n.resolvedAt,
    ).length,

    offline: notifications.filter(
      (n) =>
        n.type === 'OFFLINE' &&
        !n.resolvedAt,
    ).length,
  };

  // ─────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────

  return (
    <div
      style={{
        minHeight: '100vh',

        background:
          'linear-gradient(to bottom, var(--color-background-secondary), var(--color-background-tertiary))',
      }}
    >
      <Navbar />

      {/* Header */}

      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,

          backdropFilter: 'blur(14px)',

          background: 'rgba(255,255,255,0.82)',

          borderBottom:
            '1px solid var(--color-border-tertiary)',
        }}
      >
        <div
          style={{
            maxWidth: 980,
            margin: '0 auto',
            padding: '1rem 1.5rem',

            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h1
                style={{
                  fontSize: 24,
                  fontWeight: 700,
                  margin: 0,
                }}
              >
                การแจ้งเตือน
              </h1>
              {refreshing && (
                <svg className="h-5 w-5 animate-spin text-cb-ink-soft" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
              )}
            </div>

            <p
              style={{
                fontSize: 13,
                color: 'var(--color-text-secondary)',
                marginTop: 4,
              }}
            >
              ติดตามสถานะตู้และสินค้าในระบบ
            </p>
          </div>

          <button
            onClick={handleMarkAllRead}
            disabled={actionLoading}
            style={{
              fontSize: 13,
              padding: '10px 14px',
              borderRadius: 14,

              border:
                '1px solid var(--color-border-secondary)',

              background:
                'var(--color-background-primary)',

              cursor: 'pointer',

              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <i className="ti ti-checks" />

            {actionLoading
              ? 'กำลังดำเนินการ...'
              : 'อ่านทั้งหมด'}
          </button>
        </div>
      </header>

      {/* Main */}

      <main
        style={{
          maxWidth: 980,
          margin: '0 auto',
          padding: '1.5rem',
          paddingBottom: 'calc(6rem + env(safe-area-inset-bottom, 0px))',
        }}
      >
        {/* Metrics */}

        <div
          style={{
            display: 'grid',

            gridTemplateColumns:
              'repeat(auto-fit, minmax(150px, 1fr))',

            gap: 12,

            marginBottom: '1.5rem',
          }}
        >
          <MetricCard
            label="ทั้งหมด"
            value={metrics.total}
            icon="ti-bell"
          />

          <MetricCard
            label="ยังไม่อ่าน"
            value={metrics.unread}
            icon="ti-circle-dot"
            valueColor="var(--color-text-warning)"
          />



          <MetricCard
            label="สินค้าหมด"
            value={metrics.stock}
            icon="ti-package-off"
            valueColor="var(--color-text-warning)"
          />

          <MetricCard
            label="ข้อผิดพลาด"
            value={metrics.error}
            icon="ti-alert-triangle"
            valueColor="var(--color-text-info)"
          />

          <MetricCard
            label="ตู้ขาดการติดต่อ"
            value={metrics.offline}
            icon="ti-wifi-off"
            valueColor="#C92A2A"
          />
        </div>

        {/* Filters */}

        <div
          style={{
            ...sectionCard,

            display: 'flex',
            gap: 12,
            flexWrap: 'wrap',
            alignItems: 'center',

            marginBottom: '1.5rem',
          }}
        >
          <input
            type="text"
            placeholder="ค้นหาชื่อตู้ หรือ ข้อความ..."
            value={filters.searchQuery}
            onChange={(e) =>
              updateFilter(
                'searchQuery',
                e.target.value,
              )
            }
            style={{
              flex: 1,
              minWidth: 200,

              padding: '10px 14px',

              borderRadius: 14,

              border:
                '1px solid var(--color-border-tertiary)',

              background:
                'var(--color-background-secondary)',
            }}
          />

          <select
            value={filters.type}
            onChange={(e) =>
              updateFilter('type', e.target.value)
            }
            style={{
              padding: '10px 12px',
              borderRadius: 14,
            }}
          >
            <option value="ALL">
              ประเภท: ทั้งหมด
            </option>



            <option value="OUT_OF_STOCK">
              สินค้าหมด
            </option>

            <option value="ERROR">
              ข้อผิดพลาด
            </option>

            <option value="OFFLINE">
              ตู้ขาดการติดต่อ
            </option>
          </select>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,

              fontSize: 13,
              color: 'var(--color-text-secondary)',
            }}
          >
            <input
              type="checkbox"
              checked={filters.unreadOnly}
              onChange={(e) =>
                updateFilter(
                  'unreadOnly',
                  e.target.checked,
                )
              }
            />

            ยังไม่อ่านเท่านั้น
          </label>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,

              fontSize: 13,
              color: 'var(--color-text-secondary)',
            }}
          >
            <input
              type="checkbox"
              checked={filters.includeResolved}
              onChange={(e) =>
                updateFilter(
                  'includeResolved',
                  e.target.checked,
                )
              }
            />

            รวม resolved
          </label>

          {meta && (
            <span
              style={{
                fontSize: 12,
                color: 'var(--color-text-tertiary)',
              }}
            >
              พบ {meta.total} รายการ
            </span>
          )}
        </div>

        {/* Loading */}

        {loading && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                style={{
                  height: 120,

                  borderRadius: 22,

                  background:
                    'var(--color-background-secondary)',

                  animation:
                    'pulse 1.5s ease-in-out infinite',
                }}
              />
            ))}
          </div>
        )}

        {/* Error */}

        {!loading && error && (
          <div
            style={{
              ...sectionCard,

              border:
                '1px solid var(--color-border-danger)',

              background:
                'var(--color-background-danger)',

              color: 'var(--color-text-danger)',
            }}
          >
            {error}
          </div>
        )}

        {/* Empty */}

        {!loading &&
          !error &&
          notifications.length === 0 && (
            <div
              style={{
                ...sectionCard,

                textAlign: 'center',

                padding: '3.5rem 1.5rem',

                marginBottom:
                  'calc(2rem + env(safe-area-inset-bottom, 0px))',
              }}
            >
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: '50%',

                  background:
                    'var(--color-background-secondary)',

                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',

                  margin: '0 auto 16px',
                }}
              >
                <i
                  className="ti ti-bell-off"
                  style={{
                    fontSize: 28,
                    color: 'var(--color-text-tertiary)',
                  }}
                />
              </div>

              <div
                style={{
                  fontSize: 14,
                  fontWeight: 500,
                  color: 'var(--color-text-primary)',
                }}
              >
                ไม่พบการแจ้งเตือน
              </div>

              <div
                style={{
                  fontSize: 13,
                  color: 'var(--color-text-tertiary)',
                  marginTop: 4,
                }}
              >
                ลองปรับตัวกรองหรือคำค้นหาดูอีกครั้ง
              </div>
            </div>
          )}

        {/* Active */}

        {!loading && !error && active.length > 0 && (
          <div style={{ marginBottom: '2rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',

                marginBottom: 12,
              }}
            >
              <h2
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  margin: 0,
                }}
              >
                ยังไม่ได้แก้ไข
              </h2>

              <span
                style={{
                  background: '#FCEBEB',
                  color: '#A32D2D',

                  padding: '4px 10px',

                  borderRadius: 999,

                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {active.length}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              {active.map((n) => (
                <NotifCard
                  key={n.id}
                  notif={n}
                  onRead={handleRead}
                  onResolve={handleResolve}
                />
              ))}
            </div>
          </div>
        )}

        {/* Resolved */}

        {!loading &&
          !error &&
          resolved.length > 0 && (
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',

                  marginBottom: 12,
                }}
              >
                <h2
                  style={{
                    fontSize: 16,
                    fontWeight: 700,
                    margin: 0,
                  }}
                >
                  resolved แล้ว
                </h2>

                <span
                  style={{
                    background:
                      'var(--color-background-secondary)',

                    color:
                      'var(--color-text-secondary)',

                    padding: '4px 10px',

                    borderRadius: 999,

                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {resolved.length}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                {resolved.map((n) => (
                  <NotifCard
                    key={n.id}
                    notif={n}
                    onRead={handleRead}
                    onResolve={handleResolve}
                  />
                ))}
              </div>
            </div>
          )}

        {/* Pagination */}

        {!loading && meta && meta.totalPages > 1 && (
          <Pagination
            page={page}
            totalPages={meta.totalPages}
            totalItems={meta.total}
            perPage={20}
            onChange={(p) => setPage(p)}
          />
        )}
      </main>
    </div>
  );
}