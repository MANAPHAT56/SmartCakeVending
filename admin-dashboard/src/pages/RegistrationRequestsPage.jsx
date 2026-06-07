import { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, RefreshCw, X } from 'lucide-react';
import Navbar from '../components/Navbar';
import {
  approveRegistrationRequest,
  fetchRegistrationRequests,
  rejectRegistrationRequest,
} from '../api/adminApi';

const STATUS_LABEL = {
  PENDING: 'รออนุมัติ',
  APPROVED: 'อนุมัติแล้ว',
  REJECTED: 'ปฏิเสธ',
};

const STATUS_TONE = {
  PENDING: 'bg-yellow-50 text-yellow-700 ring-yellow-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  REJECTED: 'bg-red-50 text-red-700 ring-red-200',
};

function formatDate(value) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function StatusBadge({ status }) {
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${STATUS_TONE[status] ?? 'bg-slate-50 text-slate-700 ring-slate-200'}`}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

export default function RegistrationRequestsPage() {
  const [status, setStatus] = useState('PENDING');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      setRequests(await fetchRegistrationRequests(status));
    } catch (err) {
      setError(err.message || 'โหลดคำขอไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  async function review(id, action) {
    try {
      setActionId(id);
      setError('');
      if (action === 'approve') {
        const result = await approveRegistrationRequest(id);
        setMessage(`อนุมัติสำเร็จ · kioskSecret: ${result.kiosk_secret ?? '-'}`);
      } else {
        await rejectRegistrationRequest(id);
        setMessage('ปฏิเสธคำขอสำเร็จ');
      }
      await load();
    } catch (err) {
      setError(err.message || 'ดำเนินการไม่สำเร็จ');
    } finally {
      setActionId(null);
    }
  }

  return (
    <div className="min-h-screen cb-page-bg">
      <Navbar />
      <header className="border-b border-cb-secondary/60 bg-white/85 px-4 py-5 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-cb-ink">คำขอลงทะเบียนตู้</h1>
            <p className="text-sm text-cb-ink-soft">ตรวจสอบและอนุมัติคำขอจากหน้าตู้</p>
          </div>
          <button type="button" onClick={load} className="cb-btn cb-btn-secondary">
            <RefreshCw size={16} /> รีเฟรช
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
        <div className="flex flex-wrap gap-2">
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((value) => (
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

        {message && <div className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700 ring-1 ring-emerald-200">{message}</div>}
        {error && <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700 ring-1 ring-red-200">{error}</div>}

        <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-cb-secondary/70">
          {loading ? (
            <div className="flex items-center justify-center gap-2 p-10 text-cb-ink-soft">
              <Loader2 className="animate-spin" /> กำลังโหลด
            </div>
          ) : requests.length === 0 ? (
            <div className="p-10 text-center text-sm font-semibold text-cb-ink-soft">ไม่มีคำขอในสถานะนี้</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-cb-bg-soft text-left text-xs uppercase tracking-wide text-cb-ink-soft">
                  <tr>
                    <th className="px-4 py-3">Machine</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Requested At</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cb-secondary/50">
                  {requests.map((request) => (
                    <tr key={request.id}>
                      <td className="px-4 py-4">
                        <p className="font-bold text-cb-ink">{request.machine_name}</p>
                        <p className="text-xs text-cb-ink-faint">{request.machine_uuid}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-semibold text-cb-ink">{request.location}</p>
                        <p className="text-xs text-cb-ink-faint">{request.province ?? '-'}</p>
                      </td>
                      <td className="px-4 py-4"><StatusBadge status={request.status} /></td>
                      <td className="px-4 py-4 text-cb-ink-soft">{formatDate(request.created_at)}</td>
                      <td className="px-4 py-4">
                        {request.status === 'PENDING' ? (
                          <div className="flex justify-end gap-2">
                            <button disabled={actionId === request.id} onClick={() => review(request.id, 'approve')} className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
                              <Check size={14} className="inline" /> อนุมัติ
                            </button>
                            <button disabled={actionId === request.id} onClick={() => review(request.id, 'reject')} className="rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
                              <X size={14} className="inline" /> ปฏิเสธ
                            </button>
                          </div>
                        ) : (
                          <span className="block text-right text-xs text-cb-ink-faint">ตรวจแล้ว</span>
                        )}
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
