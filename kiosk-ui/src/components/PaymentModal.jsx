import { useEffect, useState } from 'react';
import { createCheckout } from '../api/client';
import { usePaymentWebSocket } from '../hooks/usePaymentWebSocket';

export default function PaymentModal({ slot, machineId, onClose, onPaymentSuccess }) {
  const [checkout, setCheckout] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const { paymentStatus, connectionError } = usePaymentWebSocket(
    checkout?.transaction_id,
    Boolean(checkout?.transaction_id) && !success,
  );

  useEffect(() => {
    let cancelled = false;

    async function startCheckout() {
      try {
        setLoading(true);
        setError(null);
        const result = await createCheckout(machineId, slot.slot_number);
        if (!cancelled) {
          setCheckout(result);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    startCheckout();
    return () => {
      cancelled = true;
    };
  }, [machineId, slot.slot_number]);

  useEffect(() => {
    if (paymentStatus === 'SUCCEEDED') {
      setSuccess(true);
      onPaymentSuccess?.();
    }

    if (paymentStatus === 'FAILED' || paymentStatus === 'CANCELLED') {
      setError('การชำระเงินไม่สำเร็จ กรุณาลองใหม่');
    }
  }, [paymentStatus, onPaymentSuccess]);

  const qrUrl = checkout?.promptpay?.image_url_png ?? checkout?.promptpay?.image_url_svg;

  if (success) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-8">
        <div className="flex w-full max-w-lg flex-col items-center rounded-3xl border-2 border-emerald-400 bg-emerald-950 p-12 text-center shadow-2xl">
          <span className="text-8xl">🚪</span>
          <h2 className="mt-6 text-4xl font-black text-emerald-100">Success!</h2>
          <p className="mt-3 text-2xl font-bold text-emerald-300">Door is opening</p>
          <p className="mt-4 text-xl text-emerald-200/80">ช่อง {slot.slot_number} · รับสินค้าได้เลย</p>
          <button
            type="button"
            onClick={onClose}
            className="mt-10 rounded-xl bg-emerald-500 px-10 py-4 text-xl font-bold text-emerald-950 active:scale-95"
          >
            ปิด
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-8">
      <div className="flex max-h-full w-full max-w-3xl flex-col rounded-3xl bg-slate-900 p-8 shadow-2xl">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-white">สแกนจ่ายด้วย PromptPay</h2>
            <p className="mt-2 text-xl text-slate-300">
              ช่อง {slot.slot_number} · {slot.product?.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-700 px-6 py-3 text-xl font-semibold text-white active:scale-95"
          >
            ปิด
          </button>
        </div>

        {loading && (
          <div className="flex flex-1 items-center justify-center py-24 text-2xl text-slate-300">
            กำลังสร้าง QR Code...
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-red-900/40 p-6 text-center text-xl text-red-200">
            {error}
          </div>
        )}

        {!loading && !error && checkout && (
          <div className="flex flex-col items-center gap-6">
            {qrUrl ? (
              <img
                src={qrUrl}
                alt="PromptPay QR Code"
                className="h-[min(52vh,520px)] w-[min(52vh,520px)] rounded-2xl bg-white p-4"
              />
            ) : (
              <div className="rounded-2xl bg-amber-900/30 p-6 text-center text-xl text-amber-100">
                ไม่พบ QR image จาก Stripe — ใช้ client_secret กับ Stripe.js แทนได้
              </div>
            )}

            <p className="text-3xl font-bold text-cyan-300">
              ยอดชำระ ฿{checkout.amount?.toFixed(0)}
            </p>
            <p className="text-lg text-slate-400">
              สแกน QR แล้วรอประตูเปิดอัตโนมัติเมื่อชำระสำเร็จ
            </p>
            {connectionError && (
              <p className="text-center text-lg text-red-300">{connectionError}</p>
            )}
            {!connectionError && (
              <p className="flex items-center gap-2 text-lg text-cyan-200/80">
                <span className="inline-block h-3 w-3 animate-pulse rounded-full bg-cyan-400" />
                รอการยืนยันจาก Stripe webhook...
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
