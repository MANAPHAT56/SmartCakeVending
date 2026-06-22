import { useCallback, useEffect, useMemo, useState } from 'react';
import { Edit, PackageCheck } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchAdminLogs, fetchMachine } from '../api/adminApi';
import { useMachineStream } from '../hooks/useMachineStream';
import Navbar from '../components/Navbar';
import MachineDashboard from '../components/MachineDashBoard';
import FillModePanel from '../components/FillModePanel';

const TABS = ['Overview', 'Slots', 'เติมของ', 'Telemetry', 'Sales', 'Logs'];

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

function FieldGrid({ items }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-lg border border-cb-secondary/70 bg-white p-4">
          <dt className="text-xs font-medium uppercase text-cb-ink-faint">{label}</dt>
          <dd className="mt-1 break-words text-sm font-semibold text-cb-ink">{value ?? '-'}</dd>
        </div>
      ))}
    </dl>
  );
}

// Badge สำหรับสถานะการลงทะเบียน
const REG_BADGE = {
  REGISTERED:   { label: 'ลงทะเบียนแล้ว',   cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500' },
  UNREGISTERED: { label: 'ยังไม่ลงทะเบียน', cls: 'bg-zinc-100 text-zinc-500 ring-zinc-200',          dot: 'bg-zinc-400'    },
  PENDING:      { label: 'Pending',       cls: 'bg-amber-50 text-amber-700 ring-amber-200',        dot: 'bg-amber-400'   },
};

function RegistrationBadge({ status }) {
  const reg = REG_BADGE[status] ?? { label: status ?? 'Unknown', cls: 'bg-zinc-100 text-zinc-400 ring-zinc-200', dot: 'bg-zinc-300' };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${reg.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${reg.dot}`} />
      {reg.label}
    </span>
  );
}

export default function MachineDetailPage() {
  const { machineUuid } = useParams();
  const navigate = useNavigate();
  const [machine, setMachine] = useState(null);
  const [activeTab, setActiveTab] = useState('Overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [logs, setLogs] = useState([]);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setMachine(await fetchMachine(machineUuid, { includeDeleted: true }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [machineUuid]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (activeTab !== 'Logs') return;
    fetchAdminLogs({ machineUuid, limit: 20 })
      .then((result) => setLogs(result.logs ?? []))
      .catch(() => setLogs([]));
  }, [activeTab, machineUuid]);

  useMachineStream(machineUuid, (event) => {
    if (event.type !== 'machine_status' && event.type !== 'connection_status' && event.type !== 'telemetry_update') return;
    setMachine((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        connection_status: event.connectionStatus ?? prev.connection_status,
        connectionStatus: event.connectionStatus ?? prev.connectionStatus,
        operational_state: (event.type === 'machine_status' || event.type === 'telemetry_update') && event.operationalState
          ? event.operationalState
          : prev.operational_state,
        operationalState: (event.type === 'machine_status' || event.type === 'telemetry_update') && event.operationalState
          ? event.operationalState
          : prev.operationalState,
        last_seen_at: event.lastSeenAt ?? event.last_seen_at ?? prev.last_seen_at,
        lastSeenAt: event.lastSeenAt ?? event.last_seen_at ?? prev.lastSeenAt,
      };

      if (event.telemetry) {
        updated.telemetry = {
          ...(prev.telemetry || {}),
          ...event.telemetry,
          firmware_version: event.telemetry.firmwareVersion ?? event.telemetry.firmware_version ?? prev.telemetry?.firmware_version,
          restart_count: event.telemetry.restartCount ?? event.telemetry.restart_count ?? prev.telemetry?.restart_count,
          free_heap: event.telemetry.freeHeap ?? event.telemetry.free_heap ?? prev.telemetry?.free_heap,
          uptime_seconds: event.telemetry.uptimeSeconds ?? event.telemetry.uptime_seconds ?? prev.telemetry?.uptime_seconds,
          rssi: event.telemetry.rssi ?? prev.telemetry?.rssi,
          carrier: event.telemetry.carrier ?? prev.telemetry?.carrier,
          signal_type: event.telemetry.signalType ?? event.telemetry.signal_type ?? prev.telemetry?.signal_type,
        };
      }

      return updated;
    });
  });

  const telemetry = machine?.telemetry ?? {};
  const regStatus = machine?.registrationStatus ?? machine?.registration_status;

  const overviewItems = useMemo(() => [
    ['Machine name',        machine?.name],
    ['Location',            machine?.location],
    ['Service status',      machine?.serviceStatus ?? machine?.service_status],
    ['Connection status',   machine?.connectionStatus ?? machine?.connection_status],
    ['Operational state',   machine?.operationalState ?? machine?.operational_state],
    ['Registration status', machine?.registrationStatus ?? machine?.registration_status],  // ← เพิ่ม
    ['Firmware',            telemetry.firmware_version],
    ['Last seen',           formatDate(machine?.lastSeenAt ?? machine?.last_seen_at)],
  ], [machine, telemetry]);

  const telemetryItems = [
    ['firmwareVersion', telemetry.firmware_version],
    ['restartCount', telemetry.restart_count],
    ['freeHeap', telemetry.free_heap],
    ['uptimeSeconds', telemetry.uptime_seconds],
    ['rssi', telemetry.rssi],
    ['carrier', telemetry.carrier],
    ['signalType', telemetry.signal_type],
  ];

  const salesItems = [
    ['salesCount', machine?.salesCount ?? machine?.sales_count ?? 0],
    ['totalRevenue', formatMoney(machine?.totalRevenue ?? machine?.total_revenue)],
    ['lastTransactionAt', formatDate(machine?.lastTransactionAt ?? machine?.last_transaction_at)],
  ];

  return (
    <div className="min-h-screen cb-page-bg">
      <Navbar />

      <header className="border-b border-cb-secondary/60 bg-white/85 px-4 py-5 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <button
              type="button"
              onClick={() => navigate('/machines')}
              className="mb-2 text-sm font-medium text-cb-primary-deep hover:underline"
            >
              Back to machines
            </button>
            <h1 className="text-2xl font-bold text-cb-ink">{machine?.name ?? 'Machine detail'}</h1>
            {/* location + registration badge ในบรรทัดเดียวกัน */}
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <p className="text-sm text-cb-ink-soft">{machine?.location ?? machineUuid}</p>
              {regStatus && <RegistrationBadge status={regStatus} />}
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/machines/${machineUuid}/edit`)}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-cb-secondary bg-white px-4 py-2 text-sm font-semibold text-cb-ink hover:bg-cb-bg-soft"
          >
            <Edit size={16} />
            Edit
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-4 pb-24 sm:p-6 sm:pb-24">
        {error && <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200">{error}</div>}
        {loading && <div className="h-72 animate-pulse rounded-lg bg-cb-secondary" />}
        {!loading && machine && (
          <>
            <div className="mb-5 flex gap-2 overflow-x-auto border-b border-cb-secondary">
              {TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold ${activeTab === tab ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-cb-ink-soft hover:text-cb-ink'}`}
                >
                  {tab === 'เติมของ' && <PackageCheck size={16} />}
                  {tab}
                </button>
              ))}
            </div>

            {activeTab === 'Overview'  && <FieldGrid items={overviewItems} />}
            {activeTab === 'Slots'     && <MachineDashboard embedded />}
            {activeTab === 'เติมของ'  && <FillModePanel machineUuid={machineUuid} />}
            {activeTab === 'Telemetry' && <FieldGrid items={telemetryItems} />}
            {activeTab === 'Sales'     && <FieldGrid items={salesItems} />}
            {activeTab === 'Logs'      && (
              <div className="rounded-lg border border-cb-secondary/70 bg-white">
                {logs.length === 0 ? (
                  <p className="p-4 text-sm text-cb-ink-soft">No logs found.</p>
                ) : (
                  <div className="divide-y divide-cb-secondary/60">
                    {logs.map((log) => (
                      <div key={log.id} className="p-4">
                        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                          <p className="font-semibold text-cb-ink">{log.action}</p>
                          <p className="text-xs text-cb-ink-faint">{formatDate(log.created_at)}</p>
                        </div>
                        {log.user?.email && <p className="mt-1 text-sm text-cb-ink-soft">{log.user.email}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
