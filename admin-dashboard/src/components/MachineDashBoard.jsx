import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchMachineSlots, updateMachineStatusApi } from '../api/adminApi';
import SlotEditForm from './SlotEditForm';

export default function MachineDashboard() {
  const { machineId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSlotNumber, setSelectedSlotNumber] = useState(1);
  const [managingSlots, setManagingSlots] = useState(false);
  
  // 🟢 [เพิ่มใหม่] State สำหรับจัดการปุ่มเปลี่ยนสถานะ
  const [updatingStatus, setUpdatingStatus] = useState(false);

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

  // 🟢 [เพิ่มใหม่] ฟังก์ชันสำหรับสลับสถานะ
  const handleToggleStatus = async () => {
    const currentStatus = data?.machine?.status;
    const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    
    if (!window.confirm(`ต้องการเปลี่ยนสถานะตู้นี้เป็น ${newStatus} ใช่หรือไม่?`)) return;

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
                {/* 🟢 [เพิ่มใหม่] Badge แสดงสถานะ */}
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
            
            {/* 🟢 [เพิ่มใหม่] ปุ่มกดเปลี่ยนสถานะ */}
            {data?.machine && (
               <button
                 type="button"
                 onClick={handleToggleStatus}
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
              machineId={Number(machineId)}
              slot={selectedSlot}
              onSaved={load}
            />
          )}
          
          {!loading && !error && !managingSlots && selectedSlot && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-800">
                ช่องที่ {selectedSlot.slot_number}
              </h3>
              <p className="mt-1 text-slate-600">
                สินค้า: {selectedSlot.product?.name ?? 'ไม่มีสินค้า'}
              </p>
              <p className="text-slate-600">
                คงเหลือ: {selectedSlot.stock_quantity ?? 0} ชิ้น
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}