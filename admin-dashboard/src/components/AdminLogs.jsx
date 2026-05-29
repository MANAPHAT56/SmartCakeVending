// AdminLogs.jsx
import { useEffect, useState, useCallback, useRef } from 'react';
import { fetchAdminLogs, fetchMachines } from '../api/adminApi';
import Navbar from './Navbar';

// ─── Constants ────────────────────────────────────────────────────────────────

const ACTION_META = {
  OPEN_SLOT: {
    label: 'เปิดช่องจ่าย',
    bg: 'bg-orange-50', text: 'text-orange-700', ring: 'ring-orange-200', dot: 'bg-orange-400',
  },
  UPDATE_SLOT: {
    label: 'แก้ไข Slot',
    bg: 'bg-indigo-50', text: 'text-indigo-700', ring: 'ring-indigo-200', dot: 'bg-indigo-400',
  },
  UPDATE_MACHINE_STATUS: {
    label: 'เปลี่ยนสถานะตู้',
    bg: 'bg-emerald-50', text: 'text-emerald-700', ring: 'ring-emerald-200', dot: 'bg-emerald-400',
  },
};

const DEFAULT_META = {
  label: 'อื่นๆ',
  bg: 'bg-slate-100', text: 'text-slate-600', ring: 'ring-slate-200', dot: 'bg-slate-400',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('th-TH', {
    day: '2-digit', month: 'short', year: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

function hasDetails(details) {
  return details && Object.keys(details).length > 0;
}

// ─── Detail Modal ─────────────────────────────────────────────────────────────

function DetailRow({ label, value, highlight }) {
  if (value === null || value === undefined) return null;
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 border-b border-slate-100 last:border-0">
      <span className="text-xs font-medium text-slate-500 shrink-0 w-28">{label}</span>
      <span className={`text-sm font-mono text-right ${highlight ? 'text-indigo-700 font-semibold' : 'text-slate-700'}`}>
        {value}
      </span>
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
    if (!details) return <p className="text-sm text-slate-400 py-3">ไม่มีข้อมูลเพิ่มเติม</p>;

    switch (action) {
      case 'OPEN_SLOT':
        return <DetailRow label="Slot" value={`#${details.slotNumber}`} highlight />;

      case 'UPDATE_SLOT': {
        const priceChanged =
          details.oldPrice !== undefined &&
          details.oldPrice !== null &&
          details.newPrice !== undefined &&
          Number(details.oldPrice) !== Number(details.newPrice);
        return (
          <>
            <DetailRow label="Slot" value={details.slotNumber !== undefined ? `#${details.slotNumber}` : null} />
            <DetailRow label="สินค้า" value={details.productName ?? null} />
            <DetailRow label="Stock ใหม่" value={details.newStock !== undefined ? `${details.newStock} ชิ้น` : null} highlight />
            <DetailRow
              label="ราคาเดิม"
              value={
                details.oldPrice !== null && details.oldPrice !== undefined
                  ? `฿${Number(details.oldPrice).toLocaleString('th-TH', { minimumFractionDigits: 2 })}`
                  : null
              }
            />
            <DetailRow
              label="ราคาใหม่"
              value={
                details.newPrice !== undefined
                  ? `฿${Number(details.newPrice).toLocaleString('th-TH', { minimumFractionDigits: 2 })}`
                  : null
              }
              highlight={priceChanged}
            />
            
          </>
        );
      }

      case 'UPDATE_MACHINE_STATUS':
        return <DetailRow label="สถานะใหม่" value={details.newStatus} highlight />;

      default:
        return (
          <pre className="text-xs text-slate-600 bg-slate-50 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap break-all my-1">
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
            className="rounded-full p-1.5 text-slate-400 hover:bg-black/5 hover:text-slate-600 transition-colors"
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
        <div className="px-5 py-3 mt-1 bg-slate-50 border-t border-slate-100 space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">ตู้</span>
            <span className="text-slate-700 font-medium">{machine?.name ?? '—'}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">ผู้ดำเนินการ</span>
            <span className="text-slate-700 font-medium">{user?.email ?? `#${user?.id ?? '—'}`}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">เวลา</span>
            <span className="text-slate-500 font-mono">{formatDate(created_at)}</span>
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
    <tr className="border-b border-slate-100">
      {[...Array(5)].map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 animate-pulse rounded bg-slate-100" style={{ width: `${[60, 100, 80, 50, 90][i]}px` }} />
        </td>
      ))}
    </tr>
  );
}

function FilterBar({ filters, setFilters, machines }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
      <select
        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
        value={filters.action}
        onChange={e => setFilters(p => ({ ...p, action: e.target.value, page: 1 }))}
      >
        <option value="">การกระทำ: ทั้งหมด</option>
        {/* deduplicate labels */}
        <option value="OPEN_SLOT">เปิดช่องจ่าย</option>
        <option value="UPDATE_SLOT">แก้ไข Slot</option>
        <option value="UPDATE_MACHINE_STATUS">เปลี่ยนสถานะตู้</option>
      </select>

      <select
        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
        value={filters.machineId}
        onChange={e => setFilters(p => ({ ...p, machineId: e.target.value, page: 1 }))}
      >
        <option value="">ตู้: ทั้งหมด</option>
        {machines.map(m => (
          <option key={m.id} value={m.id}>{m.name}</option>
        ))}
      </select>

      {(filters.action || filters.machineId) && (
        <button
          onClick={() => setFilters(p => ({ ...p, action: '', machineId: '', page: 1 }))}
          className="text-sm font-medium text-indigo-600 hover:text-indigo-500 px-1 transition-colors"
        >
          ล้างตัวกรอง
        </button>
      )}
    </div>
  );
}

function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;

  const pages = [];
  const start = Math.max(1, page - 2);
  const end   = Math.min(totalPages, page + 2);
  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <div className="flex items-center justify-center gap-1 py-4">
      <button disabled={page <= 1} onClick={() => onChange(page - 1)}
        className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600 disabled:opacity-40 hover:bg-slate-50 transition-colors">←</button>
      {start > 1 && (
        <>
          <button onClick={() => onChange(1)} className="rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50">1</button>
          {start > 2 && <span className="px-1 text-slate-400 text-sm">…</span>}
        </>
      )}
      {pages.map(p => (
        <button key={p} onClick={() => onChange(p)}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors
            ${p === page ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50 border border-slate-200'}`}>
          {p}
        </button>
      ))}
      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="px-1 text-slate-400 text-sm">…</span>}
          <button onClick={() => onChange(totalPages)} className="rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50">{totalPages}</button>
        </>
      )}
      <button disabled={page >= totalPages} onClick={() => onChange(page + 1)}
        className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600 disabled:opacity-40 hover:bg-slate-50 transition-colors">→</button>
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
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      {/* Header */}
      <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-6 sm:py-5">
        <div className="mx-auto max-w-5xl flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight sm:text-2xl">ประวัติการจัดการ</h1>
            <p className="mt-0.5 text-sm text-slate-500">บันทึกการกระทำของแอดมินทั้งหมด</p>
          </div>
          {!loading && !error && (
            <p className="text-sm text-slate-500">
              ทั้งหมด <span className="font-semibold text-slate-700">{pagination.total.toLocaleString()}</span> รายการ
            </p>
          )}
        </div>
      </header>

      {/* Filter */}
      <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <FilterBar filters={filters} setFilters={setFilters} machines={machines} />
        </div>
      </div>

      {/* Main */}
      <main className="mx-auto max-w-5xl p-4 sm:p-6">
        {error && (
          <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">{error}</div>
        )}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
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
                        <td colSpan={5} className="py-16 text-center text-sm text-slate-400">ไม่พบรายการประวัติ</td>
                      </tr>
                    )
                    : logs.map(log => (
                      <tr key={log.id}
                        className="border-b border-slate-100 transition-colors hover:bg-slate-50/60 last:border-0">
                        {/* เวลา */}
                        <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-500 font-mono tabular-nums">
                          {formatDate(log.created_at)}
                        </td>

                        {/* action */}
                        <td className="px-4 py-3 whitespace-nowrap">
                          <ActionBadge action={log.action} />
                        </td>

                        {/* ตู้ */}
                        <td className="px-4 py-3 whitespace-nowrap">
                          {log.machine
                            ? <span className="text-slate-700 font-medium">{log.machine.name}</span>
                            : <span className="text-slate-400">—</span>
                          }
                        </td>

                        {/* ผู้ดำเนินการ */}
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="text-slate-600 text-xs">{log.user?.email ?? `#${log.user?.id ?? '—'}`}</span>
                        </td>

                        {/* ปุ่มดูรายละเอียด */}
                        <td className="px-4 py-3 whitespace-nowrap text-right">
                          {hasDetails(log.details) && (
                            <button
                              onClick={() => setSelectedLog(log)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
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
          onChange={p => setFilters(prev => ({ ...prev, page: p }))}
        />
      </main>

      {/* Modal */}
      {selectedLog && (
        <DetailModal log={selectedLog} onClose={() => setSelectedLog(null)} />
      )}
    </div>
  );
}