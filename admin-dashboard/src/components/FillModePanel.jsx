import { useMemo, useState, useEffect, useCallback } from 'react';
import { CheckCircle2, DoorOpen, Loader2, X } from 'lucide-react';
import { openSlotApi, openSlotsApi, fetchMachineSlots } from '../api/adminApi';
import { useMachineStream } from '../hooks/useMachineStream';

const SLOT_COUNT = 12;

export default function FillModePanel({ machineUuid }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedSlots, setSelectedSlots] = useState(() => new Set());
  const [confirmAllOpen, setConfirmAllOpen] = useState(false);

  const [data, setData] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(true);

  const loadSlots = useCallback(async () => {
    try {
      setLoadingSlots(true);
      const result = await fetchMachineSlots(machineUuid);
      setData(result);
    } catch (err) {
      console.error('Failed to load slots:', err);
    } finally {
      setLoadingSlots(false);
    }
  }, [machineUuid]);

  useEffect(() => {
    loadSlots();
  }, [loadSlots]);

  useMachineStream(machineUuid, (event) => {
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

  const selectedList = useMemo(
    () => Array.from(selectedSlots).sort((a, b) => a - b),
    [selectedSlots],
  );

  const showSuccess = (message) => {
    setSuccessMessage(message);
    window.setTimeout(() => setSuccessMessage(''), 4000);
  };

  const toggleSlot = (slotNumber) => {
    if (!selectMode) return;
    setSelectedSlots((current) => {
      const next = new Set(current);
      if (next.has(slotNumber)) next.delete(slotNumber);
      else next.add(slotNumber);
      return next;
    });
  };

  const openSlots = async (slotNumbers) => {
    try {
      setBusy(true);
      setError(null);
      const uniqueSlots = Array.from(new Set(slotNumbers)).sort((a, b) => a - b);

      if (uniqueSlots.length === 1) {
        await openSlotApi(machineUuid, uniqueSlots[0]);
      } else if (uniqueSlots.length > 1) {
        await openSlotsApi(machineUuid, uniqueSlots);
      }

      setSelectedSlots(new Set());
      setSelectMode(false);
      setConfirmAllOpen(false);
      showSuccess(`ส่งคำสั่งเปิด ${uniqueSlots.length} ช่องแล้ว`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button type="button" onClick={() => setError(null)} className="ml-3 font-semibold underline">
            ปิด
          </button>
        </div>
      )}

      {successMessage && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 size={18} />
          {successMessage}
        </div>
      )}

      <div className="rounded-lg border border-cb-secondary/70 bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-cb-ink">เปิดช่องจ่ายสินค้า</h3>
            {selectMode ? (
              <p className="mt-1 text-sm text-cb-ink-soft">จิ้มช่องที่ต้องการเปิด (เลือกได้หลายช่อง)</p>
            ) : (
              <p className="mt-1 text-sm text-cb-ink-soft">ดูสถานะสินค้าและกดเลือกเปิดช่อง</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectMode((v) => !v);
                setSelectedSlots(new Set());
              }}
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-cb-secondary bg-white px-4 py-2 text-sm font-semibold text-cb-ink transition hover:bg-cb-bg-soft disabled:opacity-50"
            >
              {selectMode ? <X size={16} /> : <DoorOpen size={16} />}
              {selectMode ? 'ยกเลิก' : 'เลือกเปิดช่อง'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmAllOpen(true)}
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
            >
              <DoorOpen size={16} />
              เปิดช่องทั้งหมด
            </button>
          </div>
        </div>

        <div className="mt-6">
          {loadingSlots ? (
            <p className="text-sm text-cb-ink-soft">กำลังโหลดข้อมูลช่อง...</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: SLOT_COUNT }, (_, i) => i + 1).map((slotNumber) => {
                const selected = selectedSlots.has(slotNumber);
                const slot = data?.slots?.find((s) => s.slot_number === slotNumber);
                const isRegistered = Boolean(slot?.product);
                const stock = slot?.stock_quantity ?? 0;
                const outOfStock = isRegistered && stock <= 0;
                
                return (
                  <button
                    key={slotNumber}
                    type="button"
                    onClick={() => toggleSlot(slotNumber)}
                    disabled={busy || !selectMode}
                    className={`relative flex flex-col items-start justify-between rounded-lg border p-3 text-left transition disabled:opacity-80 ${
                      selected
                        ? 'border-indigo-500 bg-indigo-600 text-white ring-2 ring-indigo-200'
                        : selectMode
                        ? 'border-cb-secondary/70 bg-white text-cb-ink hover:border-indigo-300 hover:bg-indigo-50 cursor-pointer'
                        : 'border-cb-secondary/70 bg-white text-cb-ink cursor-default'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-sm font-bold">ช่อง {slotNumber}</span>
                      {outOfStock && (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          selected ? 'bg-red-500 text-white' : 'bg-red-100 text-red-700'
                        }`}>
                          ของหมด
                        </span>
                      )}
                    </div>
                    
                    <div className="mt-2 w-full">
                      {isRegistered ? (
                        <>
                          <div className={`text-xs truncate font-medium ${selected ? 'text-indigo-100' : 'text-cb-ink'}`}>
                            {slot.product.name}
                          </div>
                          <div className={`text-xs mt-0.5 ${selected ? 'text-indigo-200' : 'text-cb-ink-soft'}`}>
                            คงเหลือ {stock} ชิ้น
                          </div>
                        </>
                      ) : (
                        <div className={`text-xs italic ${selected ? 'text-indigo-200' : 'text-cb-ink-faint'}`}>
                          ยังไม่ลงทะเบียน
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {selectMode && selectedList.length > 0 && (
          <div className="mt-6 flex flex-col gap-3 rounded-lg border border-indigo-100 bg-indigo-50 p-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium text-indigo-800">
              เลือกแล้ว: ช่อง {selectedList.join(', ')}
            </p>
            <button
              type="button"
              onClick={() => openSlots(selectedList)}
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
              ยืนยันเปิด {selectedList.length} ช่อง
            </button>
          </div>
        )}
      </div>

      {confirmAllOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm overflow-hidden rounded-lg bg-white shadow-2xl">
            <div className="p-6">
              <h3 className="text-lg font-bold text-cb-ink">ยืนยันเปิดทั้งหมด?</h3>
              <p className="mt-2 text-sm leading-relaxed text-cb-ink-soft">
                ระบบจะส่งคำสั่งเปิดช่องจ่ายทั้งหมด {SLOT_COUNT} ช่อง เรียงทีละช่อง
              </p>
            </div>
            <div className="flex gap-3 bg-cb-bg-soft px-6 py-4">
              <button
                type="button"
                onClick={() => setConfirmAllOpen(false)}
                className="flex-1 rounded-lg border-2 border-cb-secondary bg-white py-2.5 text-sm font-medium text-cb-ink transition hover:bg-cb-bg-soft"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => openSlots(Array.from({ length: SLOT_COUNT }, (_, i) => i + 1))}
                disabled={busy}
                className="flex-1 rounded-lg bg-teal-600 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
              >
                {busy ? <Loader2 size={16} className="animate-spin inline mr-1" /> : null}
                ยืนยัน
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
