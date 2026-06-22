import { useCallback, useEffect, useState, useRef } from 'react';
import { Plus, Search, Loader2, SlidersHorizontal } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { deleteMachine, fetchMachines, restoreMachine } from '../api/adminApi';
import { useAdminStream } from '../hooks/useAdminStream';
import Navbar from '../components/Navbar';
import MachineCard from '../components/machines/MachineCard';
import { sseMachineKey } from '../utils/machineRef';

const THAI_PROVINCES = [
  'กรุงเทพมหานคร','กระบี่','กาญจนบุรี','กาฬสินธุ์','กำแพงเพชร','ขอนแก่น',
  'จันทบุรี','ฉะเชิงเทรา','ชลบุรี','ชัยนาท','ชัยภูมิ','ชุมพร','เชียงราย',
  'เชียงใหม่','ตรัง','ตราด','ตาก','นครนายก','นครปฐม','นครพนม','นครราชสีมา',
  'นครศรีธรรมราช','นครสวรรค์','นนทบุรี','นราธิวาส','น่าน','บึงกาฬ','บุรีรัมย์',
  'ปทุมธานี','ประจวบคีรีขันธ์','ปราจีนบุรี','ปัตตานี','พระนครศรีอยุธยา','พังงา',
  'พัทลุง','พิจิตร','พิษณุโลก','เพชรบุรี','เพชรบูรณ์','แพร่','พะเยา','ภูเก็ต',
  'มหาสารคาม','มุกดาหาร','แม่ฮ่องสอน','ยะลา','ยโสธร','ร้อยเอ็ด','ระนอง',
  'ระยอง','ราชบุรี','ลพบุรี','ลำปาง','ลำพูน','เลย','ศรีสะเกษ','สกลนคร',
  'สงขลา','สตูล','สมุทรปราการ','สมุทรสงคราม','สมุทรสาคร','สระแก้ว','สระบุรี',
  'สิงห์บุรี','สุโขทัย','สุพรรณบุรี','สุราษฎร์ธานี','สุรินทร์','หนองคาย',
  'หนองบัวลำภู','อ่างทอง','อำนาจเจริญ','อุดรธานี','อุตรดิตถ์','อุทัยธานี','อุบลราชธานี',
];

const DEFAULT_FILTERS = {
  search: '',
  province: '',
  status: '',
  connectionStatus: '',
  registrationStatus: '',
  sortBy: 'created_at',
  sortOrder: 'desc',
  include_deleted: false,
};

// ── Shared select style ───────────────────────────────────────────────────────
const SELECT_CLS =
  'rounded-xl border-2 border-cb-secondary bg-white px-3 py-2.5 text-sm text-cb-ink focus:border-cb-primary-deep focus:outline-none transition-colors';

// ── Pagination ────────────────────────────────────────────────────────────────

function PaginationBtn({ onClick, disabled, label, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="rounded-xl w-9 h-9 flex items-center justify-center text-sm text-cb-ink-soft hover:bg-cb-bg-soft disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-100"
    >
      {children}
    </button>
  );
}

function Pagination({ page, totalPages, total, limit, onPageChange }) {
  if (totalPages <= 1) return null;

  const from  = (page - 1) * limit + 1;
  const to    = Math.min(page * limit, total);

  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
    if (totalPages <= 5) return i + 1;
    if (page <= 3) return i + 1;
    if (page >= totalPages - 2) return totalPages - 4 + i;
    return page - 2 + i;
  });

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-cb-ink-soft order-2 sm:order-1">
        แสดง <span className="font-semibold text-cb-ink">{from}–{to}</span> จาก{' '}
        <span className="font-semibold text-cb-ink">{total.toLocaleString()}</span> รายการ
      </p>
      <div className="flex items-center gap-1 order-1 sm:order-2">
        <PaginationBtn onClick={() => onPageChange(1)} disabled={page === 1} label="หน้าแรก">«</PaginationBtn>
        <PaginationBtn onClick={() => onPageChange(page - 1)} disabled={page === 1} label="ก่อนหน้า">‹</PaginationBtn>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={`rounded-xl min-w-[36px] h-9 px-2.5 text-sm font-semibold transition-all duration-100
              ${p === page
                ? 'cb-btn cb-btn-primary shadow-sm'
                : 'text-cb-ink-soft hover:bg-cb-bg-soft hover:text-cb-ink'}`}
          >
            {p}
          </button>
        ))}
        <PaginationBtn onClick={() => onPageChange(page + 1)} disabled={page === totalPages} label="ถัดไป">›</PaginationBtn>
        <PaginationBtn onClick={() => onPageChange(totalPages)} disabled={page === totalPages} label="หน้าสุดท้าย">»</PaginationBtn>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function MachineListPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(12);
  const [machines, setMachines] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notification, setNotification] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState({});
  const [refreshing, setRefreshing] = useState(false);
  const initialLoadDone = useRef(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page]);

  const load = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      const result = await fetchMachines({
        page, limit,
        search: filters.search,
        province: filters.province,
        status: filters.status,
        connectionStatus: filters.connectionStatus,
        registration_status: filters.registrationStatus,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
        include_deleted: filters.include_deleted ? 'true' : '',
      });
      setMachines(result.data ?? result.machines ?? []);
      setPagination(result.pagination ?? { page, limit, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters, page, limit]);

  useEffect(() => {
    const isRefresh = initialLoadDone.current;
    load(isRefresh);
    initialLoadDone.current = true;
  }, [load]);

  useEffect(() => {
    if (!notification) return undefined;
    const timer = setTimeout(() => setNotification(null), 4000);
    return () => clearTimeout(timer);
  }, [notification]);

  useAdminStream((event) => {
    const key = sseMachineKey(event);
    if (!key) return;
    if (event.type === 'machine_status' || event.type === 'connection_status' || event.type === 'telemetry_update') {
      setLiveStatus((prev) => ({
        ...prev,
        [key]: {
          connectionStatus: event.connectionStatus ?? prev[key]?.connectionStatus,
          operationalState: event.type === 'machine_status' || event.type === 'telemetry_update'
            ? event.operationalState ?? prev[key]?.operationalState
            : prev[key]?.operationalState,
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
    setConfirmAction({
      title: 'ลบเครื่อง',
      description: `ต้องการลบ ${machine.name} ใช่หรือไม่?\n(ข้อมูลย้อนหลังจะยังคงอยู่)`,
      actionLabel: 'ลบเครื่อง',
      actionType: 'delete',
      execute: async () => {
        setConfirmLoading(true);
        try {
          await deleteMachine(machine.machine_uuid);
          setNotification('ลบเครื่องสำเร็จ');
          await load(true);
        } catch (err) {
          setError(err.message || 'ไม่สามารถลบเครื่องได้');
        } finally {
          setConfirmLoading(false);
          setConfirmAction(null);
        }
      },
    });
  }

  async function handleRestore(machine) {
    setConfirmAction({
      title: 'กู้คืนเครื่อง',
      description: `ต้องการกู้คืน ${machine.name} ใช่หรือไม่?`,
      actionLabel: 'กู้คืนเครื่อง',
      actionType: 'restore',
      execute: async () => {
        setConfirmLoading(true);
        try {
          await restoreMachine(machine.machine_uuid);
          setNotification('กู้คืนเครื่องสำเร็จ');
          await load(true);
        } catch (err) {
          setError(err.message || 'ไม่สามารถกู้คืนเครื่องได้');
        } finally {
          setConfirmLoading(false);
          setConfirmAction(null);
        }
      },
    });
  }

  return (
    <div className="min-h-screen cb-page-bg">
      <Navbar />

      {/* ── Confirm Dialog ── */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="p-6">
              <h2 className="text-xl font-bold text-cb-ink">{confirmAction.title}</h2>
              <p className="mt-3 whitespace-pre-line text-sm text-cb-ink-soft">{confirmAction.description}</p>
            </div>
            <div className="flex flex-col gap-3 border-t border-cb-secondary/10 bg-cb-bg-soft px-6 py-4 sm:flex-row">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                disabled={confirmLoading}
                className="flex-1 rounded-2xl border border-cb-secondary/70 bg-white px-4 py-3 text-sm font-semibold text-cb-ink hover:bg-cb-bg-soft transition"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={confirmAction.execute}
                disabled={confirmLoading}
                className={`flex-1 rounded-2xl px-4 py-3 text-sm font-semibold text-white transition
                  ${confirmAction.actionType === 'delete' ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'}
                  disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {confirmLoading ? 'กำลังดำเนินการ...' : confirmAction.actionLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Header ── */}
      <header className="border-b border-cb-secondary/60 bg-white/85 px-4 py-5 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-cb-ink">จัดการตู้</h1>
              {refreshing && <Loader2 className="h-5 w-5 animate-spin text-cb-ink-soft" />}
            </div>
            <p className="text-sm text-cb-ink-soft">{pagination.total} เครื่อง</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/machines/new')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
          >
            <Plus size={16} />
            เพิ่มตู้ใหม่
          </button>
        </div>
      </header>

      {/* ── Filters ── */}
      <section className="border-b border-cb-secondary/60 bg-white/85 px-4 py-4 backdrop-blur sm:px-6">
        <div className="mx-auto max-w-7xl space-y-3">

          {/* ── MOBILE (< md) ── */}
          <div className="flex flex-col gap-3 md:hidden">
            {/* Search */}
            <label className="relative block">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cb-ink-faint"
                size={16}
              />
              <input
                value={filters.search}
                onChange={(e) => updateFilter('search', e.target.value)}
                placeholder="ค้นหาชื่อ, จังหวัด, firmware…"
                className="w-full rounded-xl border-2 border-cb-secondary bg-white py-2.5 pl-10 pr-3 text-sm text-cb-ink placeholder:text-cb-ink-faint focus:border-cb-primary-deep focus:outline-none"
              />
            </label>

            {/* Filter group — 2 col grid */}
            <div className="grid grid-cols-2 gap-2">
              <select value={filters.province} onChange={(e) => updateFilter('province', e.target.value)} className={SELECT_CLS}>
                <option value="">ทุกจังหวัด</option>
                {THAI_PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <select value={filters.status} onChange={(e) => updateFilter('status', e.target.value)} className={SELECT_CLS}>
                <option value="">สถานะบริการ</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
              </select>
              <select value={filters.connectionStatus} onChange={(e) => updateFilter('connectionStatus', e.target.value)} className={SELECT_CLS}>
                <option value="">การเชื่อมต่อ</option>
                <option value="ONLINE">ONLINE</option>
                <option value="STALE">STALE</option>
                <option value="OFFLINE">OFFLINE</option>
              </select>
              <select value={filters.registrationStatus} onChange={(e) => updateFilter('registrationStatus', e.target.value)} className={SELECT_CLS}>
                <option value="">การลงทะเบียน</option>
                <option value="REGISTERED">ลงทะเบียนแล้ว</option>
                <option value="UNREGISTERED">ยังไม่ลงทะเบียน</option>
              </select>
            </div>

            {/* Sort group */}
            <div className="grid grid-cols-[1fr_110px] gap-2 border-t border-cb-secondary/50 pt-3">
              <select value={filters.sortBy} onChange={(e) => updateFilter('sortBy', e.target.value)} className={SELECT_CLS}>
                <option value="created_at">เรียงตาม: วันที่สร้าง</option>
                <option value="name">ชื่อ</option>
                <option value="province">จังหวัด</option>
                <option value="connection_status">การเชื่อมต่อ</option>
                <option value="sales_count">ยอดขาย</option>
                <option value="total_revenue">รายได้</option>
                <option value="last_seen_at">เห็นล่าสุด</option>
              </select>
              <select value={filters.sortOrder} onChange={(e) => updateFilter('sortOrder', e.target.value)} className={SELECT_CLS}>
                <option value="desc">มาก→น้อย</option>
                <option value="asc">น้อย→มาก</option>
              </select>
            </div>

            {/* Prefs row */}
            <div className="flex items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border-2 border-cb-secondary bg-white px-3 py-2.5 text-sm text-cb-ink hover:bg-cb-bg-soft transition-colors select-none">
                <input
                  type="checkbox"
                  checked={filters.include_deleted}
                  onChange={(e) => updateFilter('include_deleted', e.target.checked)}
                  className="accent-cb-primary-deep"
                />
                รวมที่ถูกลบ
              </label>
              <select
                value={limit}
                onChange={(e) => { setPage(1); setLimit(Number(e.target.value)); }}
                className={SELECT_CLS}
              >
                {[6, 12, 24, 48].map((v) => <option key={v} value={v}>{v}/หน้า</option>)}
              </select>
            </div>
          </div>

          {/* ── DESKTOP (≥ md) ── */}
          <div className="hidden md:block space-y-3">
            {/* Row 1 — Search */}
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-cb-ink-faint"
                size={16}
              />
              <input
                value={filters.search}
                onChange={(e) => updateFilter('search', e.target.value)}
                placeholder="ค้นหาชื่อ, ที่ตั้ง, จังหวัด, เฟิร์มแวร์, carrier..."
                className="w-full rounded-xl border-2 border-cb-secondary bg-white py-2.5 pl-10 pr-4 text-sm text-cb-ink placeholder:text-cb-ink-faint focus:border-cb-primary-deep focus:outline-none transition-colors"
              />
            </div>

            {/* Row 2 — Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="hidden items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-cb-ink-faint lg:flex">
                <SlidersHorizontal size={13} />
                ตัวกรอง
              </span>

              <select value={filters.province} onChange={(e) => updateFilter('province', e.target.value)} className={SELECT_CLS}>
                <option value="">ทุกจังหวัด</option>
                {THAI_PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <select value={filters.status} onChange={(e) => updateFilter('status', e.target.value)} className={SELECT_CLS}>
                <option value="">สถานะบริการ</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
              </select>
              <select value={filters.connectionStatus} onChange={(e) => updateFilter('connectionStatus', e.target.value)} className={SELECT_CLS}>
                <option value="">การเชื่อมต่อ</option>
                <option value="ONLINE">ONLINE</option>
                <option value="STALE">STALE</option>
                <option value="OFFLINE">OFFLINE</option>
              </select>
              <select value={filters.registrationStatus} onChange={(e) => updateFilter('registrationStatus', e.target.value)} className={SELECT_CLS}>
                <option value="">การลงทะเบียน</option>
                <option value="REGISTERED">ลงทะเบียนแล้ว</option>
                <option value="UNREGISTERED">ยังไม่ลงทะเบียน</option>
              </select>

              <div className="hidden h-6 w-px bg-cb-secondary/60 sm:block" />

              <select value={filters.sortBy} onChange={(e) => updateFilter('sortBy', e.target.value)} className={SELECT_CLS}>
                <option value="created_at">เรียงตาม: วันที่สร้าง</option>
                <option value="name">ชื่อ</option>
                <option value="province">จังหวัด</option>
                <option value="connection_status">การเชื่อมต่อ</option>
                <option value="sales_count">ยอดขาย</option>
                <option value="total_revenue">รายได้</option>
                <option value="last_seen_at">เห็นล่าสุด</option>
              </select>
              <select value={filters.sortOrder} onChange={(e) => updateFilter('sortOrder', e.target.value)} className={SELECT_CLS}>
                <option value="desc">มากไปน้อย</option>
                <option value="asc">น้อยไปมาก</option>
              </select>
              <select value={limit} onChange={(e) => { setPage(1); setLimit(Number(e.target.value)); }} className={SELECT_CLS}>
                {[6, 12, 24, 48].map((v) => <option key={v} value={v}>{v} / หน้า</option>)}
              </select>

              <div className="hidden h-6 w-px bg-cb-secondary/60 sm:block" />

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border-2 border-cb-secondary bg-white px-3 py-2.5 text-sm text-cb-ink hover:bg-cb-bg-soft transition-colors select-none">
                <input
                  type="checkbox"
                  checked={filters.include_deleted}
                  onChange={(e) => updateFilter('include_deleted', e.target.checked)}
                  className="accent-cb-primary-deep"
                />
                รวมที่ถูกลบ
              </label>
            </div>
          </div>

        </div>
      </section>

      {/* ── Main ── */}
      <main className="mx-auto max-w-7xl p-4 sm:p-6 space-y-6 pb-20 sm:pb-8">

        {notification && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 shadow-sm">
            {notification}
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-red-50 px-4 py-4 text-sm text-red-700 ring-1 ring-red-200 flex items-start gap-3">
            <svg className="h-5 w-5 text-red-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {loading && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl bg-cb-secondary/40" />
            ))}
          </div>
        )}

        {!loading && !error && machines.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="h-16 w-16 rounded-2xl bg-cb-bg-soft flex items-center justify-center">
              <svg className="h-8 w-8 text-cb-ink-faint" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2" />
              </svg>
            </div>
            <p className="text-sm font-medium text-cb-ink-soft">ไม่พบตู้ที่ค้นหา</p>
          </div>
        )}

        {!loading && !error && machines.length > 0 && (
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

        <nav aria-label="การแบ่งหน้า">
          <Pagination
            page={page}
            totalPages={pagination.totalPages ?? 1}
            total={pagination.total ?? 0}
            limit={limit}
            onPageChange={setPage}
          />
        </nav>
      </main>
    </div>
  );
}
