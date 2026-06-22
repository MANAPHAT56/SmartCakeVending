// AdminDashboard.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchMachines } from '../api/adminApi';
import { useAdminStream } from '../hooks/useAdminStream';
import Navbar from './Navbar';
import { machinePath, sseMachineKey } from '../utils/machineRef';

// ---- Helpers ------------------------------------------------------------

function getConnectionStatus(machine, liveStatus) {
  return liveStatus[machine.machine_uuid]?.connectionStatus ?? machine.connection_status;
}

function getOperationalState(machine, liveStatus) {
  return liveStatus[machine.machine_uuid]?.operationalState ?? machine.operational_state;
}

// ---- Sub-components -----------------------------------------------------

function StatusDot({ connectionStatus }) {
  const color = {
    ONLINE:  'bg-emerald-500',
    STALE:   'bg-yellow-400',
    OFFLINE: 'bg-red-400',
  }[connectionStatus] ?? 'bg-slate-300';

  const ping = connectionStatus === 'ONLINE';

  return (
    <span className="relative flex h-2 w-2 shrink-0">
      {ping && (
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
      )}
      <span className={`relative inline-flex h-2 w-2 rounded-full ${color}`} />
    </span>
  );
}

function MachineCard({ machine, connectionStatus, operationalState, lastEvent, onClick }) {
  const isActive = machine.service_status === 'ACTIVE';

  const statusLabel = {
    ONLINE:  'Online',
    STALE:   'Stale',
    OFFLINE: 'Offline',
  }[connectionStatus] ?? 'Offline';

  const statusStyle = {
    ONLINE:  'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
    STALE:   'bg-yellow-50 text-yellow-700 ring-1 ring-yellow-200',
    OFFLINE: 'bg-red-50 text-red-600 ring-1 ring-red-200',
  }[connectionStatus] ?? 'bg-cb-bg-soft text-cb-ink-soft';

  const borderHover = {
    ONLINE:  'sm:hover:border-emerald-300',
    STALE:   'sm:hover:border-yellow-300',
    OFFLINE: 'sm:hover:border-red-200',
  }[connectionStatus] ?? '';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        group relative flex flex-col rounded-3xl border border-cb-secondary/60 bg-white shadow-[var(--shadow-cb-sm)] p-5 text-left w-full
        shadow-sm transition-all duration-150
        active:scale-[0.98] active:shadow-sm
        sm:hover:-translate-y-0.5 sm:hover:shadow-md
        touch-manipulation border-slate-200 ${borderHover}
      `}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-base font-semibold text-cb-ink leading-snug">
          {machine.name}
        </p>
        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${statusStyle}`}>
          <StatusDot connectionStatus={connectionStatus} />
          {statusLabel}
        </span>
      </div>

      <p className="mt-1.5 text-sm text-cb-ink-soft leading-snug">
        {machine.location ?? '—'}
      </p>

      <div className="my-4 border-t border-cb-secondary/40" />

      <div className="flex items-center gap-2 flex-wrap">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium
          ${isActive
            ? 'bg-cb-secondary text-cb-primary-deep ring-1 ring-cb-primary-soft'
            : 'bg-cb-bg-soft text-cb-ink-soft'}`}
        >
          {machine.service_status ?? 'UNKNOWN'}
        </span>

        {operationalState && operationalState !== 'IDLE' && (
          <span className="rounded-full px-2.5 py-0.5 text-xs font-medium bg-orange-50 text-orange-700 ring-1 ring-orange-200">
            {operationalState.replace(/_/g, ' ')}
          </span>
        )}

        {lastEvent && (
          <span className="text-xs text-cb-ink-faint truncate max-w-[120px]">
            {lastEvent}
          </span>
        )}

        <span className="ml-auto text-xs text-cb-primary-deep sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
          ดูรายละเอียด →
        </span>
      </div>
    </button>
  );
}

// ---- Multi Filter Bar ---------------------------------------------------

function MultiFilterBar({ filters, setFilters }) {
  return (
    <div className="flex flex-col sm:flex-row gap-3">
      {/* 1. ค้นหาด้วยชื่อ หรือ สถานที่ */}
      <input
        type="text"
        placeholder="ค้นหาชื่อตู้ หรือ สถานที่..."
        className="flex-1 rounded-lg border-2 border-cb-secondary px-3 py-2 text-sm focus:border-cb-primary focus:outline-none focus:ring-1 focus:ring-cb-primary"
        value={filters.searchQuery}
        onChange={(e) => setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))}
      />

      {/* 2. Filter สถานะของตู้ (Service Status) */}
      <select
        className="rounded-lg border-2 border-cb-secondary bg-white px-3 py-2 text-sm text-cb-ink focus:border-cb-primary focus:outline-none focus:ring-1 focus:ring-cb-primary"
        value={filters.serviceStatus}
        onChange={(e) => setFilters((prev) => ({ ...prev, serviceStatus: e.target.value }))}
      >
        <option value="ALL">สถานะตู้: ทั้งหมด</option>
        <option value="ACTIVE">Active (ใช้งานอยู่)</option>
        <option value="INACTIVE">Inactive (ปิดใช้งาน)</option>
        <option value="MAINTENANCE">Maintenance (ซ่อมบำรุง)</option>
      </select>

      {/* 3. Filter สถานะการเชื่อมต่อ (Connection Status) */}
      <select
        className="rounded-lg border-2 border-cb-secondary bg-white px-3 py-2 text-sm text-cb-ink focus:border-cb-primary focus:outline-none focus:ring-1 focus:ring-cb-primary"
        value={filters.connectionStatus}
        onChange={(e) => setFilters((prev) => ({ ...prev, connectionStatus: e.target.value }))}
      >
        <option value="ALL">การเชื่อมต่อ: ทั้งหมด</option>
        <option value="ONLINE">Online</option>
        <option value="STALE">Stale</option>
        <option value="OFFLINE">Offline</option>
      </select>
    </div>
  );
}

// ---- Page ---------------------------------------------------------------

export default function AdminDashboard() {
  const [machines, setMachines] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  
  // State สำหรับ Filters แบบหลายเงื่อนไข
  const [filters, setFilters] = useState({
    searchQuery: '',
    serviceStatus: 'ALL',
    connectionStatus: 'ALL'
  });

  const [liveStatus, setLiveStatus] = useState({});
  const [liveEvents, setLiveEvents] = useState({});

  const navigate = useNavigate();

  useEffect(() => {
    fetchMachines()
      .then(setMachines)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useAdminStream((data) => {
    switch (data.type) {
      case 'machine_status': {
        const key = sseMachineKey(data);
        if (!key) break;
        setLiveStatus((prev) => ({
          ...prev,
          [key]: {
            connectionStatus: data.connectionStatus,
            operationalState: data.operationalState ?? prev[key]?.operationalState ?? 'IDLE',
          },
        }));
        setLiveEvents((prev) => ({
          ...prev,
          [key]: data.operationalState !== 'IDLE'
            ? data.operationalState?.replace(/_/g, ' ').toLowerCase()
            : '',
        }));
        break;
      }

      case 'connection_status': {
        const key = sseMachineKey(data);
        if (!key) break;
        setLiveStatus((prev) => ({
          ...prev,
          [key]: {
            connectionStatus: data.connectionStatus,
            operationalState: prev[key]?.operationalState ?? 'IDLE',
          },
        }));
        break;
      }

      case 'telemetry_update': {
        const key = sseMachineKey(data);
        if (!key) break;
        setLiveStatus((prev) => ({
          ...prev,
          [key]: {
            connectionStatus: data.connectionStatus ?? prev[key]?.connectionStatus,
            operationalState: data.operationalState ?? prev[key]?.operationalState ?? 'IDLE',
          },
        }));
        setLiveEvents((prev) => ({
          ...prev,
          [key]: data.operationalState && data.operationalState !== 'IDLE'
            ? data.operationalState.replace(/_/g, ' ').toLowerCase()
            : prev[key] ?? '',
        }));
        break;
      }

      case 'stock_update': {
        const key = sseMachineKey(data);
        if (!key) break;
        setLiveEvents((prev) => ({
          ...prev,
          [key]: `stock: slot ${data.slotId} → ${data.stock}`,
        }));
        break;
      }

      case 'temperature': {
        const key = sseMachineKey(data);
        if (!key) break;
        setLiveEvents((prev) => ({
          ...prev,
          [key]: `temp: ${data.value}°C`,
        }));
        break;
      }

      case 'error': {
        const key = sseMachineKey(data);
        if (!key) break;
        setLiveEvents((prev) => ({
          ...prev,
          [key]: `error: ${data.message}`,
        }));
        break;
      }

      default:
        break;
    }
  });

  const onlineCount = machines.filter(
    (m) => getConnectionStatus(m, liveStatus) === 'ONLINE',
  ).length;

  // กรองข้อมูลตามเงื่อนไขที่เลือกไว้ใน Filters
  const filteredMachines = machines.filter((m) => {
    // 1. กรองตาม Service Status
    if (filters.serviceStatus !== 'ALL' && m.service_status !== filters.serviceStatus) {
      return false;
    }

    // 2. กรองตาม Connection Status (ใช้ข้อมูลจาก Live Status ด้วย)
    const currentConnStatus = getConnectionStatus(m, liveStatus);
    if (filters.connectionStatus !== 'ALL' && currentConnStatus !== filters.connectionStatus) {
      return false;
    }

    // 3. กรองตามการค้นหา (พิมพ์ชื่อ หรือ สถานที่)
    if (filters.searchQuery.trim() !== '') {
      const query = filters.searchQuery.toLowerCase();
      const matchName = m.name?.toLowerCase().includes(query);
      const matchLocation = m.location?.toLowerCase().includes(query);
      if (!matchName && !matchLocation) return false;
    }

    return true;
  });

  return (
    <div className="min-h-screen cb-page-bg">
      <Navbar />

      {/* Header */}
      <header className="border-b border-cb-secondary/60 bg-white/85 backdrop-blur px-4 py-4 sm:px-6 sm:py-5">
        <div className="mx-auto max-w-4xl flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-cb-ink tracking-tight sm:text-2xl">
              จัดการตู้
            </h1>
            <p className="mt-0.5 text-sm text-cb-ink-soft">ตู้ทั้งหมดในระบบ</p>
          </div>
          {!loading && !error && (
            <p className="text-sm text-cb-ink-soft">
              <span className="font-semibold text-emerald-600">{onlineCount}</span>
              /{machines.length} online
            </p>
          )}
        </div>
      </header>

      {/* Filter bar */}
      <div className="border-b border-cb-secondary/60 bg-white/85 backdrop-blur px-4 py-3 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <MultiFilterBar filters={filters} setFilters={setFilters} />
        </div>
      </div>

      {/* Main */}
      <main className="mx-auto max-w-4xl p-4 sm:p-6">
        {loading && (
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-40 animate-pulse rounded-2xl bg-cb-secondary" />
            ))}
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
            {error}
          </div>
        )}

        {/* แสดงข้อความเมื่อไม่พบตู้ที่ตรงตามเงื่อนไข (พร้อมปุ่มล้างตัวกรอง) */}
        {!loading && !error && filteredMachines.length === 0 && (
          <div className="text-center py-16">
            <p className="text-sm text-cb-ink-soft">ไม่พบตู้ที่ตรงกับเงื่อนไขที่เลือก</p>
            <button
              onClick={() => setFilters({ searchQuery: '', serviceStatus: 'ALL', connectionStatus: 'ALL' })}
              className="mt-2 text-sm font-medium text-cb-primary-deep hover:text-cb-primary-deep transition-colors"
            >
              ล้างตัวกรองทั้งหมด
            </button>
          </div>
        )}

        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
          {filteredMachines.map((machine) => (
            <MachineCard
              key={machine.machine_uuid}
              machine={machine}
              connectionStatus={getConnectionStatus(machine, liveStatus)}
              operationalState={getOperationalState(machine, liveStatus)}
              lastEvent={liveEvents[machine.machine_uuid] ?? null}
              onClick={() => navigate(`/machines/${machinePath(machine)}`)}
            />
          ))}
        </div>
      </main>
    </div>
  );
}
