import { useCallback, useEffect, useState } from 'react';
import { Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import {
  createRegistrationCode,
  deleteRegistrationCode,
  fetchRegistrationCodes,
} from '../api/adminApi';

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

function formatDate(value) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export default function RegistrationCodesPage() {
  const [status, setStatus] = useState('ALL');
  const [codes, setCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      setCodes(await fetchRegistrationCodes(status));
    } catch (err) {
      setError(err.message || 'โหลดโค้ดไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  async function generateCode() {
    try {
      setBusy(true);
      setError('');
      await createRegistrationCode();
      await load();
    } catch (err) {
      setError(err.message || 'สร้างโค้ดไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  }

  async function removeCode(id) {
    try {
      setBusy(true);
      setError('');
      await deleteRegistrationCode(id);
      await load();
    } catch (err) {
      setError(err.message || 'ลบโค้ดไม่สำเร็จ');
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
            <button type="button" onClick={load} className="cb-btn cb-btn-secondary">
              <RefreshCw size={16} /> รีเฟรช
            </button>
            <button type="button" onClick={generateCode} disabled={busy} className="cb-btn cb-btn-primary">
              <Plus size={16} /> Generate Code
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
        <div className="flex flex-wrap gap-2">
          {['ALL', 'ACTIVE', 'USED', 'EXPIRED'].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setStatus(value)}
              className={`rounded-full px-4 py-2 text-sm font-bold ${status === value ? 'bg-cb-primary-deep text-white' : 'bg-white text-cb-ink ring-1 ring-cb-secondary'}`}
            >
              {value === 'ALL' ? 'ทั้งหมด' : STATUS_LABEL[value]}
            </button>
          ))}
        </div>

        {error && <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700 ring-1 ring-red-200">{error}</div>}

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
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cb-secondary/50">
                  {codes.map((code) => (
                    <tr key={code.id}>
                      <td className="px-4 py-4 font-mono text-base font-black text-cb-ink">{code.code}</td>
                      <td className="px-4 py-4">
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${STATUS_TONE[code.status] ?? STATUS_TONE.ACTIVE}`}>
                          {STATUS_LABEL[code.status] ?? code.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-cb-ink-soft">{formatDate(code.expires_at)}</td>
                      <td className="px-4 py-4 text-cb-ink-soft">{formatDate(code.created_at)}</td>
                      <td className="px-4 py-4 text-right">
                        <button type="button" onClick={() => removeCode(code.id)} disabled={busy || code.status === 'USED'} className="rounded-xl border border-red-200 px-3 py-2 text-red-700 hover:bg-red-50 disabled:opacity-40">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
