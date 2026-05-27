// AdminDashboard.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchMachines } from '../api/adminApi';
import { useAdminStream } from '../hooks/useAdminStream';

// ---- Sub-components -----------------------------------------------------

function StatusDot({ online }) {
  return (
    <span className="relative flex h-2 w-2 shrink-0">
      {online && (
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
      )}
      <span
        className={`relative inline-flex h-2 w-2 rounded-full ${
          online ? 'bg-emerald-500' : 'bg-red-400'
        }`}
      />
    </span>
  );
}

// MachineCard รับ isOnline จาก parent แทน — ไม่มี stream ของตัวเอง
function MachineCard({ machine, isOnline, lastEvent, onClick }) {
  const isActive = machine.status === 'ACTIVE';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        group relative flex flex-col rounded-2xl border bg-white p-5 text-left w-full
        shadow-sm transition-all duration-150
        active:scale-[0.98] active:shadow-sm
        sm:hover:-translate-y-0.5 sm:hover:shadow-md
        touch-manipulation
        ${isOnline
          ? 'border-slate-200 sm:hover:border-emerald-300'
          : 'border-slate-200 sm:hover:border-red-200'}
      `}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-base font-semibold text-slate-900 leading-snug">
          {machine.name}
        </p>
        <span
          className={`
            inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium
            ${isOnline
              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
              : 'bg-red-50 text-red-600 ring-1 ring-red-200'}
          `}
        >
          <StatusDot online={isOnline} />
          {isOnline ? 'Online' : 'Offline'}
        </span>
      </div>

      <p className="mt-1.5 text-sm text-slate-500 leading-snug">
        {machine.location ?? '—'}
      </p>

      <div className="my-4 border-t border-slate-100" />

      <div className="flex items-center gap-2 flex-wrap">
        <span
          className={`
            rounded-full px-2.5 py-0.5 text-xs font-medium
            ${isActive
              ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
              : 'bg-slate-100 text-slate-500'}
          `}
        >
          {isActive ? 'Active' : 'Inactive'}
        </span>

        {lastEvent && (
          <span className="text-xs text-slate-400 truncate max-w-[120px]">
            {lastEvent}
          </span>
        )}

        <span className="ml-auto text-xs text-indigo-500 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
          ดูรายละเอียด →
        </span>
      </div>
    </button>
  );
}

// ---- Filter Bar ---------------------------------------------------------

const FILTERS = [
  { value: 'ACTIVE',   label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'ALL',      label: 'ทั้งหมด' },
];

function FilterBar({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {FILTERS.map((f) => (
        <button
          key={f.value}
          type="button"
          onClick={() => onChange(f.value)}
          className={`rounded-full px-4 py-1.5 min-h-[36px] text-sm font-medium transition-colors touch-manipulation
            ${value === f.value
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-100 text-slate-500 active:bg-slate-200 sm:hover:bg-slate-200'}`}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}

// ---- Page ---------------------------------------------------------------

export default function AdminDashboard() {
  const [machines, setMachines]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);
  const [filter, setFilter]       = useState('ACTIVE');

  // liveStatus  : { [machineId]: boolean }        — online/offline
  // liveEvents  : { [machineId]: string }         — last event label
  const [liveStatus, setLiveStatus] = useState({});
  const [liveEvents, setLiveEvents] = useState({});

  const navigate = useNavigate();

  // โหลด machine list ครั้งแรก
  useEffect(() => {
    fetchMachines()
      .then(setMachines)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // ✅ 1 stream ต่อ dashboard — ไม่ใช้ useMachineStream ใน card อีกต่อไป
  useAdminStream((data) => {
    switch (data.type) {
      case 'machine_status':
        setLiveStatus((prev) => ({ ...prev, [data.machineId]: data.isOnline }));
        setLiveEvents((prev) => ({
          ...prev,
          [data.machineId]: data.isOnline ? 'online' : 'offline',
        }));
        break;

      case 'stock_update':
        setLiveEvents((prev) => ({
          ...prev,
          [data.machineId]: `stock: slot ${data.slotId} → ${data.stock}`,
        }));
        break;

      case 'temperature':
        setLiveEvents((prev) => ({
          ...prev,
          [data.machineId]: `temp: ${data.value}°C`,
        }));
        break;

      case 'error':
        setLiveEvents((prev) => ({
          ...prev,
          [data.machineId]: `error: ${data.message}`,
        }));
        break;

      default:
        break;
    }
  });

  const onlineCount = machines.filter(
    (m) => liveStatus[m.id] ?? m.is_online,
  ).length;

  const filteredMachines = machines.filter((m) => {
    if (filter === 'ALL') return true;
    return m.status === filter;
  });

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-6 sm:py-5">
        <div className="mx-auto max-w-4xl flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight sm:text-2xl">
              Vending Admin CMS
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">ตู้ทั้งหมดในระบบ</p>
          </div>
          {!loading && !error && (
            <p className="text-sm text-slate-500">
              <span className="font-semibold text-emerald-600">{onlineCount}</span>
              /{machines.length} online
            </p>
          )}
        </div>
      </header>

      {/* Filter bar */}
      <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <FilterBar value={filter} onChange={setFilter} />
        </div>
      </div>

      {/* Main */}
      <main className="mx-auto max-w-4xl p-4 sm:p-6">
        {loading && (
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-40 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
            {error}
          </div>
        )}

        {!loading && !error && filteredMachines.length === 0 && (
          <p className="text-center text-sm text-slate-400 py-16">
            {filter === 'ALL' ? 'ยังไม่มีตู้ในระบบ' : `ไม่มีตู้ที่มีสถานะ ${filter}`}
          </p>
        )}

        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
          {filteredMachines.map((machine) => (
            <MachineCard
              key={machine.id}
              machine={machine}
              isOnline={liveStatus[machine.id] ?? machine.is_online}
              lastEvent={liveEvents[machine.id] ?? null}
              onClick={() => navigate(`/machines/${machine.id}`)}
            />
          ))}
        </div>
      </main>
    </div>
  );
}