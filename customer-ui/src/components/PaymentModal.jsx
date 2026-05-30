/**
 * PaymentModal.jsx — mobile-first responsive
 *
 * Pattern:
 *   phone  (<600px)   → bottom sheet (slide up จากล่าง, เต็มความกว้าง)
 *   tablet+ (≥600px)  → centered modal (max-width 520px)
 *
 * Bottom sheet บนมือถือเป็น pattern ที่ผู้ใช้คุ้นเคยที่สุด (iOS/Android native)
 * ไม่ต้องยื่นนิ้วขึ้นไปกลางจอเพื่อปิด
 *
 * - Handle bar บน bottom sheet เพื่อ affordance swipe
 * - QR ขนาดพอดีแต่ละ breakpoint ด้วย clamp
 * - Safe area bottom สำหรับ iPhone home indicator
 */
import { useEffect, useState } from 'react';
import { createCheckout } from '../api/client';
import { usePaymentWebSocket } from '../hooks/usePaymentWebSocket';

/* ── Shared token styles ── */
const GRAD_TEXT = {
  background: 'linear-gradient(90deg,#ff82c8,#d060e8)',
  WebkitBackgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
  backgroundClip: 'text',
};

/* ── Success Screen ── */
function SuccessScreen({ slot, onClose }) {
  return (
    <>
      <style>{MODAL_STYLES}</style>
      <div className="kc-overlay" onClick={onClose}>
        <div className="kc-sheet kc-sheet--success" onClick={e => e.stopPropagation()}>
          {/* Handle bar (mobile) */}
          <div className="kc-handle" aria-hidden />

          <div className="kc-success-content">
            <div className="kc-success-icon">🎉</div>

            <h2 style={{ ...GRAD_TEXT, fontSize: 'clamp(22px, 5vw, 36px)', fontWeight: 900 }}>
              ชำระเงินสำเร็จ!
            </h2>

            <p style={{ fontSize: 'clamp(14px, 3.5vw, 18px)', fontWeight: 800, color: 'rgba(255,200,230,0.9)' }}>
              🚪 ประตูกำลังเปิด...
            </p>
            <p style={{ fontSize: 'clamp(12px, 3vw, 15px)', fontWeight: 700, color: 'rgba(200,140,180,0.65)' }}>
              ช่อง #{slot.slot_number} · รับสินค้าได้เลย 🛍️
            </p>

            {/* Bouncing dots */}
            <div className="kc-bounce-dots">
              {['#ff82c8','#d060e8','#ff5ca8','#c030c0'].map((c, i) => (
                <span key={i} className="kc-dot" style={{ background: c, animationDelay: `${i*0.18}s`, boxShadow: `0 0 8px ${c}88` }} />
              ))}
            </div>

            <button type="button" className="kc-primary-btn" onClick={onClose}>✨ ปิด</button>
          </div>
        </div>
      </div>
    </>
  );
}

/* ── Main Modal ── */
export default function PaymentModal({ slot, machineId, onClose, onPaymentSuccess }) {
  const [checkout, setCheckout] = useState(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [success, setSuccess]   = useState(false);

  const { paymentStatus, connectionError } = usePaymentWebSocket(
    checkout?.transaction_id,
    Boolean(checkout?.transaction_id) && !success,
  );

  useEffect(() => {
    let cancelled = false;
    async function startCheckout() {
      try {
        setLoading(true); setError(null);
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
    if (paymentStatus === 'SUCCEEDED') { setSuccess(true); onPaymentSuccess?.(); }
    if (paymentStatus === 'FAILED' || paymentStatus === 'CANCELLED') {
      setError('การชำระเงินไม่สำเร็จ กรุณาลองใหม่');
    }
  }, [paymentStatus, onPaymentSuccess]);

  const qrUrl = checkout?.promptpay?.image_url_png ?? checkout?.promptpay?.image_url_svg;

  if (success) return <SuccessScreen slot={slot} onClose={onClose} />;

  return (
    <>
      <style>{MODAL_STYLES}</style>
      <div className="kc-overlay" onClick={onClose}>
        <div className="kc-sheet" onClick={e => e.stopPropagation()}>

          {/* Handle bar — ใช้สำหรับ affordance บนมือถือ */}
          <div className="kc-handle" aria-hidden />

          {/* Header */}
          <div className="kc-modal-header">
            <div>
              <h2 className="kc-modal-title">📱 สแกนจ่าย PromptPay</h2>
              <p className="kc-modal-subtitle">ช่อง #{slot.slot_number} · {slot.product?.name}</p>
            </div>
            <button type="button" className="kc-close-btn" onClick={onClose} aria-label="ปิด">✕</button>
          </div>

          {/* Divider */}
          <div className="kc-divider" />

          {/* ── CONTENT STATES ── */}

          {/* Loading */}
          {loading && (
            <div className="kc-modal-state">
              <span style={{ fontSize: 'clamp(40px, 10vw, 64px)', display: 'inline-block', animation: 'kcSpin 1.5s linear infinite' }}>🌸</span>
              <p style={{ fontSize: 'clamp(13px, 3vw, 17px)', fontWeight: 800, color: 'rgba(255,180,220,0.8)' }}>กำลังสร้าง QR Code...</p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="kc-error-box">
              <p style={{ fontSize: 'clamp(13px, 3vw, 16px)', fontWeight: 800, color: '#ff8888' }}>⚠️ {error}</p>
            </div>
          )}

          {/* QR Content */}
          {!loading && !error && checkout && (
            <div className="kc-qr-section">

              {/* Amount pill */}
              <div className="kc-amount-pill">
                <p className="kc-amount-label">ยอดชำระ</p>
                <p className="kc-amount-value" style={GRAD_TEXT}>฿{checkout.amount?.toFixed(0)}</p>
              </div>

              {/* QR code */}
              {qrUrl ? (
                <div className="kc-qr-frame">
                  <img
                    src={qrUrl}
                    alt="PromptPay QR Code"
                    className="kc-qr-img"
                  />
                </div>
              ) : (
                <div className="kc-qr-missing">
                  <p style={{ fontSize: 'clamp(13px, 3vw, 16px)', fontWeight: 800, color: 'rgba(255,180,60,0.9)' }}>
                    ⚠️ ไม่พบ QR image<br/>
                    <span style={{ fontSize: '0.85em', opacity: 0.7 }}>กรุณาติดต่อเจ้าหน้าที่</span>
                  </p>
                </div>
              )}

              {/* WebSocket status */}
              <div className={`kc-ws-status ${connectionError ? 'kc-ws-status--error' : 'kc-ws-status--ok'}`}>
                {connectionError ? (
                  <p style={{ fontSize: 'clamp(11px, 2.8vw, 14px)', fontWeight: 800, color: '#ff8888' }}>⚠️ {connectionError}</p>
                ) : (
                  <>
                    <span className="kc-ws-dot" />
                    <p style={{ fontSize: 'clamp(11px, 2.8vw, 14px)', fontWeight: 700, color: 'rgba(80,220,140,0.85)' }}>
                      รอการยืนยัน · สแกนแล้วรอประตูเปิดอัตโนมัติ
                    </p>
                  </>
                )}
              </div>

              <p className="kc-hint">🐻 แตะนอก popup เพื่อปิด</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/* ── All styles in one place ── */
const MODAL_STYLES = `
  @keyframes kcSpin    { to { transform: rotate(360deg); } }
  @keyframes kcPulse   { 0%,100%{opacity:1} 50%{opacity:0.3} }
  @keyframes kcBounce  { from{transform:translateY(0)} to{transform:translateY(-10px)} }
  @keyframes kcSlideUp { from{transform:translateY(100%); opacity:0} to{transform:translateY(0); opacity:1} }
  @keyframes kcFadeIn  { from{opacity:0} to{opacity:1} }
  @keyframes kcScaleIn { from{transform:scale(0.92) translateY(8px); opacity:0} to{transform:scale(1) translateY(0); opacity:1} }

  /* ── Overlay ── */
  .kc-overlay {
    position: fixed; inset: 0; z-index: 50;
    display: flex; align-items: flex-end; justify-content: center;
    background: rgba(8,2,16,0.7);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    animation: kcFadeIn 0.2s ease;
    /* safe area */
    padding-bottom: env(safe-area-inset-bottom);
  }
  /* tablet+: center ไม่ใช่ bottom */
  @media (min-width: 600px) {
    .kc-overlay {
      align-items: center;
      padding: 24px;
      padding-bottom: 24px; /* override env */
    }
  }

  /* ── Sheet ── */
  .kc-sheet {
    width: 100%;
    max-width: 100%;
    max-height: calc(92dvh - env(safe-area-inset-bottom));
    overflow-y: auto;
    overflow-x: hidden;
    background: linear-gradient(170deg, #1e0635 0%, #2a083a 100%);
    border: 1.5px solid rgba(255,140,210,0.2);

    /* mobile: bottom sheet corners ด้านบนเท่านั้น */
    border-radius: 24px 24px 0 0;
    border-bottom: none;

    padding: 0 20px 20px;
    /* extra bottom padding = home indicator */
    padding-bottom: calc(20px + env(safe-area-inset-bottom));

    box-shadow: 0 -8px 40px rgba(180,40,140,0.35), 0 -1px 0 rgba(255,140,210,0.1);
    display: flex;
    flex-direction: column;
    gap: 16px;
    font-family: 'Nunito', sans-serif;
    animation: kcSlideUp 0.28s cubic-bezier(0.34,1.56,0.64,1);

    scrollbar-width: thin;
    scrollbar-color: rgba(255,130,200,0.2) transparent;
  }
  /* tablet+: centered modal */
  @media (min-width: 600px) {
    .kc-sheet {
      max-width: 500px;
      max-height: min(85vh, calc(100dvh - 48px));
      border-radius: 24px;
      border: 1.5px solid rgba(255,140,210,0.25);
      border-bottom: 1.5px solid rgba(255,140,210,0.25);
      padding: 28px;
      padding-bottom: 28px;
      box-shadow: 0 32px 80px rgba(180,40,140,0.4), 0 0 0 1px rgba(255,140,210,0.06);
      animation: kcScaleIn 0.24s cubic-bezier(0.34,1.56,0.64,1);
    }
  }

  /* Success variant */
  .kc-sheet--success {
    align-items: center;
    text-align: center;
  }
  @media (min-width: 600px) {
    .kc-sheet--success { max-width: 420px; }
  }

  /* ── Handle bar (mobile only) ── */
  .kc-handle {
    width: 40px; height: 4px;
    background: rgba(255,140,210,0.3);
    border-radius: 2px;
    margin: 12px auto 0;
    flex-shrink: 0;
  }
  @media (min-width: 600px) { .kc-handle { display: none; } }

  /* ── Modal header ── */
  .kc-modal-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }
  .kc-modal-title {
    background: linear-gradient(90deg,#ff82c8,#d060e8);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    font-size: clamp(16px, 4vw, 22px);
    font-weight: 900;
    margin-bottom: 4px;
  }
  .kc-modal-subtitle {
    font-size: clamp(11px, 2.5vw, 14px);
    font-weight: 700;
    color: rgba(200,140,180,0.6);
  }
  .kc-close-btn {
    flex-shrink: 0;
    appearance: none;
    background: rgba(255,255,255,0.06);
    border: 1.5px solid rgba(255,140,210,0.2);
    border-radius: 10px;
    color: rgba(255,180,220,0.75);
    font-family: 'Nunito', sans-serif;
    font-weight: 800;
    font-size: 15px;
    width: 44px; height: 44px;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer;
    touch-action: manipulation;
  }
  .kc-close-btn:active { background: rgba(255,255,255,0.12); transform: scale(0.92); }

  /* ── Divider ── */
  .kc-divider {
    height: 1px; flex-shrink: 0;
    background: linear-gradient(90deg, transparent, rgba(255,140,210,0.25), transparent);
  }

  /* ── State (loading) ── */
  .kc-modal-state {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 14px; padding: 32px 0;
  }

  /* ── Error box ── */
  .kc-error-box {
    background: rgba(200,40,80,0.1);
    border: 1.5px solid rgba(200,60,80,0.35);
    border-radius: 14px;
    padding: 16px 20px;
    text-align: center;
  }

  /* ── QR section ── */
  .kc-qr-section {
    display: flex; flex-direction: column; align-items: center;
    gap: clamp(12px, 3vw, 18px);
  }

  /* Amount pill */
  .kc-amount-pill {
    background: linear-gradient(135deg, rgba(255,92,168,0.12), rgba(192,48,192,0.12));
    border: 1.5px solid rgba(255,140,210,0.25);
    border-radius: 16px;
    padding: 10px 32px;
    text-align: center;
  }
  .kc-amount-label {
    font-size: clamp(10px, 2.2vw, 13px);
    font-weight: 700;
    color: rgba(200,140,180,0.55);
    margin-bottom: 2px;
  }
  .kc-amount-value {
    font-size: clamp(28px, 7vw, 44px);
    font-weight: 900;
    line-height: 1;
  }

  /* QR frame */
  .kc-qr-frame {
    background: white;
    border-radius: clamp(12px, 3vw, 20px);
    padding: clamp(10px, 2.5vw, 16px);
    box-shadow: 0 0 0 1.5px rgba(255,140,210,0.25), 0 10px 32px rgba(180,40,140,0.2);
  }
  .kc-qr-img {
    /* phone: ~70% ของ sheet width หรือสูงสุด 260px
       tablet+: max 300px */
    width: clamp(180px, 70vw, 260px);
    height: clamp(180px, 70vw, 260px);
    display: block;
    border-radius: clamp(6px, 1.5vw, 12px);
  }
  @media (min-width: 600px) {
    .kc-qr-img {
      width: clamp(220px, 40vw, 300px);
      height: clamp(220px, 40vw, 300px);
    }
  }

  /* QR missing */
  .kc-qr-missing {
    background: rgba(255,160,40,0.07);
    border: 1.5px solid rgba(255,160,40,0.25);
    border-radius: 14px;
    padding: 18px 24px;
    text-align: center;
    width: 100%;
  }

  /* WebSocket status */
  .kc-ws-status {
    width: 100%;
    border-radius: 12px;
    padding: 10px 16px;
    display: flex; align-items: center; justify-content: center; gap: 10px;
    border: 1.5px solid;
  }
  .kc-ws-status--ok    { background: rgba(40,180,100,0.07);  border-color: rgba(40,180,100,0.25); }
  .kc-ws-status--error { background: rgba(200,40,80,0.08);   border-color: rgba(200,60,80,0.25); }
  .kc-ws-dot {
    width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0;
    background: #50dc8c; box-shadow: 0 0 8px #50dc8c;
    animation: kcPulse 1.5s infinite;
  }

  .kc-hint {
    font-size: clamp(10px, 2.2vw, 12px);
    font-weight: 700;
    color: rgba(180,120,160,0.45);
  }

  /* ── Success content ── */
  .kc-success-content {
    display: flex; flex-direction: column; align-items: center;
    gap: clamp(10px, 2.5vw, 16px);
    padding: 8px 0 4px;
  }
  .kc-success-icon {
    width: clamp(64px, 16vw, 96px);
    height: clamp(64px, 16vw, 96px);
    border-radius: 50%;
    background: radial-gradient(circle, rgba(80,220,140,0.18) 0%, transparent 70%);
    border: 2px solid rgba(80,220,140,0.35);
    display: flex; align-items: center; justify-content: center;
    font-size: clamp(32px, 8vw, 48px);
  }
  .kc-bounce-dots {
    display: flex; gap: 10px; align-items: center;
  }
  .kc-dot {
    display: inline-block;
    width: clamp(8px, 2vw, 13px);
    height: clamp(8px, 2vw, 13px);
    border-radius: 50%;
    animation: kcBounce 0.9s infinite alternate;
  }

  /* ── Primary button ── */
  .kc-primary-btn {
    appearance: none;
    background: linear-gradient(135deg, #ff5ca8, #c030c0);
    color: white;
    border: none;
    border-radius: 16px;
    font-family: 'Nunito', sans-serif;
    font-weight: 900;
    font-size: clamp(15px, 3.5vw, 18px);
    padding: 14px 48px;
    cursor: pointer;
    box-shadow: 0 8px 24px rgba(200,50,180,0.4);
    min-height: 52px;
    width: 100%;
    touch-action: manipulation;
    transition: transform 0.1s ease;
  }
  .kc-primary-btn:active { transform: scale(0.97); }
`;