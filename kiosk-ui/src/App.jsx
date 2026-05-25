import { useState } from 'react';
import ProductGrid from './components/ProductGrid';
import PaymentModal from './components/PaymentModal';
import { useMachineSlots } from './hooks/useMachineSlots';

const MACHINE_ID = Number.parseInt(import.meta.env.VITE_MACHINE_ID ?? '1', 10);

export default function App() {
  const { data, loading, error, reload } = useMachineSlots(MACHINE_ID);
  const [selectedSlot, setSelectedSlot] = useState(null);

  return (
    <div className="flex h-[100dvh] w-[100dvw] flex-col bg-gradient-to-b from-slate-950 to-slate-900 text-white">
      <header className="flex shrink-0 items-center justify-between px-8 py-5">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">
            {data?.machine?.name ?? 'Smart Vending'}
          </h1>
          <p className="mt-1 text-xl text-slate-400">
            {data?.machine?.location ?? 'เลือกสินค้าเพื่อชำระเงิน'}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {data?.machine && (
            <span
              className={`rounded-full px-4 py-2 text-lg font-medium ${
                data.machine.is_online ? 'bg-emerald-600' : 'bg-red-700'
              }`}
            >
              {data.machine.is_online ? 'ออนไลน์' : 'ออฟไลน์'}
            </span>
          )}
          <button
            type="button"
            onClick={reload}
            className="rounded-xl border border-slate-600 px-5 py-2 text-lg active:scale-95"
          >
            รีเฟรช
          </button>
        </div>
      </header>

      <main className="min-h-0 flex-1 px-8 pb-8">
        {loading && (
          <div className="flex h-full items-center justify-center text-3xl text-slate-300">
            กำลังโหลดสินค้า...
          </div>
        )}

        {error && (
          <div className="flex h-full flex-col items-center justify-center gap-4">
            <p className="text-2xl text-red-300">{error}</p>
            <button
              type="button"
              onClick={reload}
              className="rounded-xl bg-cyan-600 px-8 py-3 text-xl font-semibold"
            >
              ลองใหม่
            </button>
          </div>
        )}

        {!loading && !error && data?.slots && (
          <ProductGrid slots={data.slots} onSelectSlot={setSelectedSlot} />
        )}
      </main>

      {selectedSlot && (
        <PaymentModal
          slot={selectedSlot}
          machineId={MACHINE_ID}
          onClose={() => setSelectedSlot(null)}
          onPaymentSuccess={reload}
        />
      )}
    </div>
  );
}
