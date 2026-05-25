import { useEffect, useState } from 'react';
import { createCheckout } from '../api/client';
import { usePaymentWebSocket } from '../hooks/usePaymentWebSocket';

/* ── shared kawaii styles ── */
const K = {
  modalBg: {
    background: 'rgba(180,40,120,0.5)',
    backdropFilter: 'blur(8px)',
  },
  card: {
    background: 'linear-gradient(160deg,#fff5fb 0%,#fce8ff 100%)',
    border: '3px solid #ffb0dd',
    borderRadius: 32,
    boxShadow: '0 24px 80px rgba(200,50,150,0.35)',
    fontFamily: "'Nunito', sans-serif",
  },
  gradientText: {
    background: 'linear-gradient(90deg,#e8508a,#b84fcb)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  },
  pinkBtn: {
    background: 'linear-gradient(135deg,#ff5ca8,#c030c0)',
    color: 'white',
    border: 'none',
    borderRadius: 18,
    fontFamily: "'Nunito', sans-serif",
    fontWeight: 900,
    fontSize: 17,
    padding: '14px 32px',
    cursor: 'pointer',
    boxShadow: '0 6px 20px rgba(200,50,180,0.45)',
  },
  ghostBtn: {
    background: '#ffeaf6',
    color: '#c060a0',
    border: '2px solid #ffc0e0',
    borderRadius: 16,
    fontFamily: "'Nunito', sans-serif",
    fontWeight: 900,
    fontSize: 15,
    padding: '10px 24px',
    cursor: 'pointer',
  },
};

/* ── Success screen ── */
function SuccessScreen({ slot, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-8" style={K.modalBg}>
      <div className="flex w-full max-w-md flex-col items-center p-12 text-center" style={K.card}>
        <span style={{ fontSize: 80, lineHeight: 1, filter: 'drop-shadow(0 6px 12px rgba(200,80,160,0.3))' }}>
          🎉
        </span>
        <h2 style={{ ...K.gradientText, fontSize: 36, fontWeight: 900, marginTop: 20, marginBottom: 8 }}>
          ชำระเงินสำเร็จ!
        </h2>
        <p style={{ fontSize: 18, fontWeight: 800, color: '#c040a0', marginBottom: 6 }}>
          🚪 ประตูกำลังเปิด...
        </p>
        <p style={{ fontSize: 15, fontWeight: 700, color: '#cc88b0', marginBottom: 32 }}>
          ช่อง #{slot.slot_number} · รับสินค้าได้เลย 🛍️
        </p>

        {/* decorative dots */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 28 }}>
          {['#ff82c8','#b84fcb','#ff5ca8','#e8508a'].map((c, i) => (
            <div key={i} style={{ width: 10, height: 10, borderRadius: '50%', background: c, animation: `bounce 1s ${i*0.15}s infinite alternate` }} />
          ))}
        </div>

        <button type="button" onClick={onClose} style={K.pinkBtn}>
          ✨ ปิด
        </button>

        <style>{`@keyframes bounce{from{transform:translateY(0)}to{transform:translateY(-8px)}}`}</style>
      </div>
    </div>
  );
}

/* ── Main PaymentModal ── */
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
        if (!cancelled) setCheckout(result);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    startCheckout();
    return () => { cancelled = true; };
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
    return <SuccessScreen slot={slot} onClose={onClose} />;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6" style={K.modalBg}>
      <div className="flex w-full max-w-lg flex-col" style={{ ...K.card, padding: 28, maxHeight: '95vh', overflowY: 'auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 }}>
          <div>
            <h2 style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: 22, ...K.gradientText, marginBottom: 4 }}>
              📱 สแกนจ่าย PromptPay
            </h2>
            <p style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 700, fontSize: 14, color: '#cc88b0' }}>
              ช่อง #{slot.slot_number} · {slot.product?.name}
            </p>
          </div>
          <button type="button" onClick={onClose} style={K.ghostBtn}>
            ✕ ปิด
          </button>
        </div>

        {/* Divider */}
        <div style={{ height: 2, background: 'linear-gradient(90deg,#ffd6ef,#e8c0ff,#ffd6ef)', borderRadius: 2, marginBottom: 20 }} />

        {/* Loading */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <div style={{ fontSize: 48, marginBottom: 12, animation: 'spin 1.5s linear infinite', display: 'inline-block' }}>🌸</div>
            <p style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 800, fontSize: 16, color: '#c040a0' }}>
              กำลังสร้าง QR Code...
            </p>
            <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{ background: 'linear-gradient(135deg,#ffe8f0,#ffd6ee)', border: '2px solid #ffb0d8', borderRadius: 16, padding: '16px 20px', textAlign: 'center' }}>
            <p style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 800, fontSize: 15, color: '#d03070' }}>
              ⚠️ {error}
            </p>
          </div>
        )}

        {/* QR Content */}
        {!loading && !error && checkout && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>

            {/* Amount badge */}
            <div style={{
              background: 'linear-gradient(135deg,#ff5ca8,#c030c0)',
              borderRadius: 20,
              padding: '10px 32px',
              color: 'white',
              fontFamily: "'Nunito',sans-serif",
              fontWeight: 900,
              fontSize: 30,
              boxShadow: '0 6px 20px rgba(200,50,180,0.4)',
              letterSpacing: '0.5px',
            }}>
              ฿{checkout.amount?.toFixed(0)}
            </div>

            {/* QR image */}
            {qrUrl ? (
              <div style={{
                background: 'white',
                borderRadius: 24,
                padding: 12,
                border: '3px solid #ffc0e8',
                boxShadow: '0 8px 32px rgba(255,120,200,0.2)',
              }}>
                <img
                  src={qrUrl}
                  alt="PromptPay QR Code"
                  style={{ width: 'min(44vw,300px)', height: 'min(44vw,300px)', display: 'block', borderRadius: 12 }}
                />
              </div>
            ) : (
              <div style={{ background: '#fff8e8', border: '2px solid #ffd88a', borderRadius: 16, padding: '16px 20px', textAlign: 'center' }}>
                <p style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 800, fontSize: 14, color: '#c07020' }}>
                  ⚠️ ไม่พบ QR image — ใช้ client_secret กับ Stripe.js แทน
                </p>
              </div>
            )}

            {/* Status indicator */}
            <div style={{
              background: connectionError ? 'linear-gradient(135deg,#ffe8ee,#ffd6e8)' : 'linear-gradient(135deg,#eefff5,#d6f5e8)',
              border: `2px solid ${connectionError ? '#ffb0c8' : '#80e0b0'}`,
              borderRadius: 14,
              padding: '10px 20px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontFamily: "'Nunito',sans-serif",
              fontWeight: 800,
              fontSize: 13,
              color: connectionError ? '#c03060' : '#208060',
              width: '100%',
              justifyContent: 'center',
            }}>
              {connectionError ? (
                <>⚠️ {connectionError}</>
              ) : (
                <>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#40c890', display: 'inline-block', animation: 'pulse 1.5s infinite' }} />
                  รอการยืนยัน... สแกนแล้วรอประตูเปิดอัตโนมัติ
                </>
              )}
            </div>

            <p style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 700, fontSize: 12, color: '#cc88b0' }}>
              🐻 ขอบคุณที่ใช้บริการ Kawaii Cakes!
            </p>
          </div>
        )}
      </div>

      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}`}</style>
    </div>
  );
}