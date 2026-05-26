import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchMachineSlots } from '../api/adminApi';
import SlotEditForm from './SlotEditForm';

export default function MachineDashboard() {
  const { machineId } = useParams();                    // รับจาก URL
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSlotNumber, setSelectedSlotNumber] = useState(1);
  const [managingSlots, setManagingSlots] = useState(false); // toggle จัดการสินค้า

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

  const selectedSlot = data?.slots?.find((s) => s.slot_number === selectedSlotNumber);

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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {data?.machine?.name ?? '—'}
            </h1>
            <p className="text-slate-600">{data?.machine?.location ?? '—'}</p>
          </div>
          {/* ปุ่มจัดการสินค้า */}
          <button
            type="button"
            onClick={() => setManagingSlots((v) => !v)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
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
          {/* แสดง SlotEditForm เฉพาะเมื่อกด "จัดการสินค้า" */}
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