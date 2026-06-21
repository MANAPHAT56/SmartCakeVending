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

const STATUS_LABEL = {
  ACTIVE: 'ใช้งานได้',
  USED: 'ใช้งานแล้ว',
  EXPIRED: 'หมดอายุ',
};

const STATUS_TONE = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  USED: 'bg-slate-50 text-slate-700 ring-slate-200',
  EXPIRED: 'bg-red-50 text-red-700 ring-red-200',
};

const PAGE_LIMIT = 20;

function formatDate(value) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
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
        {/* Status filter pills */}
        <div className="flex flex-wrap gap-2">
          {['ALL', 'ACTIVE', 'USED', 'EXPIRED'].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setStatus(value)}
              className={`rounded-full px-4 py-2 text-sm font-bold ${
                status === value
                  ? 'bg-cb-primary-deep text-white'
                  : 'bg-white text-cb-ink ring-1 ring-cb-secondary'
              }`}
            >
              {value === 'ALL' ? 'ทั้งหมด' : STATUS_LABEL[value]}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700 ring-1 ring-red-200">
            {error}
          </div>
        )}

        <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-cb-secondary/70">
          {loading ? (
            <div className="flex items-center justify-center gap-2 p-10 text-cb-ink-soft">
              <Loader2 className="animate-spin" /> กำลังโหลด
            </div>
          ) : codes.length === 0 ? (
            <div className="p-10 text-center text-sm font-semibold text-cb-ink-soft">ยังไม่มีโค้ด</div>
          ) : (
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
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${
                            STATUS_TONE[code.status] ?? STATUS_TONE.ACTIVE
                          }`}
                        >
                          {STATUS_LABEL[code.status] ?? code.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-cb-ink-soft">{formatDate(code.expires_at)}</td>
                      <td className="px-4 py-4 text-cb-ink-soft">{formatDate(code.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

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