// MachineDashboard.jsx
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchMachineSlots, openSlotApi, updateMachineStatusApi } from '../api/adminApi';
import { useMachineStream } from '../hooks/useMachineStream';
import SlotEditForm from './SlotEditForm';
import Navbar from '../components/Navbar'; // ← เพิ่ม

// ---- Helpers ------------------------------------------------------------

const CONNECTION_LABEL = {
  ONLINE:  'Online',
  STALE:   'Stale',
  OFFLINE: 'Offline',
};

const CONNECTION_STYLE = {
  ONLINE:  'bg-emerald-50 text-emerald-700 border-emerald-200',
  STALE:   'bg-yellow-50 text-yellow-700 border-yellow-200',
  OFFLINE: 'bg-red-50 text-red-700 border-red-200',
};

const OPERATIONAL_STYLE = {
  IDLE:            'bg-slate-100 text-slate-500 border-slate-200',
  PAYMENT_PENDING: 'bg-blue-50 text-blue-700 border-blue-200',
  DISPENSING:      'bg-indigo-50 text-indigo-700 border-indigo-200',
  DOOR_OPEN:       'bg-orange-50 text-orange-700 border-orange-200',
  ERROR:           'bg-red-50 text-red-700 border-red-200',
};

function formatMoney(value) {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    maximumFractionDigits: 0,
  }).format(Number(value ?? 0));
}

function formatDateTime(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function MetricCard({ label, value, sublabel }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
      {sublabel && <p className="mt-1 text-xs text-slate-500">{sublabel}</p>}
    </div>
  );
}

// ---- Component ----------------------------------------------------------

export default function MachineDashboard() {
  const { machineUuid } = useParams();
  const navigate = useNavigate();

  const [data, setData]                     = useState(null);
  const [loading, setLoading]               = useState(true);
  const [error, setError]                   = useState(null);
  const [selectedSlotNumber, setSelectedSlotNumber] = useState(1);
  const [managingSlots, setManagingSlots]   = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [openingSlot, setOpeningSlot]       = useState(false);
  const [openSuccess, setOpenSuccess]       = useState(false);
  const [confirmOpen, setConfirmOpen]       = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [selectedNewStatus, setSelectedNewStatus] = useState(null);

  const [liveConnection, setLiveConnection] = useState(null);
  const [liveOperational, setLiveOperational] = useState(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchMachineSlots(machineUuid);
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [machineUuid]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    setConfirmOpen(false);
    setOpenSuccess(false);
    setOpeningSlot(false);
  }, [selectedSlotNumber]);

 useMachineStream(machineUuid, (event) => {
  if (event.type === 'machine_status' || event.type === 'connection_status') {
    if (event.connectionStatus) setLiveConnection(event.connectionStatus);
    if (event.operationalState)  setLiveOperational(event.operationalState);
  }

  // ── เพิ่มตรงนี้ ──
  if (event.type === 'stock_update') {
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        slots: prev.slots.map((s) =>
          s.slot_number === event.slotNumber
            ? { ...s, stock_quantity: event.stock }
            : s
        ),
      };
    });
  }
  // ─────────────────
  if (event.type === 'sales_metrics_update') {
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        machine: {
          ...prev.machine,
          sales_count: event.sales_count ?? prev.machine?.sales_count,
          total_revenue: event.total_revenue ?? prev.machine?.total_revenue,
          last_transaction_at: event.last_transaction_at ?? prev.machine?.last_transaction_at,
        },
      };
    });
  }

  if (event.type === 'telemetry_update') {
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        machine: {
          ...prev.machine,
          telemetry: {
            ...(prev.machine?.telemetry ?? {}),
            ...(event.telemetry ?? {}),
          },
          last_seen_at: event.telemetry?.lastSeenAt ?? prev.machine?.last_seen_at,
        },
      };
    });
  }
});

  const handleToggleStatusClick = () => setShowStatusModal(true);

  const confirmToggleStatus = async () => {
    if (!selectedNewStatus) return;
    setShowStatusModal(false);
    try {
      setUpdatingStatus(true);
      await updateMachineStatusApi(machineUuid, selectedNewStatus);
      await load();
    } catch (err) {
      alert(`เปลี่ยนสถานะไม่สำเร็จ: ${err.message}`);
    } finally {
      setUpdatingStatus(false);
      setSelectedNewStatus(null);
    }
  };

  const handleOpenSlot = async () => {
    try {
      setConfirmOpen(false);
      setOpeningSlot(true);
      setOpenSuccess(false);
      await openSlotApi(machineUuid, selectedSlotNumber);
      setOpenSuccess(true);
      setTimeout(() => setOpenSuccess(false), 4000);
    } catch (err) {
      alert(`เปิดกลอนไม่สำเร็จ: ${err.message}`);
    } finally {
      setOpeningSlot(false);
    }
  };

  const selectedSlot   = data?.slots?.find((s) => s.slot_number === selectedSlotNumber);
  const serviceStatus  = data?.machine?.service_status;
  const isActive       = serviceStatus === 'ACTIVE';

  const connectionStatus  = liveConnection  ?? data?.machine?.connection_status  ?? 'OFFLINE';
  const operationalState  = liveOperational ?? data?.machine?.operational_state  ?? 'IDLE';
  const telemetry = data?.machine?.telemetry ?? {};

  return (
    <div className="min-h-screen bg-slate-100">
      {/* ← Navbar เพิ่มตรงนี้ */}
      <Navbar />

      <header className="border-b border-slate-200 bg-white px-6 py-5">
        <button
          type="button"
          onClick={() => navigate('/machines')}
          className="mb-2 text-sm text-indigo-600 hover:underline"
        >
          ← กลับหน้าจัดการตู้
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                {data?.machine?.name ?? '—'}

                {data?.machine && (
                  <span className={`text-xs px-2 py-1 rounded-full border font-medium ${
                    isActive
                      ? 'bg-green-50 text-green-700 border-green-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}>
                    {serviceStatus}
                  </span>
                )}

                <span className={`text-xs px-2 py-1 rounded-full border font-medium ${
                  CONNECTION_STYLE[connectionStatus] ?? 'bg-slate-100 text-slate-500 border-slate-200'
                }`}>
                  {CONNECTION_LABEL[connectionStatus] ?? connectionStatus}
                </span>

                {operationalState !== 'IDLE' && (
                  <span className={`text-xs px-2 py-1 rounded-full border font-medium ${
                    OPERATIONAL_STYLE[operationalState] ?? 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}>
                    {operationalState.replace(/_/g, ' ')}
                  </span>
                )}
              </h1>
              <p className="text-slate-600">{data?.machine?.location ?? '—'}</p>
            </div>

            {data?.machine && (
              <button
                type="button"
                onClick={handleToggleStatusClick}
                disabled={updatingStatus}
                className="mt-1 rounded border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition disabled:opacity-50"
              >
                {updatingStatus ? 'กำลังอัปเดต...' : 'เปลี่ยนสถานะเครื่อง'}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setManagingSlots((v) => !v)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition whitespace-nowrap ${
              managingSlots
                ? 'bg-slate-200 text-slate-700'
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
          >
            {managingSlots ? 'ปิดการจัดการ' : '🛒 จัดการสินค้า'}
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 pt-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Sales"
            value={data?.machine?.sales_count ?? 0}
            sublabel="Successful vend count"
          />
          <MetricCard
            label="Revenue"
            value={formatMoney(data?.machine?.total_revenue)}
            sublabel={`Last sale: ${formatDateTime(data?.machine?.last_transaction_at)}`}
          />
          <MetricCard
            label="Signal"
            value={telemetry.rssi == null ? '—' : `${telemetry.rssi} dBm`}
            sublabel={[telemetry.carrier, telemetry.signal_type].filter(Boolean).join(' / ') || 'No modem data'}
          />
          <MetricCard
            label="Runtime"
            value={telemetry.uptime_seconds == null ? '—' : `${Math.floor(telemetry.uptime_seconds / 60)} min`}
            sublabel={`Heap: ${telemetry.free_heap ?? '—'} / Restarts: ${telemetry.restart_count ?? 0}`}
          />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard label="Firmware" value={telemetry.firmware_version ?? '—'} sublabel={`HW: ${telemetry.hardware_version ?? '—'}`} />
          <MetricCard label="Province" value={telemetry.province ?? '—'} sublabel="Latest cached location" />
          <MetricCard label="Latitude" value={telemetry.latitude ?? '—'} />
          <MetricCard label="Longitude" value={telemetry.longitude ?? '—'} />
        </div>
      </section>

      <main className="mx-auto grid max-w-7xl gap-6 p-6 lg:grid-cols-[280px_1fr]">
        {/* Sidebar */}
        <aside className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            เลือกช่อง (1–12)
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((num) => {
  const slot = data?.slots?.find((s) => s.slot_number === num);
  const isRegistered = Boolean(slot?.product);
  const hasStock     = isRegistered && (slot?.stock_quantity ?? 0) > 0;
  return (
    <button
      key={num}
      type="button"
      onClick={() => setSelectedSlotNumber(num)}
      className={`rounded-lg border px-2 py-3 text-sm font-semibold ${
        selectedSlotNumber === num
          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
      }`}
    >
      {num}
      {/* บรรทัด 1: ลงทะเบียน */}
      <span className={`mt-1 block text-xs font-normal ${
        isRegistered ? 'text-emerald-600' : 'text-slate-400'
      }`}>
        {isRegistered ? 'ลงทะเบียนแล้ว' : 'ยังไม่ลงทะเบียน'}
      </span>
      {/* บรรทัด 2: สต็อก (แสดงเฉพาะช่องที่ลงทะเบียนแล้ว) */}
      {isRegistered && (
        <span className={`block text-xs font-normal ${
          hasStock ? 'text-blue-600' : 'text-red-400'
        }`}>
          {hasStock ? 'มีสต็อก' : 'หมดสต็อก'}
        </span>
      )}
    </button>
  );
})}
          </div>
        </aside>

        {/* Main content */}
        <section>
          {loading && <p className="text-slate-600">กำลังโหลด...</p>}
          {error && (
            <div className="rounded-lg bg-red-50 p-4 text-red-700">
              {error}
              <button type="button" onClick={load} className="ml-3 underline">ลองใหม่</button>
            </div>
          )}

          {!loading && !error && selectedSlot && managingSlots && (
            <SlotEditForm
              key={`slot-${selectedSlot.slot_number}-${selectedSlot.product?.id ?? 'empty'}`}
              machineUuid={machineUuid}
              slot={selectedSlot}
              onSaved={load}
            />
          )}

          {!loading && !error && !managingSlots && selectedSlot && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-800">
                  ช่องที่ {selectedSlot.slot_number}
                </h3>
                <span className={`text-xs px-2 py-1 rounded-full border font-medium ${
                  selectedSlot.product
                    ? 'bg-green-50 text-green-700 border-green-200'
                    : 'bg-slate-50 text-slate-500 border-slate-200'
                }`}>
                  {selectedSlot.product ? 'ลงทะเบียนเเล้ว' : 'ยังไม่ลงทะเบียน'}
                </span>
              </div>

              <div className="divide-y divide-slate-100 text-sm">
                <div className="flex justify-between py-2">
                  <span className="text-slate-500">สินค้า</span>
                  <span className="font-medium text-slate-800">
                    {selectedSlot.product?.name ?? '—'}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-slate-500">คงเหลือ</span>
                  <span className="font-medium text-slate-800">
                    {selectedSlot.stock_quantity ?? 0} ชิ้น
                  </span>
                </div>
              </div>

              {confirmOpen && (
                <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 space-y-3">
                  <p className="text-sm text-amber-800 leading-relaxed">
                    ยืนยันเปิดกลอน <span className="font-semibold">ช่องที่ {selectedSlot.slot_number}</span>?
                    <br />ระบบจะส่งคำสั่งไปยังตู้ทันที
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmOpen(false)}
                      className="flex-1 rounded-lg border border-slate-200 bg-white py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition touch-manipulation"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenSlot}
                      className="flex-1 rounded-lg bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 active:scale-95 transition touch-manipulation"
                    >
                      🔓 ยืนยันเปิด
                    </button>
                  </div>
                </div>
              )}

              {openSuccess && (
                <div className="flex items-center gap-2 rounded-lg bg-green-50 border border-green-200 px-4 py-3">
                  <span className="text-lg">✅</span>
                  <span className="text-sm text-green-800">
                    เปิดกลอนสำเร็จ — กรุณาหยิบสินค้าออกจากตู้
                  </span>
                </div>
              )}

              {!confirmOpen && (
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  disabled={openingSlot}
                  className="w-full rounded-lg bg-teal-600 py-3.5 text-sm font-semibold text-white
                             hover:bg-teal-700 active:scale-95 transition
                             disabled:opacity-50 disabled:cursor-not-allowed
                             touch-manipulation"
                >
                  {openingSlot
                    ? '⏳ กำลังส่งคำสั่ง...'
                    : `🔓 เปิดกลอนช่องที่ ${selectedSlot.slot_number}`}
                </button>
              )}

              <p className="text-center text-xs text-slate-400">
                ⚠️ ส่งคำสั่งตรงไปยังตู้ทันที ใช้เฉพาะเมื่อต้องการจริง
              </p>
            </div>
          )}
        </section>
      </main>

      {showStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="p-6">
              <h3 className="text-lg font-bold text-slate-900">เปลี่ยนสถานะเครื่อง</h3>
              <p className="mt-1 text-sm text-slate-500">
                สถานะปัจจุบัน: <span className="font-semibold text-slate-700">{serviceStatus}</span>
              </p>

              <div className="mt-4 flex flex-col gap-2">
                {[
                  { value: 'ACTIVE',      label: 'ACTIVE',      desc: 'เปิดให้บริการตามปกติ',   color: 'border-green-300 bg-green-50 text-green-700 hover:bg-green-100' },
                  { value: 'INACTIVE',    label: 'INACTIVE',    desc: 'ปิดใช้งานชั่วคราว',       color: 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100' },
                  { value: 'MAINTENANCE', label: 'MAINTENANCE', desc: 'อยู่ระหว่างซ่อมบำรุง',     color: 'border-yellow-300 bg-yellow-50 text-yellow-700 hover:bg-yellow-100' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={opt.value === serviceStatus}
                    onClick={() => setSelectedNewStatus(opt.value)}
                    className={`flex items-center justify-between rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed
                      ${selectedNewStatus === opt.value
                        ? `${opt.color} ring-2 ring-offset-1 ring-current`
                        : `border-slate-200 bg-white text-slate-700 hover:bg-slate-50`}
                    `}
                  >
                    <span>{opt.label}</span>
                    <span className="text-xs font-normal text-slate-500">{opt.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3 bg-slate-50 px-6 py-4">
              <button
                type="button"
                onClick={() => { setShowStatusModal(false); setSelectedNewStatus(null); }}
                className="flex-1 rounded-lg border border-slate-300 bg-white py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={confirmToggleStatus}
                disabled={!selectedNewStatus}
                className="flex-1 rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                ยืนยัน
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
