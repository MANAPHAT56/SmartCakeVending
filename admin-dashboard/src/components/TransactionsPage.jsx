// TransactionsPage.jsx
// ใช้ร่วมกับ AdminDashboard.jsx และ Navbar ที่แชร์กัน
// สมมติว่า path ของ router คือ /transactions

import { useEffect, useState, useCallback, useMemo } from 'react';
import Navbar from '../components/Navbar';
import { getTransactions } from '../api/adminApi';

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatThaiDate(isoString) {
  return new Intl.DateTimeFormat('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(isoString));
}

function formatThaiDateShort(isoString) {
  return new Intl.DateTimeFormat('th-TH', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(isoString));
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    minimumFractionDigits: 2,
  }).format(amount);
}

// ── Status Config ─────────────────────────────────────────────────────────────

const PAYMENT_STATUS_CONFIG = {
  SUCCEEDED: {
    label: 'สำเร็จ',
    badge: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
    accent: 'bg-emerald-500',
    cardBorder: 'border-l-emerald-400',
    dot: 'bg-emerald-500',
  },
  PENDING: {
    label: 'รอดำเนินการ',
    badge: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
    accent: 'bg-amber-400',
    cardBorder: 'border-l-amber-400',
    dot: 'bg-amber-400',
  },
  FAILED: {
    label: 'ล้มเหลว',
    badge: 'bg-red-50 text-red-600 ring-1 ring-red-200',
    accent: 'bg-red-500',
    cardBorder: 'border-l-red-400',
    dot: 'bg-red-500',
  },
  CANCELLED: {
    label: 'ยกเลิก',
    badge: 'bg-slate-100 text-slate-500 ring-1 ring-slate-200',
    accent: 'bg-slate-400',
    cardBorder: 'border-l-slate-300',
    dot: 'bg-slate-400',
  },
};

// ── Payment Status Badge ──────────────────────────────────────────────────────

function PaymentStatusBadge({ status, size = 'md' }) {
  const cfg = PAYMENT_STATUS_CONFIG[status] ?? {
    label: status ?? 'ไม่ระบุ',
    badge: 'bg-slate-100 text-slate-500',
    dot: 'bg-slate-400',
  };

  const sizeClass = size === 'sm'
    ? 'px-2 py-0.5 text-[10px]'
    : 'px-2.5 py-0.5 text-xs';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${sizeClass} ${cfg.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

// ── Desktop Table Row ─────────────────────────────────────────────────────────

function TransactionRow({ tx }) {
  return (
    <tr className="group border-b border-cb-secondary/30 hover:bg-indigo-50/40 transition-colors duration-100">
      <td className="px-4 py-3.5 text-xs font-mono text-cb-ink-soft tabular-nums">
        <span className="group-hover:text-cb-primary-deep transition-colors">
          #{tx.transaction_id}
        </span>
      </td>
      <td className="px-4 py-3.5 text-xs font-mono text-cb-ink-soft max-w-[120px]">
        <span className="truncate block" title={tx.machine_uuid ?? ''}>
          {tx.machine_uuid ?? '—'}
        </span>
      </td>
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          {tx.product_image_url ? (
            <img
              src={tx.product_image_url}
              alt={tx.product_name}
              className="h-8 w-8 rounded-lg object-cover shrink-0 ring-1 ring-black/5"
            />
          ) : (
            <div className="h-8 w-8 rounded-lg bg-cb-bg-soft shrink-0 flex items-center justify-center">
              <svg className="h-4 w-4 text-cb-ink-faint" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
          )}
          <span className="text-sm text-cb-ink font-medium truncate max-w-[160px]" title={tx.product_name}>
            {tx.product_name ?? '—'}
          </span>
        </div>
      </td>
      <td className="px-4 py-3.5 text-sm text-cb-ink-soft">
        <span className="inline-flex items-center gap-1">
          <span className="text-xs text-cb-ink-faint">ช่อง</span>
          <span className="font-semibold text-cb-ink">{tx.slot_number ?? '—'}</span>
        </span>
      </td>
      <td className="px-4 py-3.5">
        <span className="text-sm font-bold text-cb-ink tabular-nums whitespace-nowrap">
          {formatCurrency(tx.amount)}
        </span>
      </td>
      <td className="px-4 py-3.5">
        <PaymentStatusBadge status={tx.payment_status} />
      </td>
      <td className="px-4 py-3.5 text-xs text-cb-ink-faint whitespace-nowrap tabular-nums">
        {formatThaiDate(tx.created_at)}
      </td>
      <td className="px-4 py-3.5">
        {tx.stripe_payment_intent_id ? (
          <span
            className="text-[11px] font-mono text-cb-ink-faint bg-cb-bg-soft px-2 py-0.5 rounded-md ring-1 ring-black/5 cursor-default"
            title={tx.stripe_payment_intent_id}
          >
            {tx.stripe_payment_intent_id.slice(0, 14)}…
          </span>
        ) : (
          <span className="text-cb-ink-faint text-xs">—</span>
        )}
      </td>
    </tr>
  );
}

// ── Mobile Transaction Card ───────────────────────────────────────────────────

function TransactionCard({ tx }) {
  const cfg = PAYMENT_STATUS_CONFIG[tx.payment_status] ?? {
    cardBorder: 'border-l-slate-300',
  };

  return (
    <article
      className={`
        relative rounded-2xl border border-cb-secondary/50 bg-white
        border-l-4 ${cfg.cardBorder}
        shadow-[0_1px_4px_rgba(0,0,0,0.06),0_4px_16px_rgba(0,0,0,0.04)]
        active:scale-[0.99] transition-transform duration-100
        overflow-hidden
      `}
      aria-label={`Transaction #${tx.transaction_id}`}
    >
      {/* Top section: product + status */}
      <div className="px-4 pt-4 pb-3 flex items-start gap-3">
        {/* Product image */}
        {tx.product_image_url ? (
          <img
            src={tx.product_image_url}
            alt={tx.product_name}
            className="h-11 w-11 rounded-xl object-cover shrink-0 ring-1 ring-black/8 mt-0.5"
          />
        ) : (
          <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-cb-bg-soft to-cb-secondary shrink-0 flex items-center justify-center mt-0.5">
            <svg className="h-5 w-5 text-cb-ink-faint" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
        )}

        {/* Product name + meta */}
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-semibold text-cb-ink leading-snug truncate">
            {tx.product_name ?? 'ไม่ระบุสินค้า'}
          </p>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className="text-xs text-cb-ink-soft font-mono">#{tx.transaction_id}</span>
            {tx.slot_number != null && (
              <>
                <span className="text-cb-secondary/60 text-xs">·</span>
                <span className="text-xs text-cb-ink-soft">ช่อง {tx.slot_number}</span>
              </>
            )}
          </div>
        </div>

        {/* Status badge — top right */}
        <div className="shrink-0 mt-0.5">
          <PaymentStatusBadge status={tx.payment_status} size="sm" />
        </div>
      </div>

      {/* Divider */}
      <div className="mx-4 border-t border-cb-secondary/30" />

      {/* Bottom section: amount + machine + date */}
      <div className="px-4 py-3 flex items-center justify-between gap-3">
        {/* Amount — hero number */}
        <span className="text-xl font-bold text-cb-ink tabular-nums tracking-tight">
          {formatCurrency(tx.amount)}
        </span>

        {/* Right meta stack */}
        <div className="flex flex-col items-end gap-0.5 min-w-0">
          {tx.machine_uuid && (
            <span className="text-[11px] font-mono text-cb-ink-faint truncate max-w-[120px]" title={tx.machine_uuid}>
              {tx.machine_uuid}
            </span>
          )}
          <time
            dateTime={tx.created_at}
            className="text-[11px] text-cb-ink-faint whitespace-nowrap tabular-nums"
          >
            {formatThaiDateShort(tx.created_at)}
          </time>
        </div>
      </div>

      {/* Stripe intent — only if present, subtle footer */}
      {tx.stripe_payment_intent_id && (
        <div className="px-4 pb-3 -mt-1">
          <span className="text-[10px] font-mono text-cb-ink-faint/70 bg-cb-bg-soft/70 px-1.5 py-0.5 rounded-md">
            {tx.stripe_payment_intent_id.slice(0, 20)}…
          </span>
        </div>
      )}
    </article>
  );
}

// ── Filter Panel ──────────────────────────────────────────────────────────────

const STATUS_OPTIONS = ['SUCCEEDED', 'PENDING', 'FAILED', 'CANCELLED'];

function FilterPanel({ filters, onChange, onReset }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {/* Payment Status */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-cb-ink-soft tracking-wide uppercase">
          สถานะการชำระ
        </label>
        <select
          value={filters.paymentStatus}
          onChange={(e) => onChange('paymentStatus', e.target.value)}
          className="rounded-xl border border-cb-secondary/60 bg-white px-3 py-2.5 text-sm text-cb-ink focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:border-indigo-400 transition-shadow"
        >
          <option value="">ทั้งหมด</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{PAYMENT_STATUS_CONFIG[s]?.label ?? s}</option>
          ))}
        </select>
      </div>

      {/* Machine UUID */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-cb-ink-soft tracking-wide uppercase">
          ตู้ (machine_uuid)
        </label>
        <input
          type="text"
          placeholder="UUID หรือเลขตู้เดิม"
          value={filters.machineUuid}
          onChange={(e) => onChange('machineUuid', e.target.value)}
          className="rounded-xl border border-cb-secondary/60 bg-white px-3 py-2.5 text-sm text-cb-ink placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:border-indigo-400 transition-shadow"
        />
      </div>

      {/* Date range */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-cb-ink-soft tracking-wide uppercase">
          วันที่เริ่มต้น
        </label>
        <input
          type="date"
          value={filters.startDate}
          onChange={(e) => onChange('startDate', e.target.value)}
          className="rounded-xl border border-cb-secondary/60 bg-white px-3 py-2.5 text-sm text-cb-ink focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:border-indigo-400 transition-shadow"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-cb-ink-soft tracking-wide uppercase">
          วันที่สิ้นสุด
        </label>
        <input
          type="date"
          value={filters.endDate}
          onChange={(e) => onChange('endDate', e.target.value)}
          className="rounded-xl border border-cb-secondary/60 bg-white px-3 py-2.5 text-sm text-cb-ink focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:border-indigo-400 transition-shadow"
        />
      </div>

      {/* Amount range */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-cb-ink-soft tracking-wide uppercase">
          ราคาขั้นต่ำ (฿)
        </label>
        <input
          type="number"
          placeholder="0"
          value={filters.minAmount}
          onChange={(e) => onChange('minAmount', e.target.value)}
          className="rounded-xl border border-cb-secondary/60 bg-white px-3 py-2.5 text-sm text-cb-ink placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:border-indigo-400 transition-shadow"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-cb-ink-soft tracking-wide uppercase">
          ราคาสูงสุด (฿)
        </label>
        <input
          type="number"
          placeholder="9999"
          value={filters.maxAmount}
          onChange={(e) => onChange('maxAmount', e.target.value)}
          className="rounded-xl border border-cb-secondary/60 bg-white px-3 py-2.5 text-sm text-cb-ink placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:border-indigo-400 transition-shadow"
        />
      </div>

      {/* Slot number */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-cb-ink-soft tracking-wide uppercase">
          Slot Number
        </label>
        <input
          type="number"
          placeholder="เช่น 1"
          value={filters.slotNumber}
          onChange={(e) => onChange('slotNumber', e.target.value)}
          className="rounded-xl border border-cb-secondary/60 bg-white px-3 py-2.5 text-sm text-cb-ink placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:border-indigo-400 transition-shadow"
        />
      </div>

      {/* Reset */}
      <div className="flex items-end">
        <button
          type="button"
          onClick={onReset}
          className="w-full rounded-xl border border-cb-secondary/60 bg-white px-3 py-2.5 text-sm font-semibold text-cb-ink-soft hover:bg-cb-bg-soft hover:border-cb-secondary active:scale-[0.98] transition-all duration-100"
        >
          รีเซ็ตตัวกรอง
        </button>
      </div>
    </div>
  );
}

// ── Pagination ────────────────────────────────────────────────────────────────

function Pagination({ pagination, onPageChange }) {
  const { current_page, total_pages, total_items, per_page } = pagination;
  const from = (current_page - 1) * per_page + 1;
  const to = Math.min(current_page * per_page, total_items);

  const pages = Array.from({ length: Math.min(5, total_pages) }, (_, i) => {
    if (total_pages <= 5) return i + 1;
    if (current_page <= 3) return i + 1;
    if (current_page >= total_pages - 2) return total_pages - 4 + i;
    return current_page - 2 + i;
  });

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-cb-ink-soft order-2 sm:order-1">
        แสดง <span className="font-semibold text-cb-ink">{from}–{to}</span> จาก{' '}
        <span className="font-semibold text-cb-ink">{total_items.toLocaleString()}</span> รายการ
      </p>
      <div className="flex items-center gap-1 order-1 sm:order-2">
        <PaginationBtn onClick={() => onPageChange(1)} disabled={current_page === 1} label="หน้าแรก">«</PaginationBtn>
        <PaginationBtn onClick={() => onPageChange(current_page - 1)} disabled={current_page === 1} label="ก่อนหน้า">‹</PaginationBtn>

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            aria-label={`หน้า ${p}`}
            aria-current={p === current_page ? 'page' : undefined}
            className={`rounded-xl min-w-[36px] h-9 px-2.5 text-sm font-semibold transition-all duration-100
              ${p === current_page
                ? 'cb-btn cb-btn-primary shadow-sm'
                : 'text-cb-ink-soft hover:bg-cb-bg-soft hover:text-cb-ink'}`}
          >
            {p}
          </button>
        ))}

        <PaginationBtn onClick={() => onPageChange(current_page + 1)} disabled={current_page === total_pages} label="ถัดไป">›</PaginationBtn>
        <PaginationBtn onClick={() => onPageChange(total_pages)} disabled={current_page === total_pages} label="หน้าสุดท้าย">»</PaginationBtn>
      </div>
    </div>
  );
}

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

// ── Summary Cards ─────────────────────────────────────────────────────────────

function SummaryCard({ label, value, sub, accentClass, icon }) {
  return (
    <div className={`relative rounded-2xl border bg-white shadow-[0_1px_4px_rgba(0,0,0,0.06)] p-4 overflow-hidden ${accentClass ?? 'border-cb-secondary/60'}`}>
      {/* Subtle background decoration */}
      <div className="absolute -right-3 -top-3 h-16 w-16 rounded-full bg-current opacity-[0.03]" aria-hidden />
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-cb-ink-soft tracking-wide uppercase">{label}</p>
        {icon && <span className="text-cb-ink-faint opacity-60" aria-hidden>{icon}</span>}
      </div>
      <p className="mt-2 text-2xl font-bold text-cb-ink tracking-tight tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-cb-ink-faint">{sub}</p>}
    </div>
  );
}

// ── Loading Skeleton ──────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-cb-secondary/40 border-l-4 border-l-cb-secondary/30 bg-white p-4 space-y-3">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-xl bg-cb-secondary/50 animate-pulse shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-cb-secondary/50 animate-pulse rounded-lg w-3/4" />
          <div className="h-3 bg-cb-secondary/30 animate-pulse rounded-lg w-1/2" />
        </div>
        <div className="h-5 w-16 bg-cb-secondary/40 animate-pulse rounded-full" />
      </div>
      <div className="border-t border-cb-secondary/30 pt-3 flex justify-between">
        <div className="h-6 w-24 bg-cb-secondary/50 animate-pulse rounded-lg" />
        <div className="h-4 w-20 bg-cb-secondary/30 animate-pulse rounded-lg" />
      </div>
    </div>
  );
}

function SkeletonRow() {
  const widths = [60, 90, 140, 50, 80, 70, 100, 80];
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

// ── Empty State ───────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3" role="status">
      <div className="h-16 w-16 rounded-2xl bg-cb-bg-soft flex items-center justify-center">
        <svg className="h-8 w-8 text-cb-ink-faint" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      </div>
      <p className="text-sm font-medium text-cb-ink-soft">ไม่พบรายการที่ตรงกับเงื่อนไข</p>
      <p className="text-xs text-cb-ink-faint">ลองเปลี่ยนตัวกรองหรือช่วงวันที่</p>
    </div>
  );
}

// ── Default Filters ───────────────────────────────────────────────────────────

const DEFAULT_FILTERS = {
  paymentStatus: '',
  machineUuid: '',
  startDate: '',
  endDate: '',
  minAmount: '',
  maxAmount: '',
  slotNumber: '',
};

// ── Page ──────────────────────────────────────────────────────────────────────

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination]     = useState(null);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState(null);
  const [page, setPage]                 = useState(1);
  const [limit]                         = useState(15);
  const [filters, setFilters]           = useState(DEFAULT_FILTERS);
  const [showFilters, setShowFilters]   = useState(false);

  // Scroll to top on page change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page]);

  // Summary stats from current page
  const totalAmount    = transactions.reduce((s, tx) => s + tx.amount, 0);
  const completedCount = transactions.filter((tx) => tx.payment_status === 'SUCCEEDED').length;
  const pendingCount   = transactions.filter((tx) => tx.payment_status === 'PENDING').length;

  const filtersKey = useMemo(() => JSON.stringify(filters), [filters]);

  useEffect(() => {
    const activeFilters = JSON.parse(filtersKey);
    setLoading(true);
    setError(null);
    getTransactions(page, limit, activeFilters)
      .then((result) => {
        setTransactions(result.data);
        setPagination(result.pagination);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [page, limit, filtersKey]);

  function handleFilterChange(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  }

  function handleFilterReset() {
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  }

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="min-h-screen cb-page-bg">
      <Navbar />

      {/* ── Page Header ── */}
      <header className="border-b border-cb-secondary/60 bg-white/90 backdrop-blur-md sticky top-0 z-10 px-4 py-4 sm:px-6 sm:py-5">
        <div className="mx-auto max-w-6xl flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-cb-ink tracking-tight sm:text-2xl">
              ประวัติรายการ
            </h1>
            <p className="mt-0.5 text-sm text-cb-ink-soft">
              Transaction และสถานะการชำระเงินทั้งหมด
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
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
      </header>

      {/* ── Filter Panel ── */}
      {showFilters && (
        <section
          id="filter-panel"
          className="border-b border-cb-secondary/60 bg-white/90 backdrop-blur-sm px-4 py-5 sm:px-6"
          aria-label="ตัวกรองรายการ"
        >
          <div className="mx-auto max-w-6xl">
            <FilterPanel
              filters={filters}
              onChange={handleFilterChange}
              onReset={handleFilterReset}
            />
          </div>
        </section>
      )}

      <main className="mx-auto max-w-6xl p-4 sm:p-6 space-y-4" id="main-content">

        {/* ── Summary Cards ── */}
        {!loading && !error && pagination && (
          <section aria-label="สรุปรายการ">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <SummaryCard
                label="ทั้งหมด"
                value={pagination.total_items.toLocaleString()}
                sub="ทุกสถานะ"
                icon={
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2" />
                  </svg>
                }
              />
              <SummaryCard
                label="สำเร็จ"
                value={completedCount}
                sub={`จาก ${transactions.length} รายการ`}
                accentClass="border-emerald-200"
                icon={
                  <svg className="h-5 w-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                }
              />
              <SummaryCard
                label="รอดำเนินการ"
                value={pendingCount}
                sub="หน้านี้"
                accentClass="border-amber-200"
                icon={
                  <svg className="h-5 w-5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                }
              />
              <SummaryCard
                label="ยอดรวม"
                value={formatCurrency(totalAmount)}
                sub={`หน้า ${pagination.current_page}/${pagination.total_pages}`}
                accentClass="border-indigo-200"
                icon={
                  <svg className="h-5 w-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                }
              />
            </div>
          </section>
        )}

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
          <section aria-label="ตารางรายการ" className="hidden sm:block">
            <div className="rounded-2xl border border-cb-secondary/60 bg-white shadow-[0_1px_4px_rgba(0,0,0,0.06)] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left" aria-label="ตารางประวัติรายการ">
                  <thead>
                    <tr className="border-b border-cb-secondary/40 bg-gradient-to-r from-cb-bg-soft to-white">
                      {['ID', 'ตู้', 'สินค้า', 'Slot', 'ยอด', 'สถานะ', 'เวลา', 'Stripe Intent'].map((h) => (
                        <th key={h} scope="col"
                          className="px-4 py-3.5 text-xs font-bold text-cb-ink-soft uppercase tracking-wider whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {loading
                      ? [...Array(8)].map((_, i) => <SkeletonRow key={i} />)
                      : transactions.length === 0
                        ? (
                          <tr>
                            <td colSpan={8}>
                              <EmptyState />
                            </td>
                          </tr>
                        )
                        : transactions.map((tx) => (
                          <TransactionRow key={tx.transaction_id} tx={tx} />
                        ))
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* ── Mobile Loading Skeletons ── */}
        {loading && (
          <>
            {/* Desktop skeleton */}
            <div className="hidden sm:block rounded-2xl border border-cb-secondary/60 bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-cb-secondary/40 bg-cb-bg-soft">
                      {[...Array(8)].map((_, i) => (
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
            {/* Mobile skeleton */}
            <div className="sm:hidden space-y-3" aria-label="กำลังโหลด">
              {[...Array(5)].map((_, i) => <SkeletonCard key={i} />)}
            </div>
          </>
        )}

        {/* ── Mobile Card List ── */}
        {!loading && !error && (
          <section
            className="sm:hidden space-y-3"
            aria-label="รายการ"
            aria-live="polite"
          >
            {transactions.length === 0
              ? <EmptyState />
              : transactions.map((tx) => (
                <TransactionCard key={tx.transaction_id} tx={tx} />
              ))
            }
          </section>
        )}

        {/* ── Pagination ── */}
        {!loading && !error && pagination && pagination.total_pages > 1 && (
          <nav aria-label="การแบ่งหน้า" className="pb-24 sm:pb-8">
            <Pagination pagination={pagination} onPageChange={setPage} />
          </nav>
        )}
      </main>
    </div>
  );
}