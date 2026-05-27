import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchMachineSlots, openSlotApi, updateMachineStatusApi } from '../api/adminApi';
import SlotEditForm from './SlotEditForm';

export default function MachineDashboard() {
  const { machineId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSlotNumber, setSelectedSlotNumber] = useState(1);
  const [managingSlots, setManagingSlots] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // 🟢 State สำหรับเปิดกลอน
  const [openingSlot, setOpeningSlot] = useState(false);
  const [openSuccess, setOpenSuccess] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // 🔵 [เพิ่มใหม่] State สำหรับเปิด/ปิด Modal ยืนยันเปลี่ยนสถานะตู้
  const [showStatusModal, setShowStatusModal] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchMachineSlots(Number(machineId));
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [machineId]);

  useEffect(() => { load(); }, [load]);

  // รีเซ็ต state เปิดกลอนเมื่อเปลี่ยนช่อง
  useEffect(() => {
    setConfirmOpen(false);
    setOpenSuccess(false);
    setOpeningSlot(false);
  }, [selectedSlotNumber]);

  // 🔵 [เพิ่มใหม่] ฟังก์ชันเปิด Modal ยืนยันเมื่อกดปุ่มเปลี่ยนสถานะตู้
  const handleToggleStatusClick = () => {
    setShowStatusModal(true);
  };

  // 🔵 [เพิ่มใหม่] ฟังก์ชันทำงานจริงเมื่อกดยืนยันใน Modal
  const confirmToggleStatus = async () => {
    setShowStatusModal(false); // ปิด modal ทันที
    const currentStatus = data?.machine?.status;
    const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';

    try {
      setUpdatingStatus(true);
      await updateMachineStatusApi(machineId, newStatus);
      await load();
    } catch (err) {
      alert(`เปลี่ยนสถานะไม่สำเร็จ: ${err.message}`);
    } finally {
      setUpdatingStatus(false);
    }
  };

  // 🟢 ส่งคำสั่งเปิดกลอนหลังยืนยัน
  const handleOpenSlot = async () => {
    try {
      setConfirmOpen(false);
      setOpeningSlot(true);
      setOpenSuccess(false);
      await openSlotApi(Number(machineId), selectedSlotNumber);
      setOpenSuccess(true);
      setTimeout(() => setOpenSuccess(false), 4000);
    } catch (err) {
      alert(`เปิดกลอนไม่สำเร็จ: ${err.message}`);
    } finally {
      setOpeningSlot(false);
    }
  };

  const selectedSlot = data?.slots?.find((s) => s.slot_number === selectedSlotNumber);
  const isActive = data?.machine?.status === 'ACTIVE';

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white px-6 py-5">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mb-2 text-sm text-indigo-600 hover:underline"
        >
          ← กลับหน้าหลัก
        </button>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                {data?.machine?.name ?? '—'}
                {data?.machine && (
                  <span className={`text-xs px-2 py-1 rounded-full border font-medium ${
                    isActive
                      ? 'bg-green-50 text-green-700 border-green-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}>
                    {data.machine.status}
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
                className={`mt-1 rounded border px-3 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                  isActive
                    ? 'border-red-200 text-red-600 hover:bg-red-50'
                    : 'border-green-200 text-green-600 hover:bg-green-50'
                }`}
              >
                {updatingStatus ? 'กำลังอัปเดต...' : (isActive ? 'ปิดใช้งาน (INACTIVE)' : 'เปิดใช้งาน (ACTIVE)')}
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

      <main className="mx-auto grid max-w-7xl gap-6 p-6 lg:grid-cols-[280px_1fr]">
        {/* Sidebar: grid ช่อง */}
        <aside className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            เลือกช่อง (1–12)
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((num) => {
              const slot = data?.slots?.find((s) => s.slot_number === num);
              const hasProduct = Boolean(slot?.product);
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
                  <span className="mt-1 block text-xs font-normal text-slate-500">
                    {hasProduct ? 'มีสินค้า' : 'ว่าง'}
                  </span>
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

          {/* โหมดจัดการสินค้า */}
          {!loading && !error && selectedSlot && managingSlots && (
            <SlotEditForm
              key={`slot-${selectedSlot.slot_number}-${selectedSlot.product?.id ?? 'empty'}`}
              machineId={Number(machineId)}
              slot={selectedSlot}
              onSaved={load}
            />
          )}

          {/* โหมดดูรายละเอียด + เปิดกลอน */}
          {!loading && !error && !managingSlots && selectedSlot && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              {/* Header */}
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-800">
                  ช่องที่ {selectedSlot.slot_number}
                </h3>
                <span className={`text-xs px-2 py-1 rounded-full border font-medium ${
                  selectedSlot.product
                    ? 'bg-green-50 text-green-700 border-green-200'
                    : 'bg-slate-50 text-slate-500 border-slate-200'
                }`}>
                  {selectedSlot.product ? 'มีสินค้า' : 'ว่าง'}
                </span>
              </div>

              {/* Info rows */}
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

              {/* Confirm box */}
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

              {/* Success message */}
              {openSuccess && (
                <div className="flex items-center gap-2 rounded-lg bg-green-50 border border-green-200 px-4 py-3">
                  <span className="text-lg">✅</span>
                  <span className="text-sm text-green-800">
                    เปิดกลอนสำเร็จ — กรุณาหยิบสินค้าออกจากตู้
                  </span>
                </div>
              )}

              {/* Open latch button */}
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

      {/* 🔵 [เพิ่มใหม่] Status Confirmation Modal */}
      {showStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                ยืนยันการเปลี่ยนสถานะ
              </h3>
              <p className="mt-2 text-sm text-slate-500 leading-relaxed">
                คุณต้องการเปลี่ยนสถานะของตู้นี้เป็น <span className="font-bold text-slate-700">{isActive ? 'INACTIVE (ปิดใช้งาน)' : 'ACTIVE (เปิดใช้งาน)'}</span> ใช่หรือไม่?
              </p>
            </div>
            
            <div className="flex gap-3 bg-slate-50 px-6 py-4">
              <button
                type="button"
                onClick={() => setShowStatusModal(false)}
                className="flex-1 rounded-lg border border-slate-300 bg-white py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={confirmToggleStatus}
                className={`flex-1 rounded-lg py-2.5 text-sm font-semibold text-white transition ${
                  isActive 
                    ? 'bg-red-600 hover:bg-red-700' 
                    : 'bg-green-600 hover:bg-green-700'
                }`}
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