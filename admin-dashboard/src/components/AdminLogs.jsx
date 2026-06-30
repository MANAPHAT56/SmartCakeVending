// AdminLogs.jsx
// ธีมตรงกับ TransactionsPage.jsx

import { useEffect, useState, useCallback, useRef } from 'react';
import { fetchAdminLogs, fetchMachines } from '../api/adminApi';
import Navbar from './Navbar';

// ─── Constants ────────────────────────────────────────────────────────────────

const ACTION_META = {
  SLOT_OPENED: {
    label: 'เปิดช่องจ่าย',
    badge: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200',
    dot: 'bg-orange-400',
    cardBorder: 'border-l-orange-400',
    accent: 'bg-orange-400',
  },
  SLOT_UPDATED: {
    label: 'แก้ไข Slot',
    badge: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200',
    dot: 'bg-indigo-400',
    cardBorder: 'border-l-indigo-400',
    accent: 'bg-indigo-400',
  },
  MACHINE_STATUS_UPDATED: {
    label: 'เปลี่ยนสถานะตู้',
    badge: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
    dot: 'bg-emerald-500',
    cardBorder: 'border-l-emerald-400',
    accent: 'bg-emerald-500',
  },
  PRODUCT_CREATED: {
    label: 'เพิ่มสินค้า',
    badge: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200',
    dot: 'bg-sky-400',
    cardBorder: 'border-l-sky-400',
    accent: 'bg-sky-400',
  },
  PRODUCT_UPDATED: {
    label: 'แก้ไขสินค้า',
    badge: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200',
    dot: 'bg-violet-400',
    cardBorder: 'border-l-violet-400',
    accent: 'bg-violet-400',
  },
  PRODUCT_DELETED: {
    label: 'ลบสินค้า',
    badge: 'bg-red-50 text-red-600 ring-1 ring-red-200',
    dot: 'bg-red-500',
    cardBorder: 'border-l-red-400',
    accent: 'bg-red-500',
  },
  PRODUCT_RESTORED: {
    label: 'กู้คืนสินค้า',
    badge: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200',
    dot: 'bg-teal-400',
    cardBorder: 'border-l-teal-400',
    accent: 'bg-teal-400',
  },
};

const NOTIFICATION_TYPE_LABEL = {
  OUT_OF_STOCK: 'สินค้าหมดสต๊อก',
};

const FORCE_RESOLVE_REASON_LABEL = {
  ADMIN_FORCE_RESOLVE: 'แอดมินบังคับปิดแจ้งเตือน',
};

const DEFAULT_META = {
  label: 'อื่นๆ',
  badge: 'bg-slate-100 text-slate-500 ring-1 ring-slate-200',
  dot: 'bg-slate-400',
  cardBorder: 'border-l-slate-300',
  accent: 'bg-slate-400',
};

const STATUS_LABEL = {
  ACTIVE:      'เปิดใช้งาน',
  INACTIVE:    'ปิดใช้งาน',
  MAINTENANCE: 'ซ่อมบำรุง',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('th-TH', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso));
}

function formatDateShort(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('th-TH', {
    month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso));
}

function formatPrice(val) {
  if (val === null || val === undefined) return null;
  return new Intl.NumberFormat('th-TH', {
    style: 'currency', currency: 'THB', minimumFractionDigits: 2,
  }).format(val);
}

function hasDetails(details) {
  return details && Object.keys(details).length > 0;
}

// ─── Action Badge ─────────────────────────────────────────────────────────────

function ActionBadge({ action, size = 'md' }) {
  const meta = ACTION_META[action] ?? DEFAULT_META;
  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-xs';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${sizeClass} ${meta.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${meta.dot}`} />
      {meta.label}
    </span>
  );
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
          ? <img src={change.from} alt="เดิม" className="h-10 w-10 rounded-lg object-cover opacity-40 ring-1 ring-black/5" />
          : <span className="text-xs text-cb-ink-faint">—</span>
        }
        {changed && (
          <>
            <span className="text-xs text-cb-ink-faint">↓</span>
            {change.to
              ? <img src={change.to} alt="ใหม่" className="h-10 w-10 rounded-lg object-cover ring-1 ring-indigo-300" />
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
            <DetailRow label="Slot"      value={`#${details.slotNumber}`} />
            <ChangeRow label="สินค้า"    change={c.productName} />
            <ChangeRow label="Stock"     change={c.stockQuantity} format={v => v != null ? `${v} ชิ้น` : '—'} />
            <ChangeRow label="ราคา"      change={c.price} format={formatPrice} />
            <ImageChangeRow label="รูปภาพ" change={c.imageUrl} />
          </>
        );
      }
      case 'MACHINE_STATUS_UPDATED': {
        const c = details.changes ?? {};
        return <ChangeRow label="สถานะ" change={c.status} format={v => STATUS_LABEL[v] ?? v ?? '—'} />;
      }
      case 'PRODUCT_CREATED':
        return (
          <>
            {details.productId && <DetailRow label="รหัสสินค้า" value={details.productId} />}
            <DetailRow label="ชื่อสินค้า" value={details.name} highlight />
            <DetailRow label="ราคา"       value={formatPrice(details.price)} />
            {details.description && <DetailRow label="คำอธิบาย" value={details.description} />}
            {details.imageUrl && (
              <div className="flex items-start justify-between gap-4 py-2.5">
                <span className="text-xs font-medium text-cb-ink-soft shrink-0 w-28">รูปภาพ</span>
                <img src={details.imageUrl} alt="สินค้า" className="h-14 w-14 rounded-xl object-cover ring-1 ring-black/5" />
              </div>
            )}
          </>
        );
      case 'PRODUCT_UPDATED': {
        const c = details.changes ?? {};
        return (
          <>
            {details.productId && <DetailRow label="รหัสสินค้า" value={details.productId} />}
            <ChangeRow label="ชื่อสินค้า" change={c.name} />
            <ChangeRow label="ราคา"       change={c.price}       format={formatPrice} />
            <ChangeRow label="คำอธิบาย"  change={c.description} />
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
      case 'NOTIFICATION_FORCE_RESOLVED': {
        const items = details.unresolvedItems ?? [];
        return (
          <>
            <DetailRow label="ประเภท"   value={NOTIFICATION_TYPE_LABEL[details.type] ?? details.type} highlight />
            <DetailRow label="สาเหตุ"   value={FORCE_RESOLVE_REASON_LABEL[details.reason] ?? details.reason} />
            {items.length > 0 && (
              <div className="flex items-start justify-between gap-4 py-2.5 border-b border-cb-secondary/40 last:border-0">
                <span className="text-xs font-medium text-cb-ink-soft shrink-0 w-28">ช่องที่ได้รับผล</span>
                <div className="flex flex-wrap justify-end gap-1.5">
                  {items.map((it, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center rounded-lg bg-slate-100 text-slate-600 ring-1 ring-slate-200 px-2 py-0.5 text-xs font-semibold"
                    >
                      Slot #{it.slotNumber}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        );
      }
      default:
        return (
          <pre className="text-xs text-cb-ink-soft bg-cb-bg-soft rounded-xl p-3 overflow-x-auto whitespace-pre-wrap break-all my-1">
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
      style={{ background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(2px)' }}
    >
      <div
        className="w-full sm:max-w-sm bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden"
        style={{ animation: 'modalIn 0.18s ease-out' }}
      >
        {/* header */}
        <div className="px-5 py-4 flex items-center justify-between border-b border-cb-secondary/40">
          <div className="flex items-center gap-2.5">
            <ActionBadge action={action} />
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-cb-ink-faint hover:bg-cb-bg-soft hover:text-cb-ink-soft transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* detail rows */}
        <div className="px-5 py-1">{renderBody()}</div>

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
            <span className="text-cb-ink-soft font-mono tabular-nums">{formatDate(created_at)}</span>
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

// ─── Desktop Table Row ────────────────────────────────────────────────────────

function LogRow({ log, onDetail }) {
  return (
    <tr className="group border-b border-cb-secondary/30 hover:bg-indigo-50/40 transition-colors duration-100">
      <td className="px-4 py-3.5 text-xs font-mono text-cb-ink-faint whitespace-nowrap tabular-nums">
        {formatDate(log.created_at)}
      </td>
      <td className="px-4 py-3.5 whitespace-nowrap">
        <ActionBadge action={log.action} />
      </td>
      <td className="px-4 py-3.5 whitespace-nowrap">
        {log.machine
          ? <span className="text-sm text-cb-ink font-medium">{log.machine.name}</span>
          : <span className="text-cb-ink-faint text-sm">—</span>
        }
      </td>
      <td className="px-4 py-3.5 whitespace-nowrap">
        <span className="text-xs text-cb-ink-soft">{log.user?.email ?? `#${log.user?.id ?? '—'}`}</span>
      </td>
      <td className="px-4 py-3.5 whitespace-nowrap text-right">
        {hasDetails(log.details) && (
          <button
            onClick={() => onDetail(log)}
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
  );
}

// ─── Mobile Log Card ──────────────────────────────────────────────────────────

function LogCard({ log, onDetail }) {
  const meta = ACTION_META[log.action] ?? DEFAULT_META;
  const showDetail = hasDetails(log.details);

  return (
    <article
      className={`
        relative rounded-2xl border border-cb-secondary/50 bg-white
        border-l-4 ${meta.cardBorder}
        shadow-[0_1px_4px_rgba(0,0,0,0.06),0_4px_16px_rgba(0,0,0,0.04)]
        active:scale-[0.99] transition-transform duration-100
        overflow-hidden
      `}
      aria-label={`Log: ${meta.label}`}
    >
      {/* Top: badge + time */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-2">
        <ActionBadge action={log.action} size="sm" />
        <time className="text-[11px] font-mono text-cb-ink-faint whitespace-nowrap tabular-nums shrink-0">
          {formatDateShort(log.created_at)}
        </time>
      </div>

      {/* Divider */}
      <div className="mx-4 border-t border-cb-secondary/30" />

      {/* Bottom: machine + user */}
      <div className="px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="text-sm font-semibold text-cb-ink truncate">
            {log.machine?.name ?? '—'}
          </span>
          <span className="text-xs font-mono text-cb-ink-faint truncate">
            {log.user?.email ?? `#${log.user?.id ?? '—'}`}
          </span>
        </div>
        {showDetail && (
          <button
            onClick={() => onDetail(log)}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-cb-secondary/60 px-3 py-1.5 text-xs font-semibold text-cb-ink-soft hover:border-indigo-300 hover:bg-indigo-50 hover:text-cb-primary-deep transition-colors"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            ดูรายละเอียด
          </button>
        )}
      </div>
    </article>
  );
}

// ─── Skeletons ────────────────────────────────────────────────────────────────

function SkeletonRow() {
  const widths = [100, 90, 80, 110, 60];
  return (
    <tr className="border-b border-cb-secondary/30">
      {widths.map((w, i) => (
        <td key={i} className="px-4 py-3.5">
          <div className="h-4 animate-pulse rounded-lg bg-cb-secondary/40" style={{ width: w }} />
        </td>
      ))}
    </tr>
  );
}

function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-cb-secondary/40 border-l-4 border-l-cb-secondary/30 bg-white overflow-hidden">
      <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-2">
        <div className="h-5 w-24 bg-cb-secondary/50 animate-pulse rounded-full" />
        <div className="h-3 w-20 bg-cb-secondary/30 animate-pulse rounded" />
      </div>
      <div className="mx-4 border-t border-cb-secondary/30" />
      <div className="px-4 py-3 flex justify-between">
        <div className="space-y-2">
          <div className="h-4 w-28 bg-cb-secondary/50 animate-pulse rounded-lg" />
          <div className="h-3 w-36 bg-cb-secondary/30 animate-pulse rounded-lg" />
        </div>
        <div className="h-8 w-24 bg-cb-secondary/30 animate-pulse rounded-xl" />
      </div>
    </div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3" role="status">
      <div className="h-16 w-16 rounded-2xl bg-cb-bg-soft flex items-center justify-center">
        <svg className="h-8 w-8 text-cb-ink-faint" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      </div>
      <p className="text-sm font-medium text-cb-ink-soft">ไม่พบรายการประวัติ</p>
      <p className="text-xs text-cb-ink-faint">ลองเปลี่ยนตัวกรองหรือช่วงวันที่</p>
    </div>
  );
}

// ─── Filter Bar ───────────────────────────────────────────────────────────────

const ACTION_OPTIONS = [
  'SLOT_OPENED', 'SLOT_UPDATED', 'MACHINE_STATUS_UPDATED',
  'PRODUCT_CREATED', 'PRODUCT_UPDATED', 'PRODUCT_DELETED', 'PRODUCT_RESTORED',
];

const inputBase =
  'rounded-xl border border-cb-secondary/60 bg-white px-3 py-2.5 text-sm text-cb-ink focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:border-indigo-400 transition-shadow';

function FilterBar({ filters, setFilters, machines }) {
  const hasActive = filters.action || filters.machineId;
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {/* Action */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-cb-ink-soft tracking-wide uppercase">การกระทำ</label>
        <select
          value={filters.action}
          onChange={e => setFilters(p => ({ ...p, action: e.target.value, page: 1 }))}
          className={inputBase}
        >
          <option value="">ทั้งหมด</option>
          {ACTION_OPTIONS.map(a => (
            <option key={a} value={a}>{ACTION_META[a]?.label ?? a}</option>
          ))}
        </select>
      </div>

      {/* Machine */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-cb-ink-soft tracking-wide uppercase">ตู้</label>
        <select
          value={filters.machineId}
          onChange={e => setFilters(p => ({ ...p, machineId: e.target.value, page: 1 }))}
          className={inputBase}
        >
          <option value="">ทั้งหมด</option>
          {machines.map(m => (
            <option key={m.machine_uuid} value={m.machine_uuid}>{m.name}</option>
          ))}
        </select>
      </div>

      {/* Reset */}
      {hasActive && (
        <div className="flex items-end">
          <button
            type="button"
            onClick={() => setFilters(p => ({ ...p, action: '', machineId: '', page: 1 }))}
            className="w-full rounded-xl border border-cb-secondary/60 bg-white px-3 py-2.5 text-sm font-semibold text-cb-ink-soft hover:bg-cb-bg-soft hover:border-cb-secondary active:scale-[0.98] transition-all duration-100"
          >
            รีเซ็ตตัวกรอง
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Pagination ───────────────────────────────────────────────────────────────

function PaginationBtn({ onClick, disabled, label, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="rounded-xl w-9 h-9 flex items-center justify-center text-sm text-cb-ink-soft hover:bg-cb-bg-soft disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-100"
    >
      {children}
    </button>
  );
}

function Pagination({ page, totalPages, total, limit, onChange }) {
  if (totalPages <= 1) return null;
  const from  = (page - 1) * limit + 1;
  const to    = Math.min(page * limit, total);

  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
    if (totalPages <= 5) return i + 1;
    if (page <= 3) return i + 1;
    if (page >= totalPages - 2) return totalPages - 4 + i;
    return page - 2 + i;
  });

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-cb-ink-soft order-2 sm:order-1">
        แสดง <span className="font-semibold text-cb-ink">{from}–{to}</span> จาก{' '}
        <span className="font-semibold text-cb-ink">{total.toLocaleString()}</span> รายการ
      </p>
      <div className="flex items-center gap-1 order-1 sm:order-2">
        <PaginationBtn onClick={() => onChange(1)} disabled={page === 1} label="หน้าแรก">«</PaginationBtn>
        <PaginationBtn onClick={() => onChange(page - 1)} disabled={page === 1} label="ก่อนหน้า">‹</PaginationBtn>
        {pages.map(p => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={`rounded-xl min-w-[36px] h-9 px-2.5 text-sm font-semibold transition-all duration-100
              ${p === page ? 'cb-btn cb-btn-primary shadow-sm' : 'text-cb-ink-soft hover:bg-cb-bg-soft hover:text-cb-ink'}`}
          >
            {p}
          </button>
        ))}
        <PaginationBtn onClick={() => onChange(page + 1)} disabled={page === totalPages} label="ถัดไป">›</PaginationBtn>
        <PaginationBtn onClick={() => onChange(totalPages)} disabled={page === totalPages} label="หน้าสุดท้าย">»</PaginationBtn>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminLogs() {
  const [logs, setLogs]               = useState([]);
  const [machines, setMachines]       = useState([]);
  const [pagination, setPagination]   = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState(null);
  const [selectedLog, setSelectedLog] = useState(null);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    action: '', machineId: '', page: 1, limit: 50,
  });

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

  const activeFilterCount = [filters.action, filters.machineId].filter(Boolean).length;

  return (
    <div className="min-h-screen cb-page-bg">
      <Navbar />

      {/* ── Page Header ── */}
      <header className="border-b border-cb-secondary/60 bg-white/90 backdrop-blur-md sticky top-0 z-10 px-4 py-4 sm:px-6 sm:py-5">
        <div className="mx-auto max-w-5xl flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-cb-ink tracking-tight sm:text-2xl">ประวัติการจัดการ</h1>
            <p className="mt-0.5 text-sm text-cb-ink-soft">บันทึกการกระทำของแอดมินทั้งหมด</p>
          </div>

          <div className="flex items-center gap-3">
            {!loading && !error && (
              <p className="text-sm text-cb-ink-soft">
                ทั้งหมด <span className="font-semibold text-cb-ink">{pagination.total.toLocaleString()}</span> รายการ
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowFilters(v => !v)}
              aria-expanded={showFilters}
              aria-controls="filter-panel"
              className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 touch-manipulation active:scale-[0.97]
                ${showFilters
                  ? 'cb-btn cb-btn-primary shadow-sm'
                  : 'bg-cb-bg-soft text-cb-ink-soft hover:bg-cb-secondary border border-cb-secondary/60'}`}
            >
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
              </svg>
              ตัวกรอง
              {activeFilterCount > 0 && (
                <span className={`absolute -top-1.5 -right-1.5 h-5 w-5 flex items-center justify-center rounded-full text-[10px] font-bold
                  ${showFilters ? 'bg-white text-cb-primary-deep' : 'cb-btn cb-btn-primary'}`}
                  aria-label={`${activeFilterCount} ตัวกรองที่ใช้งาน`}
                >
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ── Filter Panel ── */}
      {showFilters && (
        <section
          id="filter-panel"
          className="border-b border-cb-secondary/60 bg-white/90 backdrop-blur-sm px-4 py-5 sm:px-6"
          aria-label="ตัวกรองรายการ"
        >
          <div className="mx-auto max-w-5xl">
            <FilterBar filters={filters} setFilters={setFilters} machines={machines} />
          </div>
        </section>
      )}

      {/* ── Main ── */}
      <main className="mx-auto max-w-5xl p-4 sm:p-6 space-y-4" id="main-content">

        {/* ── Error ── */}
        {error && (
          <div role="alert" className="rounded-2xl bg-red-50 px-4 py-4 text-sm text-red-700 ring-1 ring-red-200 flex items-start gap-3">
            <svg className="h-5 w-5 text-red-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {/* ── Desktop Table ── */}
        {!loading && !error && (
          <section aria-label="ตารางประวัติ" className="hidden sm:block">
            <div className="rounded-2xl border border-cb-secondary/60 bg-white shadow-[0_1px_4px_rgba(0,0,0,0.06)] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left" aria-label="ตารางประวัติการจัดการ">
                  <thead>
                    <tr className="border-b border-cb-secondary/40 bg-gradient-to-r from-cb-bg-soft to-white">
                      {['เวลา', 'การกระทำ', 'ตู้', 'ผู้ดำเนินการ', ''].map((h, i) => (
                        <th key={i} scope="col"
                          className="px-4 py-3.5 text-xs font-bold text-cb-ink-soft uppercase tracking-wider whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {logs.length === 0
                      ? (
                        <tr>
                          <td colSpan={5}><EmptyState /></td>
                        </tr>
                      )
                      : logs.map(log => (
                        <LogRow key={log.id} log={log} onDetail={setSelectedLog} />
                      ))
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* ── Loading Skeletons ── */}
        {loading && (
          <>
            {/* Desktop */}
            <div className="hidden sm:block rounded-2xl border border-cb-secondary/60 bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-cb-secondary/40 bg-cb-bg-soft">
                      {[...Array(5)].map((_, i) => (
                        <th key={i} className="px-4 py-3.5">
                          <div className="h-3 w-16 bg-cb-secondary/50 animate-pulse rounded-lg" />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...Array(8)].map((_, i) => <SkeletonRow key={i} />)}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile */}
            <div className="sm:hidden space-y-3" aria-label="กำลังโหลด">
              {[...Array(5)].map((_, i) => <SkeletonCard key={i} />)}
            </div>
          </>
        )}

        {/* ── Mobile Card List ── */}
        {!loading && !error && (
          <section
            className="sm:hidden space-y-3"
            aria-label="รายการประวัติ"
            aria-live="polite"
          >
            {logs.length === 0
              ? <EmptyState />
              : logs.map(log => (
                <LogCard key={log.id} log={log} onDetail={setSelectedLog} />
              ))
            }
          </section>
        )}

        {/* ── Pagination ── */}
        {!loading && !error && (
          <nav aria-label="การแบ่งหน้า" className="pb-24 sm:pb-8">
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={filters.limit}
              onChange={p => setFilters(prev => ({ ...prev, page: p }))}
            />
          </nav>
        )}
      </main>

      {selectedLog && (
        <DetailModal log={selectedLog} onClose={() => setSelectedLog(null)} />
      )}
    </div>
  );
}