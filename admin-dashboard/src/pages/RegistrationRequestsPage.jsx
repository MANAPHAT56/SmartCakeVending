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
  return new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(value)
  );
}

function StatusBadge({ status }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${
        STATUS_TONE[status] ?? 'bg-slate-50 text-slate-700 ring-slate-200'
      }`}
    >
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

function ApproverCell({ approver, reviewedAt }) {
  if (!approver) {
    return <span className="text-xs text-cb-ink-faint">—</span>;
  }

  const initials = approver.email.slice(0, 2).toUpperCase();

  return (
    <div className="flex items-start gap-2">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700">
        {initials}
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold text-cb-ink">{approver.email}</p>
        {reviewedAt && (
          <p className="mt-0.5 text-[10px] text-cb-ink-faint">{formatDate(reviewedAt)}</p>
        )}
      </div>
    </div>
  );
}

/* ── Mobile card (shown on small screens instead of table rows) ── */
function MobileCard({ request, actionId, onReview }) {
  const isPending = request.status === 'PENDING';

  return (
    <div className="rounded-2xl bg-white ring-1 ring-cb-secondary/70 overflow-hidden">
      {/* Card header */}
      <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-3">
        <div className="min-w-0">
          <p className="font-bold text-cb-ink truncate">{request.machine_name}</p>
          <p className="text-[10px] text-cb-ink-faint font-mono break-all mt-0.5">
            {request.machine_uuid}
          </p>
        </div>
        <StatusBadge status={request.status} />
      </div>

      <div className="border-t border-cb-secondary/50 px-4 py-3 space-y-3">
        {/* Location */}
        <div>
          <p className="text-[10px] uppercase tracking-wide text-cb-ink-faint mb-0.5">สถานที่</p>
          <p className="text-sm font-semibold text-cb-ink">{request.location}</p>
          <p className="text-xs text-cb-ink-faint">{request.province ?? '-'}</p>
        </div>

        <div className="flex items-start justify-between gap-3">
          {/* Approver */}
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-wide text-cb-ink-faint mb-1">
              ผู้ดำเนินการ
            </p>
            <ApproverCell approver={request.approver} reviewedAt={request.reviewed_at} />
          </div>

          {/* Requested at */}
          <div className="text-right shrink-0">
            <p className="text-[10px] uppercase tracking-wide text-cb-ink-faint mb-1">วันที่ขอ</p>
            <p className="text-xs text-cb-ink-soft">{formatDate(request.created_at)}</p>
          </div>
        </div>
      </div>

      {/* Actions */}
      {isPending && (
        <div className="border-t border-cb-secondary/50 px-4 py-3 flex justify-end gap-2">
          <button
            disabled={actionId === request.id}
            onClick={() => onReview(request.id, 'approve')}
            className="flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
          >
            <Check size={13} /> อนุมัติ
          </button>
          <button
            disabled={actionId === request.id}
            onClick={() => onReview(request.id, 'reject')}
            className="flex items-center gap-1 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
          >
            <X size={13} /> ปฏิเสธ
          </button>
        </div>
      )}
    </div>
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

      {/* ── Page header ── */}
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

      <main className="mx-auto max-w-7xl space-y-5 p-4 pb-24 sm:p-6 sm:pb-6 md:pb-6">
        {/* ── Filter tabs ── */}
        <div className="flex flex-wrap gap-2">
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((value) => (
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

        {/* ── Feedback banners ── */}
        {message && (
          <div className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700 ring-1 ring-emerald-200">
            {message}
          </div>
        )}
        {error && (
          <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700 ring-1 ring-red-200">
            {error}
          </div>
        )}

        {/* ── Loading / empty ── */}
        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-3xl bg-white p-10 text-cb-ink-soft shadow-sm ring-1 ring-cb-secondary/70">
            <Loader2 className="animate-spin" /> กำลังโหลด
          </div>
        ) : requests.length === 0 ? (
          <div className="rounded-3xl bg-white p-10 text-center text-sm font-semibold text-cb-ink-soft shadow-sm ring-1 ring-cb-secondary/70">
            ไม่มีคำขอในสถานะนี้
          </div>
        ) : (
          <>
            {/* ── Desktop table (md and up) ── */}
            <section className="hidden md:block overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-cb-secondary/70">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-cb-bg-soft text-left text-xs uppercase tracking-wide text-cb-ink-soft">
                    <tr>
                      <th className="px-4 py-3">Machine</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Requested At</th>
                      <th className="px-4 py-3">ผู้ดำเนินการ</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cb-secondary/50">
                    {requests.map((request) => (
                      <tr key={request.id} className="hover:bg-cb-bg-soft/50 transition-colors">
                        <td className="px-4 py-4">
                          <p className="font-bold text-cb-ink">{request.machine_name}</p>
                          <p className="text-xs text-cb-ink-faint font-mono break-all">
                            {request.machine_uuid}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-semibold text-cb-ink">{request.location}</p>
                          <p className="text-xs text-cb-ink-faint">{request.province ?? '-'}</p>
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={request.status} />
                        </td>
                        <td className="px-4 py-4 text-cb-ink-soft">
                          {formatDate(request.created_at)}
                        </td>
                        <td className="px-4 py-4">
                          <ApproverCell
                            approver={request.approver}
                            reviewedAt={request.reviewed_at}
                          />
                        </td>
                        <td className="px-4 py-4">
                          {request.status === 'PENDING' ? (
                            <div className="flex justify-end gap-2">
                              <button
                                disabled={actionId === request.id}
                                onClick={() => review(request.id, 'approve')}
                                className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                              >
                                <Check size={14} className="inline" /> อนุมัติ
                              </button>
                              <button
                                disabled={actionId === request.id}
                                onClick={() => review(request.id, 'reject')}
                                className="rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                              >
                                <X size={14} className="inline" /> ปฏิเสธ
                              </button>
                            </div>
                          ) : (
                            <span className="block text-right text-xs text-cb-ink-faint">
                              ตรวจแล้ว
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* ── Mobile cards (below md) ── */}
            <section className="md:hidden space-y-3">
              {requests.map((request) => (
                <MobileCard
                  key={request.id}
                  request={request}
                  actionId={actionId}
                  onReview={review}
                />
              ))}
            </section>
          </>
        )}
      </main>
    </div>
  );
}