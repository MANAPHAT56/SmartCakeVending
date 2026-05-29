import { useEffect, useState, useCallback } from 'react';
import { apiFetch } from '../api/adminApi';
import { useAdminStream } from '../hooks/useAdminStream';
import Navbar from './Navbar';

// ─── API helpers ──────────────────────────────────────────────────────────────

async function fetchNotifications({ type, unreadOnly, includeResolved }) {
  const params = new URLSearchParams();
  if (type && type !== 'ALL')       params.set('type', type);
  if (unreadOnly)                   params.set('unreadOnly', 'true');
  if (includeResolved)              params.set('includeResolved', 'true');
  return apiFetch(`/api/admin/notifications?${params.toString()}`);
}

async function markRead(id) {
  return apiFetch(`/api/admin/notifications/${id}/read`, { method: 'PATCH' });
}

async function markAllRead(type) {
  const params = new URLSearchParams();
  if (type && type !== 'ALL') params.set('type', type);
  return apiFetch(`/api/admin/notifications/read-all?${params.toString()}`, { method: 'PATCH' });
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(dateStr) {
  const d = Date.now() - new Date(dateStr).getTime();
  if (d < 60000)        return 'เมื่อกี้';
  if (d < 3600000)      return `${Math.floor(d / 60000)} นาทีที่แล้ว`;
  if (d < 86400000)     return `${Math.floor(d / 3600000)} ชม. ที่แล้ว`;
  return `${Math.floor(d / 86400000)} วันที่แล้ว`;
}

const TYPE_META = {
  DOOR_OPEN:    { icon: 'ti-door-exit',    label: 'ประตูเปิด',    iconBg: '#FCEBEB', iconColor: '#A32D2D', badgeBg: '#FCEBEB', badgeColor: '#A32D2D', borderColor: '#E24B4A' },
  OUT_OF_STOCK: { icon: 'ti-package-off',  label: 'สินค้าหมด',   iconBg: '#FAEEDA', iconColor: '#854F0B', badgeBg: '#FAEEDA', badgeColor: '#854F0B', borderColor: '#BA7517' },
  ERROR:        { icon: 'ti-alert-triangle', label: 'ข้อผิดพลาด', iconBg: '#E6F1FB', iconColor: '#185FA5', badgeBg: '#E6F1FB', badgeColor: '#185FA5', borderColor: '#378ADD' },
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function MetricCard({ label, value, valueColor, icon }) {
  return (
    <div style={{ background: 'var(--color-background-secondary)', borderRadius: 'var(--border-radius-md)', padding: '1rem' }}>
      <p style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginBottom: 6 }}>
        <i className={`ti ${icon}`} aria-hidden="true" style={{ marginRight: 4 }} />{label}
      </p>
      <p style={{ fontSize: 22, fontWeight: 500, color: valueColor ?? 'var(--color-text-primary)' }}>{value}</p>
    </div>
  );
}

function NotifCard({ notif, onRead, onResolve }) {
  const meta  = TYPE_META[notif.type] ?? TYPE_META.ERROR;
  const isResolved = !!notif.resolvedAt;
  const isUnread   = !notif.isRead && !isResolved;

  return (
    <div style={{
      background: 'var(--color-background-primary)',
      border: isUnread ? `1.5px solid ${meta.borderColor}` : '0.5px solid var(--color-border-tertiary)',
      borderRadius: 'var(--border-radius-lg)',
      padding: '1rem 1.25rem',
      opacity: isResolved ? 0.55 : 1,
      transition: 'border-color 0.12s',
    }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        {isUnread && (
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#639922', flexShrink: 0, marginTop: 6 }} />
        )}
        <div style={{ width: 34, height: 34, borderRadius: 'var(--border-radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0, background: meta.iconBg, color: meta.iconColor }}>
          <i className={`ti ${meta.icon}`} aria-hidden="true" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--color-text-primary)', margin: 0 }}>{notif.title}</p>
          <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', margin: '2px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{notif.message}</p>

          {notif.items?.length > 0 && (
            <div style={{ marginTop: 8, padding: '8px 10px', background: 'var(--color-background-secondary)', borderRadius: 'var(--border-radius-md)', fontSize: 12, color: 'var(--color-text-secondary)' }}>
              {notif.items.map((item, i) => (
                <div key={i} style={{ padding: '2px 0' }}>
                  <i className="ti ti-archive" aria-hidden="true" style={{ fontSize: 12, marginRight: 4 }} />
                  ช่อง {item.slotNumber} — {item.productName}
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11, fontWeight: 500, padding: '2px 8px', borderRadius: 999, background: meta.badgeBg, color: meta.badgeColor, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <i className={`ti ${meta.icon}`} aria-hidden="true" style={{ fontSize: 11 }} />{meta.label}
            </span>
            <span style={{ fontSize: 11, fontWeight: 500, padding: '2px 8px', borderRadius: 999, background: isUnread ? '#EAF3DE' : 'var(--color-background-secondary)', color: isUnread ? '#3B6D11' : 'var(--color-text-tertiary)' }}>
              {notif.isRead ? 'อ่านแล้ว' : 'ยังไม่อ่าน'}
            </span>
            {isResolved && (
              <span style={{ fontSize: 11, fontWeight: 500, padding: '2px 8px', borderRadius: 999, background: 'var(--color-background-secondary)', color: 'var(--color-text-tertiary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <i className="ti ti-circle-check" aria-hidden="true" style={{ fontSize: 11 }} />resolved
              </span>
            )}
            {notif.machine && (
              <span style={{ fontSize: 12, color: 'var(--color-text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <i className="ti ti-map-pin" aria-hidden="true" style={{ fontSize: 12 }} />{notif.machine.location}
              </span>
            )}
            <span style={{ fontSize: 12, color: 'var(--color-text-tertiary)', marginLeft: 'auto' }}>{timeAgo(notif.createdAt)}</span>
          </div>

          {!isResolved && (
            <div style={{ display: 'flex', gap: 6, marginTop: 10, paddingTop: 10, borderTop: '0.5px solid var(--color-border-tertiary)', flexWrap: 'wrap' }}>
              {!notif.isRead && (
                <button
                  onClick={() => onRead(notif.id)}
                  style={{ fontSize: 12, padding: '4px 10px', borderRadius: 'var(--border-radius-md)', border: '0.5px solid var(--color-border-info)', background: 'transparent', cursor: 'pointer', color: 'var(--color-text-info)', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <i className="ti ti-eye" aria-hidden="true" /> ทำเครื่องหมายว่าอ่าน
                </button>
              )}
              {notif.type !== 'OUT_OF_STOCK' && (
                <button
                  onClick={() => onResolve(notif.id)}
                  style={{ fontSize: 12, padding: '4px 10px', borderRadius: 'var(--border-radius-md)', border: '0.5px solid var(--color-border-secondary)', background: 'transparent', cursor: 'pointer', color: 'var(--color-text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <i className="ti ti-circle-check" aria-hidden="true" /> Resolve
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [filters, setFilters] = useState({
    type:            'ALL',
    unreadOnly:      false,
    includeResolved: false,
    searchQuery:     '',
  });

  // ─── Fetch ──────────────────────────────────────────────────────────────────

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchNotifications(filters);
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      if (err.message !== 'SESSION_EXPIRED') setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters.type, filters.unreadOnly, filters.includeResolved]);

  useEffect(() => { load(); }, [load]);

  // ─── SSE live updates ────────────────────────────────────────────────────────

  useAdminStream((event) => {
    if (event.type === 'notification.updated') {
      setNotifications((prev) => {
        const idx = prev.findIndex((n) => n.id === event.notification.id);
        if (idx !== -1) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], ...event.notification };
          return updated;
        }
        return [event.notification, ...prev];
      });
    }
    if (event.type === 'notification.resolved') {
      setNotifications((prev) =>
        prev.map((n) =>
          n.machineId === event.machineId && n.type === event.notifType
            ? { ...n, resolvedAt: new Date().toISOString() }
            : n
        )
      );
    }
  });

  // ─── Actions ─────────────────────────────────────────────────────────────────

  async function handleRead(id) {
    try {
      await markRead(id);
      setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, isRead: true } : n));
    } catch (err) {
      if (err.message !== 'SESSION_EXPIRED') alert(err.message);
    }
  }

  async function handleResolve(id) {
    try {
      await apiFetch(`/api/admin/notifications/${id}/resolve`, { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, resolvedAt: new Date().toISOString(), isRead: true } : n));
    } catch (err) {
      if (err.message !== 'SESSION_EXPIRED') alert(err.message);
    }
  }

  async function handleMarkAllRead() {
    setActionLoading(true);
    try {
      await markAllRead(filters.type);
      setNotifications((prev) => prev.map((n) => (!n.resolvedAt ? { ...n, isRead: true } : n)));
    } catch (err) {
      if (err.message !== 'SESSION_EXPIRED') alert(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  // ─── Derived state ────────────────────────────────────────────────────────────

  const filtered = notifications.filter((n) => {
    if (filters.searchQuery.trim()) {
      const q = filters.searchQuery.toLowerCase();
      const matchTitle    = n.title?.toLowerCase().includes(q);
      const matchMsg      = n.message?.toLowerCase().includes(q);
      const matchMachine  = n.machine?.name?.toLowerCase().includes(q);
      if (!matchTitle && !matchMsg && !matchMachine) return false;
    }
    return true;
  });

  const active   = filtered.filter((n) => !n.resolvedAt);
  const resolved = filtered.filter((n) =>  n.resolvedAt);

  const metrics = {
    total:    notifications.length,
    unread:   notifications.filter((n) => !n.isRead && !n.resolvedAt).length,
    door:     notifications.filter((n) => n.type === 'DOOR_OPEN'    && !n.resolvedAt).length,
    stock:    notifications.filter((n) => n.type === 'OUT_OF_STOCK' && !n.resolvedAt).length,
    error:    notifications.filter((n) => n.type === 'ERROR'        && !n.resolvedAt).length,
  };

  // ─── Render ───────────────────────────────────────────────────────────────────

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-background-tertiary)' }}>
      <Navbar />

      {/* Header */}
      <header style={{ borderBottom: '0.5px solid var(--color-border-tertiary)', background: 'var(--color-background-primary)', padding: '1rem 1.5rem' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 500, margin: 0 }}>การแจ้งเตือน</h1>
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginTop: 3 }}>ติดตามสถานะตู้และสินค้าในระบบ</p>
          </div>
          <button
            onClick={handleMarkAllRead}
            disabled={actionLoading}
            style={{ fontSize: 13, padding: '7px 14px', borderRadius: 'var(--border-radius-md)', border: '0.5px solid var(--color-border-secondary)', background: 'transparent', cursor: 'pointer', color: 'var(--color-text-primary)', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <i className="ti ti-checks" aria-hidden="true" />
            {actionLoading ? 'กำลังดำเนินการ...' : 'อ่านทั้งหมด'}
          </button>
        </div>
      </header>

      <main style={{ maxWidth: 900, margin: '0 auto', padding: '1.5rem' }}>

        {/* Metrics */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10, marginBottom: '1.5rem' }}>
          <MetricCard label="ทั้งหมด"      icon="ti-bell"            value={metrics.total} />
          <MetricCard label="ยังไม่อ่าน"   icon="ti-circle-dot"      value={metrics.unread} valueColor="var(--color-text-warning)" />
          <MetricCard label="ประตูเปิด"    icon="ti-door-exit"       value={metrics.door}   valueColor="var(--color-text-danger)" />
          <MetricCard label="สินค้าหมด"   icon="ti-package-off"     value={metrics.stock}  valueColor="var(--color-text-warning)" />
          <MetricCard label="ข้อผิดพลาด"  icon="ti-alert-triangle"  value={metrics.error}  valueColor="var(--color-text-info)" />
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', gap: 10, marginBottom: '1.25rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="ค้นหาชื่อตู้ หรือ ข้อความ..."
            value={filters.searchQuery}
            onChange={(e) => setFilters((p) => ({ ...p, searchQuery: e.target.value }))}
            style={{ flex: 1, minWidth: 160 }}
          />
          <select value={filters.type} onChange={(e) => setFilters((p) => ({ ...p, type: e.target.value }))}>
            <option value="ALL">ประเภท: ทั้งหมด</option>
            <option value="DOOR_OPEN">ประตูเปิด</option>
            <option value="OUT_OF_STOCK">สินค้าหมด</option>
            <option value="ERROR">ข้อผิดพลาด</option>
          </select>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--color-text-secondary)', cursor: 'pointer' }}>
            <input type="checkbox" checked={filters.unreadOnly} onChange={(e) => setFilters((p) => ({ ...p, unreadOnly: e.target.checked }))} />
            ยังไม่อ่านเท่านั้น
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--color-text-secondary)', cursor: 'pointer' }}>
            <input type="checkbox" checked={filters.includeResolved} onChange={(e) => setFilters((p) => ({ ...p, includeResolved: e.target.checked }))} />
            รวม resolved
          </label>
          <span style={{ fontSize: 12, color: 'var(--color-text-tertiary)' }}>{filtered.length} รายการ</span>
        </div>

        {/* States */}
        {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[...Array(4)].map((_, i) => (
              <div key={i} style={{ height: 96, borderRadius: 'var(--border-radius-lg)', background: 'var(--color-background-secondary)', animation: 'pulse 1.5s ease-in-out infinite' }} />
            ))}
          </div>
        )}

        {!loading && error && (
          <div style={{ borderRadius: 'var(--border-radius-md)', background: 'var(--color-background-danger)', border: '0.5px solid var(--color-border-danger)', padding: '12px 16px', fontSize: 13, color: 'var(--color-text-danger)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span><i className="ti ti-alert-circle" aria-hidden="true" style={{ marginRight: 6 }} />{error}</span>
            <button onClick={load} style={{ fontSize: 12, padding: '4px 10px', borderRadius: 'var(--border-radius-md)', border: '0.5px solid var(--color-border-danger)', background: 'transparent', cursor: 'pointer', color: 'var(--color-text-danger)' }}>
              <i className="ti ti-refresh" aria-hidden="true" /> ลองใหม่
            </button>
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--color-text-secondary)', fontSize: 14 }}>
            <i className="ti ti-bell-off" aria-hidden="true" style={{ fontSize: 28, display: 'block', marginBottom: 8 }} />
            ไม่พบการแจ้งเตือนที่ตรงกัน
          </div>
        )}

        {/* Active */}
        {!loading && !error && active.length > 0 && (
          <>
            <p style={{ fontSize: 12, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 8 }}>
              ยังไม่ได้แก้ไข ({active.length})
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: '1.5rem' }}>
              {active.map((n) => <NotifCard key={n.id} notif={n} onRead={handleRead} onResolve={handleResolve} />)}
            </div>
          </>
        )}

        {/* Resolved */}
        {!loading && !error && resolved.length > 0 && (
          <>
            <p style={{ fontSize: 12, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 8 }}>
              resolved แล้ว ({resolved.length})
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {resolved.map((n) => <NotifCard key={n.id} notif={n} onRead={handleRead} onResolve={handleResolve} />)}
            </div>
          </>
        )}

      </main>
    </div>
  );
}