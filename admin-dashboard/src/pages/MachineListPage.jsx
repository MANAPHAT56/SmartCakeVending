import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { deleteMachine, fetchMachines, restoreMachine } from '../api/adminApi';
import { useAdminStream } from '../hooks/useAdminStream';
import MachineCard from '../components/machines/MachineCard';
import { sseMachineKey } from '../utils/machineRef';

const DEFAULT_FILTERS = {
  search: '',
  province: '',
  status: '',
  connectionStatus: '',
  sortBy: 'created_at',
  sortOrder: 'desc',
  include_deleted: false,
};

export default function MachineListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(12);
  const [liveStatus, setLiveStatus] = useState({});

  const { data, error, isLoading, isFetching } = useQuery(
    [
      'machines',
      page,
      limit,
      filters.search,
      filters.province,
      filters.status,
      filters.connectionStatus,
      filters.sortBy,
      filters.sortOrder,
      filters.include_deleted,
    ],
    () => fetchMachines({
      page,
      limit,
      search: filters.search,
      province: filters.province,
      status: filters.status,
      connectionStatus: filters.connectionStatus,
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder,
      include_deleted: filters.include_deleted ? 'true' : '',
    }),
    {
      keepPreviousData: true,
      staleTime: 1000 * 60,
      retry: 1,
    },
  );

  const machines = data?.data ?? data?.machines ?? [];
  const pagination = data?.pagination ?? { page, limit, total: 0, totalPages: 1 };

  useAdminStream((event) => {
    const key = sseMachineKey(event);
    if (!key) return;
    if (event.type === 'machine_status' || event.type === 'connection_status') {
      setLiveStatus((prev) => ({
        ...prev,
        [key]: {
          connectionStatus: event.connectionStatus ?? prev[key]?.connectionStatus,
          operationalState: event.operationalState ?? prev[key]?.operationalState,
          lastSeenAt: event.lastSeenAt ?? event.last_seen_at ?? prev[key]?.lastSeenAt,
        },
      }));
    }
  });

  function updateFilter(field, value) {
    setPage(1);
    setFilters((prev) => ({ ...prev, [field]: value }));
  }

  async function handleDelete(machine) {
    if (!confirm(`Delete ${machine.name}?`)) return;
    await deleteMachine(machine.machine_uuid);
    await queryClient.invalidateQueries({ queryKey: ['machines'] });
  }

  async function handleRestore(machine) {
    await restoreMachine(machine.machine_uuid);
    await queryClient.invalidateQueries({ queryKey: ['machines'] });
  }

  return (
    <div className="min-h-screen cb-page-bg">
      <header className="border-b border-cb-secondary/60 bg-white/85 px-4 py-5 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-cb-ink">Machine Management</h1>
            <p className="text-sm text-cb-ink-soft">{pagination.total} machines</p>
          </div>
          <button type="button" onClick={() => navigate('/machines/new')} className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            <Plus size={16} />
            New machine
          </button>
        </div>
      </header>

      <section className="border-b border-cb-secondary/60 bg-white/85 px-4 py-3 sm:px-6">
        <div className="mx-auto grid max-w-7xl gap-3 lg:grid-cols-[1fr_160px_170px_170px_160px_130px]">
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 text-cb-ink-faint" size={16} />
            <input value={filters.search} onChange={(e) => updateFilter('search', e.target.value)} placeholder="Search name, location, province, firmware, carrier" className="w-full rounded-lg border-2 border-cb-secondary py-2 pl-9 pr-3 text-sm" />
          </label>
          <input value={filters.province} onChange={(e) => updateFilter('province', e.target.value)} placeholder="Province" className="rounded-lg border-2 border-cb-secondary px-3 py-2 text-sm" />
          <select value={filters.status} onChange={(e) => updateFilter('status', e.target.value)} className="rounded-lg border-2 border-cb-secondary bg-white px-3 py-2 text-sm">
            <option value="">All service</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
            <option value="MAINTENANCE">MAINTENANCE</option>
          </select>
          <select value={filters.connectionStatus} onChange={(e) => updateFilter('connectionStatus', e.target.value)} className="rounded-lg border-2 border-cb-secondary bg-white px-3 py-2 text-sm">
            <option value="">All connection</option>
            <option value="ONLINE">ONLINE</option>
            <option value="STALE">STALE</option>
            <option value="OFFLINE">OFFLINE</option>
          </select>
          <select value={filters.sortBy} onChange={(e) => updateFilter('sortBy', e.target.value)} className="rounded-lg border-2 border-cb-secondary bg-white px-3 py-2 text-sm">
            <option value="created_at">Created</option>
            <option value="name">Name</option>
            <option value="province">Province</option>
            <option value="connection_status">Connection</option>
            <option value="sales_count">Sales</option>
            <option value="total_revenue">Revenue</option>
            <option value="last_seen_at">Last seen</option>
          </select>
          <select value={filters.sortOrder} onChange={(e) => updateFilter('sortOrder', e.target.value)} className="rounded-lg border-2 border-cb-secondary bg-white px-3 py-2 text-sm">
            <option value="desc">Desc</option>
            <option value="asc">Asc</option>
          </select>
          <label className="flex items-center gap-2 text-sm text-cb-ink lg:col-span-full">
            <input type="checkbox" checked={filters.include_deleted} onChange={(e) => updateFilter('include_deleted', e.target.checked)} />
            Include deleted machines
          </label>
        </div>
      </section>

      <main className="mx-auto max-w-7xl p-4 pb-24 sm:p-6 sm:pb-24">
        {error && <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200">{error}</div>}
        {isFetching && !isLoading && <p className="mb-4 text-xs text-cb-ink-soft">กำลังอัปเดตรายการ...</p>}
        {isLoading && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-64 animate-pulse rounded-lg bg-cb-secondary" />)}</div>}
        {!isLoading && !error && machines.length === 0 && <div className="rounded-lg border border-cb-secondary bg-white p-8 text-center text-cb-ink-soft">No machines found.</div>}
        {!isLoading && !error && machines.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {machines.map((machine) => (
              <MachineCard
                key={machine.machineUuid ?? machine.machine_uuid}
                machine={machine}
                liveStatus={liveStatus[machine.machineUuid ?? machine.machine_uuid]}
                onView={() => navigate(`/machines/${machine.machineUuid ?? machine.machine_uuid}`)}
                onEdit={() => navigate(`/machines/${machine.machineUuid ?? machine.machine_uuid}/edit`)}
                onDelete={() => handleDelete(machine)}
                onRestore={() => handleRestore(machine)}
              />
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <select value={limit} onChange={(e) => { setPage(1); setLimit(Number(e.target.value)); }} className="rounded-lg border-2 border-cb-secondary bg-white px-3 py-2 text-sm">
            {[6, 12, 24, 48].map((value) => <option key={value} value={value}>{value} per page</option>)}
          </select>
          <div className="flex items-center justify-end gap-2">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-cb-secondary bg-white px-3 py-2 text-sm disabled:opacity-50">Prev</button>
            <span className="text-sm text-cb-ink-soft">Page {pagination.page} of {pagination.totalPages || 1}</span>
            <button type="button" disabled={page >= (pagination.totalPages || 1)} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-cb-secondary bg-white px-3 py-2 text-sm disabled:opacity-50">Next</button>
          </div>
        </div>
      </main>
    </div>
  );
}
