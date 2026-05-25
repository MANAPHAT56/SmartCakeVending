import { useCallback, useEffect, useState } from 'react';
import { fetchMachineSlots } from '../api/adminApi';
import SlotEditForm from './SlotEditForm';

export default function AdminDashboard({ machineId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSlotNumber, setSelectedSlotNumber] = useState(1);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchMachineSlots(machineId);
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [machineId]);

  useEffect(() => {
    load();
  }, [load]);

  const selectedSlot = data?.slots?.find((slot) => slot.slot_number === selectedSlotNumber);

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white px-6 py-5">
        <h1 className="text-2xl font-bold text-slate-900">Vending Admin CMS</h1>
        <p className="text-slate-600">
          {data?.machine?.name ?? '—'} · {data?.machine?.location ?? '—'}
        </p>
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
              <button type="button" onClick={load} className="ml-3 underline">
                ลองใหม่
              </button>
            </div>
          )}
          {!loading && !error && selectedSlot && (
            <SlotEditForm
              key={`slot-${selectedSlot.slot_number}-${selectedSlot.product?.id ?? 'empty'}`}
              machineId={machineId}
              slot={selectedSlot}
              onSaved={load}
            />
          )}
        </section>
      </main>
    </div>
  );
}
