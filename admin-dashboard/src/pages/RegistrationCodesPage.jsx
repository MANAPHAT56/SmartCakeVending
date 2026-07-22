import { useCallback, useEffect, useState } from 'react';
import { Loader2, Plus, RefreshCw } from 'lucide-react';
import Navbar from '../components/Navbar';
import {
  createRegistrationCode,
  fetchRegistrationCodes,
} from '../api/adminApi';

// ── Pagination — same style as NotificationsPage ──────────────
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
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mt-6">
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
        <button type="button" onClick={() => onChange(1)} disabled={page === 1}
          className="rounded-lg px-2.5 py-1.5 text-sm text-cb-ink-soft hover:bg-cb-bg-soft disabled:opacity-30 disabled:cursor-not-allowed transition-colors">«</button>
        <button type="button" onClick={() => onChange(page - 1)} disabled={page === 1}
          className="rounded-lg px-2.5 py-1.5 text-sm text-cb-ink-soft hover:bg-cb-bg-soft disabled:opacity-30 disabled:cursor-not-allowed transition-colors">‹</button>

        {pages.map((p) => (
          <button key={p} type="button" onClick={() => onChange(p)}
            className={`rounded-lg min-w-[34px] px-2.5 py-1.5 text-sm font-medium transition-colors ${
              p === page ? 'cb-btn cb-btn-primary' : 'text-cb-ink-soft hover:bg-cb-bg-soft'
            }`}>{p}</button>
        ))}

        <button type="button" onClick={() => onChange(page + 1)} disabled={page === totalPages}
          className="rounded-lg px-2.5 py-1.5 text-sm text-cb-ink-soft hover:bg-cb-bg-soft disabled:opacity-30 disabled:cursor-not-allowed transition-colors">›</button>
        <button type="button" onClick={() => onChange(totalPages)} disabled={page === totalPages}
          className="rounded-lg px-2.5 py-1.5 text-sm text-cb-ink-soft hover:bg-cb-bg-soft disabled:opacity-30 disabled:cursor-not-allowed transition-colors">»</button>
      </div>
    </div>
  );
}

// ── Status meta — theme matches AdminLogs ACTION_META (badge + accent + border) ──
const STATUS_META = {
  ACTIVE: {
    label: 'ใช้งานได้',
    badge: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
    dot: 'bg-emerald-500',
    cardBorder: 'border-l-emerald-400',
  },
  USED: {
    label: 'ใช้งานแล้ว',
    badge: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
    dot: 'bg-slate-400',
    cardBorder: 'border-l-slate-300',
  },
  EXPIRED: {
    label: 'หมดอายุ',
    badge: 'bg-red-50 text-red-600 ring-1 ring-red-200',
    dot: 'bg-red-500',
    cardBorder: 'border-l-red-400',
  },
};

const DEFAULT_STATUS_META = {
  label: 'ไม่ทราบสถานะ',
  badge: 'bg-slate-100 text-slate-500 ring-1 ring-slate-200',
  dot: 'bg-slate-400',
  cardBorder: 'border-l-slate-300',
};

const PAGE_LIMIT = 20;

function formatDate(value) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function formatDateShort(value) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('th-TH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
}

// ── Status Badge ───────────────────────────────────────────────
function StatusBadge({ status }) {
  const meta = STATUS_META[status] ?? DEFAULT_STATUS_META;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

// ── Mobile Code Card — same theme as AdminLogs LogCard ────────
function CodeCard({ code }) {
  const meta = STATUS_META[code.status] ?? DEFAULT_STATUS_META;

  return (
    <article
      className={`
        relative rounded-2xl border border-cb-secondary/50 bg-white
        border-l-4 ${meta.cardBorder}
        shadow-[0_1px_4px_rgba(0,0,0,0.06),0_4px_16px_rgba(0,0,0,0.04)]
        active:scale-[0.99] transition-transform duration-100
        overflow-hidden
      `}
      aria-label={`โค้ด ${code.code}`}
    >
      {/* Top: code + badge */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-2">
        <span className="font-mono text-base font-black text-cb-ink truncate">{code.code}</span>
        <StatusBadge status={code.status} />
      </div>

      {/* Divider */}
      <div className="mx-4 border-t border-cb-secondary/30" />

      {/* Bottom: dates */}
      <div className="px-4 py-3 space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-cb-ink-faint">สร้างเมื่อ</span>
          <span className="font-mono text-cb-ink-soft tabular-nums">{formatDateShort(code.created_at)}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-cb-ink-faint">หมดอายุ</span>
          <span className="font-mono text-cb-ink-soft tabular-nums">{formatDateShort(code.expires_at)}</span>
        </div>
      </div>
    </article>
  );
}

// ── Skeletons — same theme as AdminLogs SkeletonCard/SkeletonRow ──
function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-cb-secondary/40 border-l-4 border-l-cb-secondary/30 bg-white overflow-hidden">
      <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-2">
        <div className="h-4 w-28 bg-cb-secondary/50 animate-pulse rounded-lg" />
        <div className="h-5 w-20 bg-cb-secondary/40 animate-pulse rounded-full" />
      </div>
      <div className="mx-4 border-t border-cb-secondary/30" />
      <div className="px-4 py-3 space-y-2">
        <div className="h-3 w-32 bg-cb-secondary/30 animate-pulse rounded" />
        <div className="h-3 w-32 bg-cb-secondary/30 animate-pulse rounded" />
      </div>
    </div>
  );
}

function SkeletonRow() {
  const widths = [110, 90, 100, 100];
  return (
    <tr className="border-b border-cb-secondary/30">
      {widths.map((w, i) => (
        <td key={i} className="px-4 py-4">
          <div className="h-4 animate-pulse rounded-lg bg-cb-secondary/40" style={{ width: w }} />
        </td>
      ))}
    </tr>
  );
}

// ── Empty State ────────────────────────────────────────────────
function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3" role="status">
      <div className="h-16 w-16 rounded-2xl bg-cb-bg-soft flex items-center justify-center">
        <svg className="h-8 w-8 text-cb-ink-faint" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      </div>
      <p className="text-sm font-medium text-cb-ink-soft">ยังไม่มีโค้ด</p>
    </div>
  );
}

export default function RegistrationCodesPage() {
  const [status, setStatus] = useState('ALL');
  const [codes, setCodes] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (targetPage = page) => {
    try {
      setLoading(true);
      setError('');
      const res = await fetchRegistrationCodes({ status, page: targetPage, limit: PAGE_LIMIT });
      setCodes(res.data ?? res);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      setError(err.message || 'โหลดโค้ดไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => {
    setPage(1);
  }, [status]);

  useEffect(() => {
    load(page);
  }, [status, page]); // eslint-disable-line react-hooks/exhaustive-deps

  async function generateCode() {
    try {
      setBusy(true);
      setError('');
      await createRegistrationCode();
      await load(page);
    } catch (err) {
      setError(err.message || 'สร้างโค้ดไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen cb-page-bg">
      <Navbar />
      <header className="border-b border-cb-secondary/60 bg-white/85 px-4 py-5 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-cb-ink">โค้ดลงทะเบียน</h1>
            <p className="text-sm text-cb-ink-soft">สร้างโค้ดสำหรับติดตั้งตู้ใหม่ อายุ 24 ชั่วโมง</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => load(page)} className="cb-btn cb-btn-secondary">
              <RefreshCw size={16} /> รีเฟรช
            </button>
            <button type="button" onClick={generateCode} disabled={busy} className="cb-btn cb-btn-primary">
              <Plus size={16} /> Generate Code
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 p-4 pb-20 sm:p-6 sm:pb-6">
        {/* Status filter pills — scrollable row on mobile, wraps on desktop */}
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-hide sm:mx-0 sm:flex-wrap sm:px-0">
          {['ALL', 'ACTIVE', 'USED', 'EXPIRED'].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setStatus(value)}
              className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold ${
                status === value
                  ? 'bg-cb-primary-deep text-white'
                  : 'bg-white text-cb-ink ring-1 ring-cb-secondary'
              }`}
            >
              {value === 'ALL' ? 'ทั้งหมด' : STATUS_META[value].label}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700 ring-1 ring-red-200">
            {error}
          </div>
        )}

        {/* ── Loading ── */}
        {loading && (
          <>
            {/* Mobile skeleton cards */}
            <div className="space-y-3 sm:hidden" aria-label="กำลังโหลด">
              {[...Array(5)].map((_, i) => <SkeletonCard key={i} />)}
            </div>

            {/* Desktop skeleton table */}
            <div className="hidden overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-cb-secondary/70 sm:block">
              <table className="min-w-full text-sm">
                <thead className="bg-cb-bg-soft text-left text-xs uppercase tracking-wide text-cb-ink-soft">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Expire At</th>
                    <th className="px-4 py-3">Created At</th>
                  </tr>
                </thead>
                <tbody>
                  {[...Array(6)].map((_, i) => <SkeletonRow key={i} />)}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ── Empty ── */}
        {!loading && !error && codes.length === 0 && (
          <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-cb-secondary/70">
            <EmptyState />
          </div>
        )}

        {/* ── Mobile: cards ── */}
        {!loading && !error && codes.length > 0 && (
          <section className="space-y-3 sm:hidden" aria-label="รายการโค้ด">
            {codes.map((code) => (
              <CodeCard key={code.id} code={code} />
            ))}
          </section>
        )}

        {/* ── Desktop: table ── */}
        {!loading && !error && codes.length > 0 && (
          <section className="hidden overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-cb-secondary/70 sm:block">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-cb-bg-soft text-left text-xs uppercase tracking-wide text-cb-ink-soft">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Expire At</th>
                    <th className="px-4 py-3">Created At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cb-secondary/50">
                  {codes.map((code) => (
                    <tr key={code.id}>
                      <td className="px-4 py-4 font-mono text-base font-black text-cb-ink">{code.code}</td>
                      <td className="px-4 py-4">
                        <StatusBadge status={code.status} />
                      </td>
                      <td className="px-4 py-4 text-cb-ink-soft">{formatDate(code.expires_at)}</td>
                      <td className="px-4 py-4 text-cb-ink-soft">{formatDate(code.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <Pagination
          page={page}
          totalPages={meta.totalPages}
          totalItems={meta.total}
          perPage={PAGE_LIMIT}
          onChange={(p) => setPage(p)}
        />
      </main>
    </div>
  );
}