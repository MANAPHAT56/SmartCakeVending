// MachineDashboard.jsx
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchMachineSlots, openSlotApi, updateMachineStatusApi } from '../api/adminApi';
import { useMachineStream } from '../hooks/useMachineStream';
import SlotEditForm from './SlotEditForm';
import Navbar from '../components/Navbar';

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
  IDLE:            'bg-cb-bg-soft text-cb-ink-soft border-slate-200',
  PAYMENT_PENDING: 'bg-blue-50 text-blue-700 border-blue-200',
  DISPENSING:      'bg-indigo-50 text-cb-primary-deep border-indigo-200',
  ERROR:           'bg-red-50 text-red-700 border-red-200',
};

// ---- Component ----------------------------------------------------------

export default function MachineDashboard({ embedded = false }) {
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
  const [refreshing, setRefreshing]           = useState(false);

  const [liveConnection, setLiveConnection] = useState(null);
  const [liveOperational, setLiveOperational] = useState(null);

  const load = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      const result = await fetchMachineSlots(machineUuid);
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [machineUuid]);

  useEffect(() => { load(false); }, [load]);

  useEffect(() => {
    setConfirmOpen(false);
    setOpenSuccess(false);
    setOpeningSlot(false);
  }, [selectedSlotNumber]);

  useMachineStream(machineUuid, (event) => {
    if (event.type === 'machine_status' || event.type === 'connection_status' || event.type === 'telemetry_update') {
      if (event.connectionStatus) setLiveConnection(event.connectionStatus);
      if ((event.type === 'machine_status' || event.type === 'telemetry_update') && event.operationalState) {
        setLiveOperational(event.operationalState);
      }
    }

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
  });

  const handleToggleStatusClick = () => setShowStatusModal(true);

  const confirmToggleStatus = async () => {
    if (!selectedNewStatus) return;
    setShowStatusModal(false);
    try {
      setUpdatingStatus(true);
      await updateMachineStatusApi(machineUuid, selectedNewStatus);
      await load(true);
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

  return (
    <div className={embedded ? "" : "min-h-screen cb-page-bg"}>
      {!embedded && <Navbar />}

      {/* Header สำหรับหน้าปกติ (ไม่แสดงเมื่อ embedded) */}
      {!embedded && <header className="border-b border-cb-secondary/60 bg-white/85 backdrop-blur px-6 py-5">
        <button
          type="button"
          onClick={() => navigate('/machines')}
          className="mb-2 text-sm text-cb-primary-deep hover:underline"
        >
          ← กลับหน้าจัดการตู้
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div>
              <h1 className="text-2xl font-bold text-cb-ink flex items-center gap-2 flex-wrap">
                {data?.machine?.name ?? '—'}
                {refreshing && (
                  <svg className="h-4 w-4 animate-spin text-cb-ink-soft" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                )}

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
                  CONNECTION_STYLE[connectionStatus] ?? 'bg-cb-bg-soft text-cb-ink-soft border-slate-200'
                }`}>
                  {CONNECTION_LABEL[connectionStatus] ?? connectionStatus}
                </span>

                {operationalState !== 'IDLE' && (
                  <span className={`text-xs px-2 py-1 rounded-full border font-medium ${
                    OPERATIONAL_STYLE[operationalState] ?? 'bg-cb-bg-soft text-cb-ink-soft border-slate-200'
                  }`}>
                    {operationalState.replace(/_/g, ' ')}
                  </span>
                )}
              </h1>
              <p className="text-cb-ink-soft">{data?.machine?.location ?? '—'}</p>
            </div>

            {data?.machine && (
              <button
                type="button"
                onClick={handleToggleStatusClick}
                disabled={updatingStatus}
                className="mt-1 rounded border-2 border-cb-secondary px-3 py-1 text-xs font-semibold text-cb-ink-soft hover:bg-cb-bg-soft transition disabled:opacity-50"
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
                ? 'bg-cb-secondary text-cb-ink'
                : 'cb-btn cb-btn-primary hover:bg-indigo-700'
            }`}
          >
            {managingSlots ? '🔒 ปิดการจัดการ' : '🛒 จัดการสินค้า'}
          </button>
        </div>
      </header>}

      {/* ✅ FIX: เพิ่ม min-w-0 ให้ aside และ section เพื่อป้องกัน grid column ขยายตาม content */}
      <main className={embedded ? "grid gap-6 pb-24 lg:grid-cols-[280px_1fr]" : "mx-auto grid max-w-7xl gap-6 p-6 pb-24 lg:grid-cols-[280px_1fr]"}>
        {/* Sidebar */}
        <aside className="min-w-0 rounded-xl border border-cb-secondary/60 bg-white/85 backdrop-blur p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-cb-ink-soft">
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
                      ? 'border-indigo-500 bg-indigo-50 text-cb-primary-deep'
                      : 'border-slate-200 text-cb-ink hover:bg-cb-bg-soft'
                  }`}
                >
                  {num}
                  <span className={`mt-1 block text-xs font-normal ${
                    isRegistered ? 'text-emerald-600' : 'text-cb-ink-faint'
                  }`}>
                    {isRegistered ? 'ลงทะเบียนแล้ว' : 'ยังไม่ลงทะเบียน'}
                  </span>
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
        {/* ✅ FIX: min-w-0 ป้องกัน section ขยายเกิน grid column ที่กำหนด */}
        <section className="min-w-0 space-y-4">

          {/* ส่วนนี้จะแสดงปุ่มจัดการสินค้า เมื่อแสดงผลแบบฝังในแท็บ */}
          {embedded && !loading && !error && (
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setManagingSlots((v) => !v)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition whitespace-nowrap ${
                  managingSlots
                    ? 'bg-cb-secondary text-cb-ink'
                    : 'cb-btn cb-btn-primary hover:bg-indigo-700'
                }`}
              >
                {managingSlots ? '🔒 ปิดการจัดการสต็อก' : '🛒 จัดการสินค้าในช่องนี้'}
              </button>
            </div>
          )}

          {loading && <p className="text-cb-ink-soft">กำลังโหลด...</p>}
          {error && (
            <div className="rounded-lg bg-red-50 p-4 text-red-700">
              {error}
              <button type="button" onClick={() => load(false)} className="ml-3 underline">ลองใหม่</button>
            </div>
          )}

          {!loading && !error && selectedSlot && managingSlots && (
            <SlotEditForm
              key={`slot-${selectedSlot.slot_number}-${selectedSlot.product?.id ?? 'empty'}`}
              machineUuid={machineUuid}
              slot={selectedSlot}
              onSaved={() => load(true)}
            />
          )}

          {!loading && !error && !managingSlots && selectedSlot && (
            <div className="rounded-xl border border-cb-secondary/60 bg-white/85 backdrop-blur p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-cb-ink">
                  ช่องที่ {selectedSlot.slot_number}
                </h3>
                <span className={`text-xs px-2 py-1 rounded-full border font-medium ${
                  selectedSlot.product
                    ? 'bg-green-50 text-green-700 border-green-200'
                    : 'bg-cb-bg-soft text-cb-ink-soft border-slate-200'
                }`}>
                  {selectedSlot.product ? 'ลงทะเบียนเเล้ว' : 'ยังไม่ลงทะเบียน'}
                </span>
              </div>

              <div className="divide-y divide-slate-100 text-sm">
                <div className="flex justify-between py-2">
                  <span className="text-cb-ink-soft">สินค้า</span>
                  <span className="font-medium text-cb-ink">
                    {selectedSlot.product?.name ?? '—'}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-cb-ink-soft">คงเหลือ</span>
                  <span className="font-medium text-cb-ink">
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
                      className="flex-1 rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur py-2.5 text-sm font-medium text-cb-ink hover:bg-cb-bg-soft transition touch-manipulation"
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

              <p className="text-center text-xs text-cb-ink-faint">
                ⚠️ ส่งคำสั่งตรงไปยังตู้ทันที ใช้เฉพาะเมื่อต้องการจริง
              </p>
            </div>
          )}
        </section>
      </main>

      {/* Modal สถานะตู้ */}
      {showStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="p-6">
              <h3 className="text-lg font-bold text-cb-ink">เปลี่ยนสถานะเครื่อง</h3>
              <p className="mt-1 text-sm text-cb-ink-soft">
                สถานะปัจจุบัน: <span className="font-semibold text-cb-ink">{serviceStatus}</span>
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
                        : `border-cb-secondary/60 bg-white/85 backdrop-blur text-cb-ink hover:bg-cb-bg-soft`}
                    `}
                  >
                    <span>{opt.label}</span>
                    <span className="text-xs font-normal text-cb-ink-soft">{opt.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3 bg-cb-bg-soft px-6 py-4">
              <button
                type="button"
                onClick={() => { setShowStatusModal(false); setSelectedNewStatus(null); }}
                className="flex-1 rounded-lg border-2 border-cb-secondary bg-white py-2.5 text-sm font-medium text-cb-ink hover:bg-cb-bg-soft transition"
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