import { useState } from 'react';
import { Copy, Check, Edit, Eye, RotateCcw, Trash2 } from 'lucide-react';

function formatMoney(value) {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    maximumFractionDigits: 0,
  }).format(Number(value ?? 0));
}

function formatDate(value) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function StatusPill({ value, tone = 'slate' }) {
  const styles = {
    green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    yellow: 'bg-yellow-50 text-yellow-700 ring-yellow-200',
    red: 'bg-red-50 text-red-700 ring-red-200',
    slate: 'bg-slate-50 text-slate-700 ring-slate-200',
  };
  return (
    <span className={`rounded-full px-2 py-1 text-xs font-semibold ring-1 ${styles[tone] ?? styles.slate}`}>
      {value ?? '-'}
    </span>
  );
}

const REG_BADGE = {
  REGISTERED:   { label: 'ลงทะเบียนแล้ว',   cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500' },
  UNREGISTERED: { label: 'ยังไม่ลงทะเบียน', cls: 'bg-zinc-100 text-zinc-500 ring-zinc-200',          dot: 'bg-zinc-400'    },
  PENDING:      { label: 'Pending',       cls: 'bg-amber-50 text-amber-700 ring-amber-200',        dot: 'bg-amber-400'   },
};

export default function MachineCard({ machine, liveStatus, onView, onEdit, onDelete, onRestore }) {
  const [copied, setCopied] = useState(false);

  const telemetry = machine.telemetry ?? {};
  const connectionStatus = liveStatus?.connectionStatus ?? machine.connectionStatus ?? machine.connection_status ?? 'OFFLINE';
  const serviceStatus    = machine.serviceStatus    ?? machine.service_status    ?? 'UNKNOWN';
  const regStatus        = machine.registrationStatus ?? machine.registration_status;
  const reg              = REG_BADGE[regStatus] ?? { label: regStatus ?? 'Unknown', cls: 'bg-zinc-100 text-zinc-400 ring-zinc-200', dot: 'bg-zinc-300' };
  const machineUuid      = machine.machineUuid ?? machine.machine_uuid;

  const connectionTone = connectionStatus === 'ONLINE' ? 'green' : connectionStatus === 'STALE' ? 'yellow' : 'red';
  const serviceTone    = serviceStatus    === 'ACTIVE' ? 'green' : serviceStatus    === 'MAINTENANCE' ? 'yellow' : 'slate';

  const handleCopyUuid = async (e) => {
    e.stopPropagation();
    if (!machineUuid) return;
    try {
      await navigator.clipboard.writeText(machineUuid);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = machineUuid;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (fallbackErr) {
        // ignore silently, button just won't confirm
      }
    }
  };

  return (
    <article className="rounded-lg border border-cb-secondary/70 bg-white p-4 shadow-sm">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold text-cb-ink">{machine.name}</h2>
          <p className="mt-1 text-sm text-cb-ink-soft">{machine.location || '-'}</p>
        </div>

        {/* มุมขวาบน: ปุ่มคัดลอก UUID + DELETED badge (ถ้ามี) */}
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <button
            type="button"
            onClick={handleCopyUuid}
            disabled={!machineUuid}
            title={machineUuid ? `คัดลอก UUID: ${machineUuid}` : 'ไม่มี UUID'}
            className="inline-flex items-center gap-1 rounded-md border border-cb-secondary/70 px-2 py-1 text-xs font-medium text-cb-ink-soft hover:bg-cb-bg-soft transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {copied ? (
              <>
                <Check size={12} />
                <span>คัดลอกแล้ว</span>
              </>
            ) : (
              <>
                <Copy size={12} />
                <span>คัดลอกไอดี</span>
              </>
            )}
          </button>
          {(machine.isDeleted ?? machine.is_deleted) && <StatusPill value="DELETED" tone="red" />}
        </div>
      </div>

      {/* Status pills */}
      <div className="mt-4 flex flex-wrap gap-2">
        <StatusPill value={connectionStatus} tone={connectionTone} />
        <StatusPill value={serviceStatus} tone={serviceTone} />
        {telemetry.firmware_version && <StatusPill value={`FW ${telemetry.firmware_version}`} />}
      </div>

      {/* Stats */}
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs text-cb-ink-faint">Sales</dt>
          <dd className="font-semibold text-cb-ink">{machine.salesCount ?? machine.sales_count ?? 0}</dd>
        </div>
        <div>
          <dt className="text-xs text-cb-ink-faint">Revenue</dt>
          <dd className="font-semibold text-cb-ink">{formatMoney(machine.totalRevenue ?? machine.total_revenue)}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs text-cb-ink-faint">Last seen</dt>
          <dd className="font-medium text-cb-ink">{formatDate(liveStatus?.lastSeenAt ?? machine.lastSeenAt ?? machine.last_seen_at)}</dd>
        </div>
      </dl>

      {/* Action row */}
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-cb-secondary/50 pt-3">

        {/* Registration badge — bottom left */}
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${reg.cls}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${reg.dot}`} />
          {reg.label}
        </span>

        {/* Buttons — bottom right */}
        <div className="flex items-center gap-2">
          <button type="button" onClick={onView} title="View" className="rounded-lg border border-cb-secondary px-3 py-2 text-cb-ink hover:bg-cb-bg-soft">
            <Eye size={16} />
          </button>
          <button type="button" onClick={onEdit} title="Edit" className="rounded-lg border border-cb-secondary px-3 py-2 text-cb-ink hover:bg-cb-bg-soft">
            <Edit size={16} />
          </button>
          {(machine.isDeleted ?? machine.is_deleted) ? (
            <button type="button" onClick={onRestore} title="Restore" className="rounded-lg border border-emerald-200 px-3 py-2 text-emerald-700 hover:bg-emerald-50">
              <RotateCcw size={16} />
            </button>
          ) : (
            <button type="button" onClick={onDelete} title="Delete" className="rounded-lg border border-red-200 px-3 py-2 text-red-700 hover:bg-red-50">
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}