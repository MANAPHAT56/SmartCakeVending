// TransactionsPage.jsx
// ใช้ร่วมกับ AdminDashboard.jsx และ Navbar ที่แชร์กัน
// สมมติว่า path ของ router คือ /transactions

import { useEffect, useState, useCallback, useMemo } from 'react';
import Navbar from '../components/Navbar';
import { getTransactions } from '../api/adminApi';

// ---- Helpers ------------------------------------------------------------

function formatThaiDate(isoString) {
  return new Intl.DateTimeFormat('th-TH', {
    year: 'numeric',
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

// ---- Status Badge -------------------------------------------------------

const PAYMENT_STATUS_CONFIG = {
  SUCCEEDED: { label: 'สำเร็จ',      style: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  PENDING:   { label: 'รอดำเนินการ', style: 'bg-yellow-50 text-yellow-700 ring-1 ring-yellow-200' },
  FAILED:    { label: 'ล้มเหลว',     style: 'bg-red-50 text-red-600 ring-1 ring-red-200' },
  CANCELLED: { label: 'ยกเลิก',      style: 'bg-cb-bg-soft text-cb-ink-soft ring-1 ring-slate-200' },
};

function PaymentStatusBadge({ status }) {
  const cfg = PAYMENT_STATUS_CONFIG[status] ?? {
    label: status ?? 'ไม่ระบุ',
    style: 'bg-cb-bg-soft text-cb-ink-soft',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${cfg.style}`}>
      {cfg.label}
    </span>
  );
}

// ---- Transaction Row ----------------------------------------------------

function TransactionRow({ tx }) {
  return (
    <tr className="border-b border-cb-secondary/40 hover:bg-cb-bg-soft transition-colors">
      <td className="px-4 py-3 text-sm font-mono text-cb-ink-soft">#{tx.transaction_id}</td>
      <td className="px-4 py-3 text-sm text-cb-ink font-mono text-xs">{tx.machine_uuid ?? '—'}</td>
      <td className="px-4 py-3 text-sm text-cb-ink">
        <div className="flex items-center gap-2">
          {tx.product_image_url && (
            <img
              src={tx.product_image_url}
              alt={tx.product_name}
              className="h-7 w-7 rounded-md object-cover shrink-0 bg-cb-bg-soft"
            />
          )}
          <span className="truncate max-w-[160px]">{tx.product_name ?? '—'}</span>
        </div>
      </td>
      <td className="px-4 py-3 text-sm text-cb-ink">
        Slot {tx.slot_number ?? '—'}
      </td>
      <td className="px-4 py-3 text-sm font-semibold text-cb-ink whitespace-nowrap">
        {formatCurrency(tx.amount)}
      </td>
      <td className="px-4 py-3">
        <PaymentStatusBadge status={tx.payment_status} />
      </td>
      <td className="px-4 py-3 text-xs text-cb-ink-faint whitespace-nowrap">
        {formatThaiDate(tx.created_at)}
      </td>
      <td className="px-4 py-3 text-xs font-mono text-cb-ink-faint truncate max-w-[140px]">
        {tx.stripe_payment_intent_id
          ? <span title={tx.stripe_payment_intent_id}>{tx.stripe_payment_intent_id.slice(0, 16)}…</span>
          : '—'}
      </td>
    </tr>
  );
}

// ---- Mobile Transaction Card --------------------------------------------

function TransactionCard({ tx }) {
  return (
    <div className="rounded-2xl border border-cb-secondary/60 bg-white/85 backdrop-blur p-4 shadow-sm flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-cb-ink">
            {tx.product_name ?? 'ไม่ระบุสินค้า'}
          </p>
          <p className="text-xs text-cb-ink-faint mt-0.5">
            #{tx.transaction_id} · Slot {tx.slot_number ?? '—'} · {tx.machine_uuid ?? '—'}
            {tx.unit_price != null ? ` · ฿${Number(tx.unit_price).toLocaleString('th-TH')}` : ''}
            {tx.quantity > 1 ? ` · x${tx.quantity}` : ''}
          </p>
        </div>
        <PaymentStatusBadge status={tx.payment_status} />
      </div>
      <div className="flex items-center justify-between mt-1">
        <span className="text-base font-bold text-cb-ink">{formatCurrency(tx.amount)}</span>
        <span className="text-xs text-cb-ink-faint">{formatThaiDate(tx.created_at)}</span>
      </div>
    </div>
  );
}

// ---- Filter Panel -------------------------------------------------------

const STATUS_OPTIONS = ['', 'SUCCEEDED', 'PENDING', 'FAILED', 'CANCELLED'];

function FilterPanel({ filters, onChange, onReset }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {/* Payment Status */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-cb-ink-soft">สถานะการชำระ</label>
        <select
          value={filters.paymentStatus}
          onChange={(e) => onChange('paymentStatus', e.target.value)}
          className="rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur px-3 py-2 text-sm text-cb-ink focus:outline-none focus:ring-2 focus:ring-indigo-400"
        >
          <option value="">ทั้งหมด</option>
          {STATUS_OPTIONS.filter(Boolean).map((s) => (
            <option key={s} value={s}>{PAYMENT_STATUS_CONFIG[s]?.label ?? s}</option>
          ))}
        </select>
      </div>

      {/* Machine UUID (legacy numeric id still accepted by API) */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-cb-ink-soft">ตู้ (machine_uuid)</label>
        <input
          type="text"
          placeholder="UUID หรือเลขตู้เดิม"
          value={filters.machineUuid}
          onChange={(e) => onChange('machineUuid', e.target.value)}
          className="rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur px-3 py-2 text-sm text-cb-ink placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
      </div>

      {/* Date range */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-cb-ink-soft">วันที่เริ่มต้น</label>
        <input
          type="date"
          value={filters.startDate}
          onChange={(e) => onChange('startDate', e.target.value)}
          className="rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur px-3 py-2 text-sm text-cb-ink focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-cb-ink-soft">วันที่สิ้นสุด</label>
        <input
          type="date"
          value={filters.endDate}
          onChange={(e) => onChange('endDate', e.target.value)}
          className="rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur px-3 py-2 text-sm text-cb-ink focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
      </div>

      {/* Amount range */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-cb-ink-soft">ราคาขั้นต่ำ (฿)</label>
        <input
          type="number"
          placeholder="0"
          value={filters.minAmount}
          onChange={(e) => onChange('minAmount', e.target.value)}
          className="rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur px-3 py-2 text-sm text-cb-ink placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-cb-ink-soft">ราคาสูงสุด (฿)</label>
        <input
          type="number"
          placeholder="9999"
          value={filters.maxAmount}
          onChange={(e) => onChange('maxAmount', e.target.value)}
          className="rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur px-3 py-2 text-sm text-cb-ink placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
      </div>

      {/* Slot number */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-cb-ink-soft">Slot Number</label>
        <input
          type="number"
          placeholder="เช่น 1"
          value={filters.slotNumber}
          onChange={(e) => onChange('slotNumber', e.target.value)}
          className="rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur px-3 py-2 text-sm text-cb-ink placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
      </div>

      {/* Reset */}
      <div className="flex items-end">
        <button
          type="button"
          onClick={onReset}
          className="w-full rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur px-3 py-2 text-sm font-medium text-cb-ink-soft hover:bg-cb-bg-soft transition-colors"
        >
          รีเซ็ตตัวกรอง
        </button>
      </div>
    </div>
  );
}

// ---- Pagination ---------------------------------------------------------

function Pagination({ pagination, onPageChange }) {
  const { current_page, total_pages, total_items, per_page } = pagination;
  const from = (current_page - 1) * per_page + 1;
  const to = Math.min(current_page * per_page, total_items);

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-cb-ink-soft">
        แสดง <span className="font-medium text-cb-ink">{from}–{to}</span> จาก{' '}
        <span className="font-medium text-cb-ink">{total_items.toLocaleString()}</span> รายการ
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={current_page === 1}
          className="rounded-lg px-2.5 py-1.5 text-sm text-cb-ink-soft hover:bg-cb-bg-soft disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          «
        </button>
        <button
          type="button"
          onClick={() => onPageChange(current_page - 1)}
          disabled={current_page === 1}
          className="rounded-lg px-2.5 py-1.5 text-sm text-cb-ink-soft hover:bg-cb-bg-soft disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          ‹
        </button>

        {/* Page numbers */}
        {Array.from({ length: Math.min(5, total_pages) }, (_, i) => {
          let page;
          if (total_pages <= 5) {
            page = i + 1;
          } else if (current_page <= 3) {
            page = i + 1;
          } else if (current_page >= total_pages - 2) {
            page = total_pages - 4 + i;
          } else {
            page = current_page - 2 + i;
          }
          return (
            <button
              key={page}
              type="button"
              onClick={() => onPageChange(page)}
              className={`rounded-lg min-w-[34px] px-2.5 py-1.5 text-sm font-medium transition-colors
                ${page === current_page
                  ? 'cb-btn cb-btn-primary'
                  : 'text-cb-ink-soft hover:bg-cb-bg-soft'}`}
            >
              {page}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(current_page + 1)}
          disabled={current_page === total_pages}
          className="rounded-lg px-2.5 py-1.5 text-sm text-cb-ink-soft hover:bg-cb-bg-soft disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          ›
        </button>
        <button
          type="button"
          onClick={() => onPageChange(total_pages)}
          disabled={current_page === total_pages}
          className="rounded-lg px-2.5 py-1.5 text-sm text-cb-ink-soft hover:bg-cb-bg-soft disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          »
        </button>
      </div>
    </div>
  );
}

// ---- Summary Cards ------------------------------------------------------

function SummaryCard({ label, value, sub, accent }) {
  return (
    <div className={`rounded-3xl border border-cb-secondary/60 bg-white shadow-[var(--shadow-cb-sm)] p-4 shadow-sm ${accent ?? 'border-slate-200'}`}>
      <p className="text-xs font-medium text-cb-ink-soft">{label}</p>
      <p className="mt-1 text-xl font-bold text-cb-ink">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-cb-ink-faint">{sub}</p>}
    </div>
  );
}

// ---- Default Filter State -----------------------------------------------

const DEFAULT_FILTERS = {
  paymentStatus: '',
  machineUuid: '',
  startDate: '',
  endDate: '',
  minAmount: '',
  maxAmount: '',
  slotNumber: '',
};

// ---- Page ---------------------------------------------------------------

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination]     = useState(null);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState(null);
  const [page, setPage]                 = useState(1);
  const [limit]                         = useState(15);
  const [filters, setFilters]           = useState(DEFAULT_FILTERS);
  const [showFilters, setShowFilters]   = useState(false);

  // Summary stats derived from current page (replace with dedicated API if needed)
  const totalAmount = transactions.reduce((s, tx) => s + tx.amount, 0);
  const completedCount = transactions.filter((tx) => tx.payment_status === 'SUCCEEDED').length;

  // stringify filters เพื่อให้ useEffect detect การเปลี่ยนแปลงค่าจริง ไม่ใช่ object reference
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

      {/* Header */}
      <header className="border-b border-cb-secondary/60 bg-white/85 backdrop-blur px-4 py-4 sm:px-6 sm:py-5">
        <div className="mx-auto max-w-6xl flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-cb-ink tracking-tight sm:text-2xl">
              จัดการการชำระเงิน
            </h1>
            <p className="mt-0.5 text-sm text-cb-ink-soft">
              ประวัติ Transaction และสถานะการชำระเงินทั้งหมด
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`relative flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors touch-manipulation
              ${showFilters
                ? 'cb-btn cb-btn-primary'
                : 'bg-cb-bg-soft text-cb-ink-soft hover:bg-cb-secondary'}`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
            </svg>
            ตัวกรอง
            {activeFilterCount > 0 && (
              <span className={`absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold
                ${showFilters ? 'bg-white text-cb-primary-deep' : 'cb-btn cb-btn-primary'}`}>
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Filter Panel */}
      {showFilters && (
        <div className="border-b border-cb-secondary/60 bg-white/85 backdrop-blur px-4 py-4 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <FilterPanel filters={filters} onChange={handleFilterChange} onReset={handleFilterReset} />
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl p-4 sm:p-6 space-y-4">

        {/* Summary row */}
        {!loading && !error && pagination && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <SummaryCard
              label="Transaction ทั้งหมด"
              value={pagination.total_items.toLocaleString()}
              sub="ทุกสถานะ"
            />
            <SummaryCard
              label="สำเร็จ (หน้านี้)"
              value={completedCount}
              sub={`จาก ${transactions.length} รายการ`}
              accent="border-emerald-200"
            />
            <SummaryCard
              label="ยอดรวม (หน้านี้)"
              value={formatCurrency(totalAmount)}
              sub="ทุกสถานะ"
            />
            <SummaryCard
              label="หน้า"
              value={`${pagination.current_page} / ${pagination.total_pages}`}
              sub={`${pagination.per_page} รายการ/หน้า`}
            />
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
            {error}
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div className="space-y-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-2xl bg-cb-secondary" />
            ))}
          </div>
        )}

        {/* Table — desktop */}
        {!loading && !error && (
          <>
            <div className="hidden sm:block rounded-2xl border border-cb-secondary/60 bg-white/85 backdrop-blur shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-cb-secondary/40 bg-cb-bg-soft">
                      <th className="px-4 py-3 text-xs font-semibold text-cb-ink-soft uppercase tracking-wide">ID</th>
                      <th className="px-4 py-3 text-xs font-semibold text-cb-ink-soft uppercase tracking-wide">ตู้</th>
                      <th className="px-4 py-3 text-xs font-semibold text-cb-ink-soft uppercase tracking-wide">สินค้า</th>
                      <th className="px-4 py-3 text-xs font-semibold text-cb-ink-soft uppercase tracking-wide">Slot</th>
                      <th className="px-4 py-3 text-xs font-semibold text-cb-ink-soft uppercase tracking-wide">ยอด</th>
                      <th className="px-4 py-3 text-xs font-semibold text-cb-ink-soft uppercase tracking-wide">สถานะ</th>
                      <th className="px-4 py-3 text-xs font-semibold text-cb-ink-soft uppercase tracking-wide">เวลา</th>
                      <th className="px-4 py-3 text-xs font-semibold text-cb-ink-soft uppercase tracking-wide">Stripe Intent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-16 text-center text-sm text-cb-ink-faint">
                          ไม่พบรายการที่ตรงกับเงื่อนไข
                        </td>
                      </tr>
                    ) : (
                      transactions.map((tx) => (
                        <TransactionRow key={tx.transaction_id} tx={tx} />
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Cards — mobile */}
            <div className="sm:hidden space-y-3">
              {transactions.length === 0 ? (
                <p className="py-16 text-center text-sm text-cb-ink-faint">ไม่พบรายการที่ตรงกับเงื่อนไข</p>
              ) : (
                transactions.map((tx) => (
                  <TransactionCard key={tx.transaction_id} tx={tx} />
                ))
              )}
            </div>

            {/* Pagination */}
            {pagination && pagination.total_pages > 1 && (
              <div className="pb-20">
                <Pagination pagination={pagination} onPageChange={setPage} />
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}