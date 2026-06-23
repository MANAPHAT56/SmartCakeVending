import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock3, DoorOpen, Loader2, PackageCheck, PackageX, X } from 'lucide-react';
import {
  endFillModeApi,
  fetchFillModeStatus,
  openSlotApi,
  openSlotsApi,
  startFillModeApi,
} from '../api/adminApi';
import { useMachineStream } from '../hooks/useMachineStream';

const SLOT_COUNT = 12;
const STATUS_SYNC_INTERVAL_MS = 15 * 1000;
const OPEN_SLOT_COMMAND_DELAY_MS = 3500;

function formatTimer(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function normalizeSlots(slots = []) {
  const byNumber = new Map(slots.map((slot) => [slot.slot_number, slot]));
  return Array.from({ length: SLOT_COUNT }, (_, index) => {
    const slotNumber = index + 1;
    return byNumber.get(slotNumber) ?? {
      id: null,
      slot_number: slotNumber,
      stock_quantity: 0,
      is_empty: true,
      door_open: false,
      product: null,
    };
  });
}

function remainingMsFromStatus(status) {
  if (!status?.active) return 0;

  const expiresAtMs = Number(status.expiresAtMs);
  const serverTimeMs = Number(status.serverTimeMs);
  if (Number.isFinite(expiresAtMs) && Number.isFinite(serverTimeMs)) {
    return Math.max(0, expiresAtMs - serverTimeMs);
  }

  return Math.max(0, Number(status.ttlSeconds) || 0) * 1000;
}

function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export default function FillModePanel({ machineUuid }) {
  const [active, setActive] = useState(false);
  const [ttlSeconds, setTtlSeconds] = useState(0);
  const [fillModeDeadlineMs, setFillModeDeadlineMs] = useState(null);
  const [slots, setSlots] = useState(() => normalizeSlots());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedSlots, setSelectedSlots] = useState(() => new Set());
  const [confirmAllOpen, setConfirmAllOpen] = useState(false);

  const applyFillModeStatus = useCallback((status, { updateSlots = true } = {}) => {
    const remainingMs = remainingMsFromStatus(status);
    const nextActive = Boolean(status.active) && remainingMs > 0;

    setActive(nextActive);
    setTtlSeconds(Math.ceil(remainingMs / 1000));
    setFillModeDeadlineMs(nextActive ? Date.now() + remainingMs : null);
    if (!nextActive) {
      setSelectMode(false);
      setSelectedSlots(new Set());
      setConfirmAllOpen(false);
    }

    if (updateSlots) {
      setSlots(normalizeSlots(status.slots ?? []));
    }
  }, []);

  const loadStatus = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      setError(null);
      const status = await fetchFillModeStatus(machineUuid);
      applyFillModeStatus(status);
    } catch (err) {
      setError(err.message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [applyFillModeStatus, machineUuid]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    if (!active || !fillModeDeadlineMs) return undefined;
    const timer = window.setInterval(() => {
      const remainingSeconds = Math.max(0, Math.ceil((fillModeDeadlineMs - Date.now()) / 1000));
      setTtlSeconds(remainingSeconds);
      if (remainingSeconds <= 0) {
        setActive(false);
        setFillModeDeadlineMs(null);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [active, fillModeDeadlineMs]);

  useEffect(() => {
    if (!active) return undefined;
    const timer = window.setInterval(() => {
      loadStatus({ silent: true });
    }, STATUS_SYNC_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [active, loadStatus]);

  useMachineStream(machineUuid, (event) => {
    if (event.type !== 'fill_mode_update') return;

    if (event.slots) {
      setSlots(normalizeSlots(event.slots));
    }

    if (typeof event.ttlSeconds === 'number') {
      applyFillModeStatus(event, { updateSlots: false });
    }

    if (event.active === false || event.action === 'FILLING_END') {
      setActive(false);
      setTtlSeconds(0);
      setFillModeDeadlineMs(null);
      setSelectMode(false);
      setSelectedSlots(new Set());
      setSuccessMessage('โหมดเติมของสิ้นสุดแล้ว');
      window.setTimeout(() => setSuccessMessage(''), 3500);
      return;
    }

    if (event.active === true || event.operationalState === 'DOOR_OPEN_FILL_SLOT') {
      applyFillModeStatus(event, { updateSlots: false });
    }
  });

  const selectedList = useMemo(
    () => Array.from(selectedSlots).sort((a, b) => a - b),
    [selectedSlots],
  );

  const timerDanger = active && ttlSeconds < 5 * 60;

  const showSuccess = (message) => {
    setSuccessMessage(message);
    window.setTimeout(() => setSuccessMessage(''), 4000);
  };

  const handleStart = async () => {
    try {
      setBusy(true);
      setError(null);
      const status = await startFillModeApi(machineUuid);
      applyFillModeStatus(status, { updateSlots: false });
      await loadStatus();
      showSuccess('เริ่มโหมดเติมของแล้ว');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleEnd = async () => {
    try {
      setBusy(true);
      setError(null);
      await endFillModeApi(machineUuid);
      setActive(false);
      setTtlSeconds(0);
      setFillModeDeadlineMs(null);
      setSelectMode(false);
      setSelectedSlots(new Set());
      showSuccess('เติมของสำเร็จ');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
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
      const uniqueSlotNumbers = Array.from(new Set(slotNumbers)).sort((a, b) => a - b);
      
      if (uniqueSlotNumbers.length === 1) {
        await openSlotApi(machineUuid, uniqueSlotNumbers[0]);
      } else if (uniqueSlotNumbers.length > 1) {
        await openSlotsApi(machineUuid, uniqueSlotNumbers);
      }

      setSelectedSlots(new Set());
      setSelectMode(false);
      setConfirmAllOpen(false);
      showSuccess(`ส่งคำสั่งเปิด ${uniqueSlotNumbers.length} ช่องแล้ว`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-lg border border-cb-secondary/70 bg-white p-6 text-sm text-cb-ink-soft">
        กำลังโหลดโหมดเติมของ...
      </div>
    );
  }

  return (
    <section className="space-y-5">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button type="button" onClick={loadStatus} className="ml-3 font-semibold underline">ลองใหม่</button>
        </div>
      )}

      {successMessage && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 size={18} />
          {successMessage}
        </div>
      )}

      {!active ? (
        <div className="flex min-h-[360px] items-center justify-center rounded-lg border border-cb-secondary/70 bg-white p-8">
          <button
            type="button"
            onClick={handleStart}
            disabled={busy}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? <Loader2 size={18} className="animate-spin" /> : <PackageCheck size={18} />}
            เติมของ
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-lg border border-cb-secondary/70 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-cb-ink">เติมของ</h2>
              <p className="text-sm text-cb-ink-soft">ตรวจสถานะประตูจาก ESP32 แบบเรียลไทม์</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${timerDanger ? 'border-red-200 bg-red-50 text-red-700' : 'border-cb-secondary bg-cb-bg-soft text-cb-ink'}`}>
                <Clock3 size={16} />
                {formatTimer(ttlSeconds)}
              </span>
              <button
                type="button"
                onClick={handleEnd}
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                เติมของสำเร็จ
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {slots.map((slot) => {
              const selected = selectedSlots.has(slot.slot_number);
              const hasStock = !slot.is_empty && (slot.stock_quantity ?? 0) > 0;
              return (
                <button
                  key={slot.slot_number}
                  type="button"
                  onClick={() => toggleSlot(slot.slot_number)}
                  disabled={!selectMode || busy}
                  className={`min-h-40 rounded-lg border bg-white p-4 text-left transition disabled:cursor-default ${selected ? 'border-indigo-500 ring-2 ring-indigo-100' : 'border-cb-secondary/70'} ${selectMode ? 'hover:border-indigo-300 hover:bg-indigo-50/40' : ''}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium uppercase text-cb-ink-faint">ช่อง</p>
                      <p className="text-2xl font-bold text-cb-ink">{slot.slot_number}</p>
                    </div>
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-semibold ${slot.door_open ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
                      <DoorOpen size={14} />
                      {slot.door_open ? 'ประตูเปิดอยู่' : 'ปิด'}
                    </span>
                  </div>

                  <p className="mt-3 line-clamp-2 min-h-10 text-sm font-semibold text-cb-ink">
                    {slot.product?.name ?? 'ยังไม่ลงทะเบียนสินค้า'}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-semibold ${hasStock ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700'}`}>
                      {hasStock ? <PackageCheck size={14} /> : <PackageX size={14} />}
                      {hasStock ? 'มีสินค้า' : 'สินค้าหมด'}
                    </span>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-600">
                      {slot.stock_quantity ?? 0} ชิ้น
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="border-t border-cb-secondary/70 pt-5">
            <div className="rounded-lg border border-cb-secondary/70 bg-white p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-base font-semibold text-cb-ink">ควบคุมช่องจ่ายเอง</h3>
                  {selectMode && (
                    <p className="mt-1 text-sm text-cb-ink-soft">โปรดจิ้มช่องที่จะเปิด (เลือกได้หลายช่อง)</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectMode((value) => !value);
                      setSelectedSlots(new Set());
                    }}
                    disabled={busy}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-cb-secondary bg-white px-4 py-2 text-sm font-semibold text-cb-ink transition hover:bg-cb-bg-soft disabled:opacity-50"
                  >
                    {selectMode ? <X size={16} /> : <DoorOpen size={16} />}
                    เปิดช่องจ่ายทีเดียว
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAllOpen(true)}
                    disabled={busy}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
                  >
                    <DoorOpen size={16} />
                    เปิดช่องจ่ายทั้งหมด
                  </button>
                </div>
              </div>

              {selectMode && selectedList.length > 0 && (
                <div className="mt-4 flex flex-col gap-3 rounded-lg border border-indigo-100 bg-indigo-50 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm font-medium text-indigo-800">
                    เลือกแล้ว: {selectedList.join(', ')}
                  </p>
                  <button
                    type="button"
                    onClick={() => openSlots(selectedList)}
                    disabled={busy}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {busy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                    ยืนยันเปิด
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {confirmAllOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm overflow-hidden rounded-lg bg-white shadow-2xl">
            <div className="p-6">
              <h3 className="text-lg font-bold text-cb-ink">ยืนยันกดเปิดทั้งหมด?</h3>
              <p className="mt-2 text-sm leading-relaxed text-cb-ink-soft">
                ระบบจะส่งคำสั่งเปิดช่องจ่ายทั้งหมด 12 ช่องเรียงทีละช่อง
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
                onClick={() => openSlots(Array.from({ length: SLOT_COUNT }, (_, index) => index + 1))}
                disabled={busy}
                className="flex-1 rounded-lg bg-teal-600 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
              >
                ยืนยัน
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
