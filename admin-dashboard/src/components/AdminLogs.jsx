// AdminLogs.jsx
import { useEffect, useState, useCallback, useRef } from 'react';
import { fetchAdminLogs, fetchMachines } from '../api/adminApi';
import Navbar from './Navbar';

// ─── Constants ────────────────────────────────────────────────────────────────

const ACTION_META = {
  SLOT_OPENED: {
    label: 'เปิดช่องจ่าย',
    bg: 'bg-orange-50', text: 'text-orange-700', ring: 'ring-orange-200', dot: 'bg-orange-400',
  },
  SLOT_UPDATED: {
    label: 'แก้ไข Slot',
    bg: 'bg-indigo-50', text: 'text-cb-primary-deep', ring: 'ring-indigo-200', dot: 'bg-indigo-400',
  },
  MACHINE_STATUS_UPDATED: {
    label: 'เปลี่ยนสถานะตู้',
    bg: 'bg-emerald-50', text: 'text-emerald-700', ring: 'ring-emerald-200', dot: 'bg-emerald-400',
  },
  PRODUCT_CREATED: {
    label: 'เพิ่มสินค้า',
    bg: 'bg-sky-50', text: 'text-sky-700', ring: 'ring-sky-200', dot: 'bg-sky-400',
  },
  PRODUCT_UPDATED: {
    label: 'แก้ไขสินค้า',
    bg: 'bg-violet-50', text: 'text-violet-700', ring: 'ring-violet-200', dot: 'bg-violet-400',
  },
  PRODUCT_DELETED: {
    label: 'ลบสินค้า',
    bg: 'bg-red-50', text: 'text-red-700', ring: 'ring-red-200', dot: 'bg-red-400',
  },
  PRODUCT_RESTORED: {
    label: 'กู้คืนสินค้า',
    bg: 'bg-teal-50', text: 'text-teal-700', ring: 'ring-teal-200', dot: 'bg-teal-400',
  },
};

const DEFAULT_META = {
  label: 'อื่นๆ',
  bg: 'bg-cb-bg-soft', text: 'text-cb-ink-soft', ring: 'ring-slate-200', dot: 'bg-slate-400',
};

const STATUS_LABEL = {
  ACTIVE:      'เปิดใช้งาน',
  INACTIVE:    'ปิดใช้งาน',
  MAINTENANCE: 'ซ่อมบำรุง',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('th-TH', {
    day: '2-digit', month: 'short', year: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

function formatPrice(val) {
  if (val === null || val === undefined) return null;
  return `฿${Number(val).toLocaleString('th-TH', { minimumFractionDigits: 2 })}`;
}

function hasDetails(details) {
  return details && Object.keys(details).length > 0;
}

// ─── Detail Modal ─────────────────────────────────────────────────────────────

function DetailRow({ label, value, highlight }) {
  if (value === null || value === undefined) return null;
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 border-b border-cb-secondary/40 last:border-0">
      <span className="text-xs font-medium text-cb-ink-soft shrink-0 w-28">{label}</span>
      <span className={`text-sm font-mono text-right ${highlight ? 'text-cb-primary-deep font-semibold' : 'text-cb-ink'}`}>
        {value}
      </span>
    </div>
  );
}

function ChangeRow({ label, change, format }) {
  if (!change) return null;
  const from = format ? format(change.from) : String(change.from ?? '—');
  const to   = format ? format(change.to)   : String(change.to   ?? '—');
  const changed = change.from !== change.to;
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 border-b border-cb-secondary/40 last:border-0">
      <span className="text-xs font-medium text-cb-ink-soft shrink-0 w-28">{label}</span>
      <span className="text-sm font-mono text-right flex flex-col items-end gap-0.5">
        <span className="text-cb-ink-faint line-through text-xs">{from}</span>
        <span className={changed ? 'text-cb-primary-deep font-semibold' : 'text-cb-ink'}>{to}</span>
      </span>
    </div>
  );
}

function ImageChangeRow({ label, change }) {
  if (!change) return null;
  const changed = change.from !== change.to;
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 border-b border-cb-secondary/40 last:border-0">
      <span className="text-xs font-medium text-cb-ink-soft shrink-0 w-28">{label}</span>
      <div className="flex flex-col items-end gap-1">
        {change.from
          ? <img src={change.from} alt="เดิม" className="h-10 w-10 rounded object-cover opacity-40 ring-1 ring-slate-200" />
          : <span className="text-xs text-cb-ink-faint">—</span>
        }
        {changed && (
          <>
            <span className="text-xs text-cb-ink-faint">↓</span>
            {change.to
              ? <img src={change.to} alt="ใหม่" className="h-10 w-10 rounded object-cover ring-1 ring-indigo-300" />
              : <span className="text-xs text-cb-ink-faint">—</span>
            }
          </>
        )}
      </div>
    </div>
  );
}

function DetailModal({ log, onClose }) {
  const backdropRef = useRef(null);
  const { action, details, machine, user, created_at } = log;
  const meta = ACTION_META[action] ?? DEFAULT_META;

  function handleBackdrop(e) {
    if (e.target === backdropRef.current) onClose();
  }

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  function renderBody() {
    if (!details) return <p className="text-sm text-cb-ink-faint py-3">ไม่มีข้อมูลเพิ่มเติม</p>;

    switch (action) {

      case 'SLOT_OPENED':
        return (
          <>
            <DetailRow label="Slot"       value={`#${details.slotNumber}`} highlight />
            <DetailRow label="สาเหตุ"     value={details.reason} />
            {details.commandId && <DetailRow label="Command ID" value={details.commandId} />}
          </>
        );

      case 'SLOT_UPDATED': {
        const c = details.changes ?? {};
        return (
          <>
            <DetailRow label="Slot"       value={`#${details.slotNumber}`} />
            <ChangeRow label="สินค้า"     change={c.productName} />
            <ChangeRow label="Stock"      change={c.stockQuantity} format={v => v !== null && v !== undefined ? `${v} ชิ้น` : '—'} />
            <ChangeRow label="ราคา"       change={c.price} format={formatPrice} />
            <ImageChangeRow label="รูปภาพ" change={c.imageUrl} />
          </>
        );
      }

      case 'MACHINE_STATUS_UPDATED': {
        const c = details.changes ?? {};
        return (
          <ChangeRow
            label="สถานะ"
            change={c.status}
            format={v => STATUS_LABEL[v] ?? v ?? '—'}
          />
        );
      }

     case 'PRODUCT_CREATED':
        return (
          <>
            {details.productId && <DetailRow label="รหัสสินค้า" value={details.productId} />}
            <DetailRow label="ชื่อสินค้า"  value={details.name} highlight />
            <DetailRow label="ราคา"        value={formatPrice(details.price)} />
            {details.description && <DetailRow label="คำอธิบาย" value={details.description} />}
            {details.imageUrl && (
              <div className="flex items-start justify-between gap-4 py-2.5">
                <span className="text-xs font-medium text-cb-ink-soft shrink-0 w-28">รูปภาพ</span>
                <img src={details.imageUrl} alt="สินค้า" className="h-14 w-14 rounded-lg object-cover ring-1 ring-slate-200" />
              </div>
            )}
          </>
        );

      case 'PRODUCT_UPDATED': {
        const c = details.changes ?? {};
        return (
          <>
            {details.productId && <DetailRow label="รหัสสินค้า" value={details.productId} />}
            <ChangeRow label="ชื่อสินค้า"  change={c.name} />
            <ChangeRow label="ราคา"        change={c.price}       format={formatPrice} />
            <ChangeRow label="คำอธิบาย"   change={c.description} />
            <ImageChangeRow label="รูปภาพ" change={c.imageUrl} />
          </>
        );
      }

      case 'PRODUCT_DELETED':
      case 'PRODUCT_RESTORED':
        return (
          <>
            {details.productId && <DetailRow label="รหัสสินค้า" value={details.productId} />}
            <DetailRow label="ชื่อสินค้า" value={details.name} highlight />
            <DetailRow label="ราคา"       value={formatPrice(details.price)} />
          </>
        );

      default:
        return (
          <pre className="text-xs text-cb-ink-soft bg-cb-bg-soft rounded-lg p-3 overflow-x-auto whitespace-pre-wrap break-all my-1">
            {JSON.stringify(details, null, 2)}
          </pre>
        );
    }
  }

  return (
    <div
      ref={backdropRef}
      onClick={handleBackdrop}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: 'rgba(15,23,42,0.45)', backdropFilter: 'blur(2px)' }}
    >
      <div
        className="w-full sm:max-w-sm bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden"
        style={{ animation: 'modalIn 0.18s ease-out' }}
      >
        {/* header */}
        <div className={`px-5 py-4 flex items-center justify-between ${meta.bg}`}>
          <div className="flex items-center gap-2.5">
            <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
            <span className={`text-sm font-semibold ${meta.text}`}>{meta.label}</span>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-cb-ink-faint hover:bg-black/5 hover:text-cb-ink-soft transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* detail rows */}
        <div className="px-5 py-1">
          {renderBody()}
        </div>

        {/* footer */}
        <div className="px-5 py-3 mt-1 bg-cb-bg-soft border-t border-cb-secondary/40 space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-cb-ink-faint">ตู้</span>
            <span className="text-cb-ink font-medium">{machine?.name ?? '—'}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-cb-ink-faint">ผู้ดำเนินการ</span>
            <span className="text-cb-ink font-medium">{user?.email ?? `#${user?.id ?? '—'}`}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-cb-ink-faint">เวลา</span>
            <span className="text-cb-ink-soft font-mono">{formatDate(created_at)}</span>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes modalIn {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ActionBadge({ action }) {
  const meta = ACTION_META[action] ?? DEFAULT_META;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${meta.bg} ${meta.text} ${meta.ring}`}>
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

function SkeletonRow() {
  return (
    <tr className="border-b border-cb-secondary/40">
      {[...Array(5)].map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 animate-pulse rounded bg-cb-bg-soft" style={{ width: `${[60, 100, 80, 50, 90][i]}px` }} />
        </td>
      ))}
    </tr>
  );
}

function FilterBar({ filters, setFilters, machines }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
      <select
        className="rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur px-3 py-2 text-sm text-cb-ink focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
        value={filters.action}
        onChange={e => setFilters(p => ({ ...p, action: e.target.value, page: 1 }))}
      >
        <option value="">การกระทำ: ทั้งหมด</option>
        <option value="SLOT_OPENED">เปิดช่องจ่าย</option>
        <option value="SLOT_UPDATED">แก้ไข Slot</option>
        <option value="MACHINE_STATUS_UPDATED">เปลี่ยนสถานะตู้</option>
        <option value="PRODUCT_CREATED">เพิ่มสินค้า</option>
        <option value="PRODUCT_UPDATED">แก้ไขสินค้า</option>
        <option value="PRODUCT_DELETED">ลบสินค้า</option>
        <option value="PRODUCT_RESTORED">กู้คืนสินค้า</option>
      </select>

      <select
        className="rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur px-3 py-2 text-sm text-cb-ink focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
        value={filters.machineId}
        onChange={e => setFilters(p => ({ ...p, machineId: e.target.value, page: 1 }))}
      >
        <option value="">ตู้: ทั้งหมด</option>
        {machines.map(m => (
          <option key={m.machine_uuid} value={m.machine_uuid}>{m.name}</option>
        ))}
      </select>

      {(filters.action || filters.machineId) && (
        <button
          onClick={() => setFilters(p => ({ ...p, action: '', machineId: '', page: 1 }))}
          className="text-sm font-medium text-cb-primary-deep hover:text-cb-primary-deep px-1 transition-colors"
        >
          ล้างตัวกรอง
        </button>
      )}
    </div>
  );
}

// ─── Pagination — same style as TransactionsPage ──────────────────────────────

function Pagination({ page, totalPages, total, limit, onChange }) {
  if (totalPages <= 1) return null;

  const from = (page - 1) * limit + 1;
  const to   = Math.min(page * limit, total);

  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
    if (totalPages <= 5) return i + 1;
    if (page <= 3) return i + 1;
    if (page >= totalPages - 2) return totalPages - 4 + i;
    return page - 2 + i;
  });

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-20 mt-4">
      <p className="text-sm text-cb-ink-soft">
        แสดง <span className="font-medium text-cb-ink">{from}–{to}</span> จาก{' '}
        <span className="font-medium text-cb-ink">{total.toLocaleString()}</span> รายการ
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

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminLogs() {
  const [logs, setLogs]             = useState([]);
  const [machines, setMachines]     = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);
  const [selectedLog, setSelectedLog] = useState(null);

  const [filters, setFilters] = useState({
    action: '', machineId: '', page: 1, limit: 50,
  });

  // ── Scroll to top on page change ──────────────────────────
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [filters.page]);

  useEffect(() => {
    fetchMachines().then(setMachines).catch(() => {});
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchAdminLogs({
      page:      filters.page,
      limit:     filters.limit,
      action:    filters.action    || undefined,
      machineId: filters.machineId || undefined,
    })
      .then(data => {
        setLogs(data.logs);
        setPagination(data.pagination);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="min-h-screen cb-page-bg">
      <Navbar />

      {/* Header */}
      <header className="border-b border-cb-secondary/60 bg-white/85 backdrop-blur px-4 py-4 sm:px-6 sm:py-5">
        <div className="mx-auto max-w-5xl flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-cb-ink tracking-tight sm:text-2xl">ประวัติการจัดการ</h1>
            <p className="mt-0.5 text-sm text-cb-ink-soft">บันทึกการกระทำของแอดมินทั้งหมด</p>
          </div>
          {!loading && !error && (
            <p className="text-sm text-cb-ink-soft">
              ทั้งหมด <span className="font-semibold text-cb-ink">{pagination.total.toLocaleString()}</span> รายการ
            </p>
          )}
        </div>
      </header>

      {/* Filter */}
      <div className="border-b border-cb-secondary/60 bg-white/85 backdrop-blur px-4 py-3 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <FilterBar filters={filters} setFilters={setFilters} machines={machines} />
        </div>
      </div>

      {/* Main */}
      <main
        className="mx-auto max-w-5xl p-4 sm:p-6"
        style={{ paddingBottom: 'calc(3.5rem + env(safe-area-inset-bottom, 0px))' }}
      >
        {error && (
          <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">{error}</div>
        )}

        <div className="overflow-hidden rounded-2xl border border-cb-secondary/60 bg-white/85 backdrop-blur shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-cb-bg-soft text-left text-xs font-semibold uppercase tracking-wide text-cb-ink-soft">
                  <th className="px-4 py-3 whitespace-nowrap">เวลา</th>
                  <th className="px-4 py-3">การกระทำ</th>
                  <th className="px-4 py-3">ตู้</th>
                  <th className="px-4 py-3">ผู้ดำเนินการ</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {loading
                  ? [...Array(8)].map((_, i) => <SkeletonRow key={i} />)
                  : logs.length === 0
                    ? (
                      <tr>
                        <td colSpan={5} className="py-16 text-center text-sm text-cb-ink-faint">ไม่พบรายการประวัติ</td>
                      </tr>
                    )
                    : logs.map(log => (
                      <tr key={log.id}
                        className="border-b border-cb-secondary/40 transition-colors hover:bg-cb-bg-soft/60 last:border-0">
                        <td className="px-4 py-3 whitespace-nowrap text-xs text-cb-ink-soft font-mono tabular-nums">
                          {formatDate(log.created_at)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <ActionBadge action={log.action} />
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {log.machine
                            ? <span className="text-cb-ink font-medium">{log.machine.name}</span>
                            : <span className="text-cb-ink-faint">—</span>
                          }
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="text-cb-ink-soft text-xs">{log.user?.email ?? `#${log.user?.id ?? '—'}`}</span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-right">
                          {hasDetails(log.details) && (
                            <button
                              onClick={() => setSelectedLog(log)}
                              className="inline-flex items-center gap-1 rounded-lg border border-cb-secondary/60 px-2.5 py-1 text-xs font-medium text-cb-ink-soft hover:border-indigo-300 hover:bg-indigo-50 hover:text-cb-primary-deep transition-colors"
                            >
                              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                              รายละเอียด
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                }
              </tbody>
            </table>
          </div>
        </div>

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={filters.limit}
          onChange={p => setFilters(prev => ({ ...prev, page: p }))}
        />
      </main>

      {selectedLog && (
        <DetailModal log={selectedLog} onClose={() => setSelectedLog(null)} />
      )}
    </div>
  );
}