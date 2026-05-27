/**
 * PaymentModal.jsx — responsive fix
 *
 * การแก้:
 *  - QR ใช้ min(38vw, 38vh, 380px) ไม่แตกบน landscape
 *  - modal maxHeight: min(88vh, 100dvh - 32px) รองรับ dynamic viewport
 *  - padding บนมือถือลดลง
 *  - font clamp ใช้ min(vw,vh) เพื่อ landscape
 *
 * แก้เพิ่มเติมสำหรับ 480×800:
 *  - QR min เพิ่ม 180px → 200px และใช้ 42vw แทน 38vw
 *    เพื่อให้ portrait ได้ QR ใหญ่ขึ้น (200px vs 182px เดิม)
 *    ส่วน landscape ยังถูก min(42vw, 38vh) จำกัดตามเดิม
 */
import { useEffect, useState } from 'react';
import { createCheckout } from '../api/client';
import { usePaymentWebSocket } from '../hooks/usePaymentWebSocket';

const T = {
  overlay: {
    position: 'fixed', inset: 0, zIndex: 50,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: 'clamp(12px, 3vw, 40px)',
    background: 'rgba(10,2,18,0.75)',
    backdropFilter: 'blur(12px)',
  },
  card: {
    width: '100%',
    maxWidth: 'min(600px, 92vw)',
    /* ✅ ใช้ dvh รองรับ mobile browser chrome/safari bar */
    maxHeight: 'min(88vh, calc(100dvh - 32px))',
    overflowY: 'auto',
    overflowX: 'hidden',
    borderRadius: 'clamp(16px, 3vw, 36px)',
    background: 'linear-gradient(170deg, #1e0635 0%, #2a083a 100%)',
    border: '1.5px solid rgba(255,140,210,0.25)',
    boxShadow: '0 32px 100px rgba(180,40,140,0.45), 0 0 0 1px rgba(255,140,210,0.08)',
    padding: 'clamp(16px, 3vw, 40px)',
    display: 'flex',
    flexDirection: 'column',
    gap: 'clamp(12px, 2.4vh, 28px)',
    fontFamily: "'Nunito', sans-serif",
    scrollbarWidth: 'thin',
    scrollbarColor: 'rgba(255,130,200,0.2) transparent',
  },
  gradText: {
    background: 'linear-gradient(90deg,#ff82c8,#d060e8)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  },
  pinkBtn: {
    background: 'linear-gradient(135deg,#ff5ca8,#c030c0)',
    color: 'white',
    border: 'none',
    borderRadius: 'clamp(12px, 2vw, 20px)',
    fontFamily: "'Nunito', sans-serif",
    fontWeight: 900,
    fontSize: 'clamp(15px, 2.2vw, 26px)',
    padding: 'clamp(12px, 2vh, 22px) clamp(24px, 4vw, 52px)',
    cursor: 'pointer',
    boxShadow: '0 8px 28px rgba(200,50,180,0.5)',
    transition: 'transform 0.12s ease',
    width: '100%',
    minHeight: 52, /* touch target */
  },
  ghostBtn: {
    background: 'rgba(255,255,255,0.06)',
    color: 'rgba(255,180,220,0.8)',
    border: '1.5px solid rgba(255,140,210,0.25)',
    borderRadius: 'clamp(10px, 1.6vw, 18px)',
    fontFamily: "'Nunito', sans-serif",
    fontWeight: 800,
    fontSize: 'clamp(13px, 1.7vw, 20px)',
    padding: 'clamp(8px, 1.4vh, 16px) clamp(14px, 2.5vw, 32px)',
    cursor: 'pointer',
    lineHeight: 1,
    flexShrink: 0,
    minHeight: 44, /* touch target */
    minWidth: 44,
  },
};

function SuccessScreen({ slot, onClose }) {
  return (
    <div style={T.overlay}>
      <div style={{
        ...T.card,
        alignItems: 'center',
        textAlign: 'center',
        padding: 'clamp(24px, 5vh, 64px) clamp(20px, 4vw, 56px)',
        maxWidth: 'min(520px, 90vw)',
      }}>
        <div style={{
          width: 'clamp(72px, 12vw, 140px)',
          height: 'clamp(72px, 12vw, 140px)',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(80,220,140,0.2) 0%, transparent 70%)',
          border: '2px solid rgba(80,220,140,0.4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 'clamp(36px, 7vw, 84px)',
          marginBottom: 'clamp(4px, 0.8vh, 12px)',
        }}>🎉</div>

        <h2 style={{
          ...T.gradText,
          fontSize: 'clamp(22px, 4vw, 48px)',
          fontWeight: 900,
          marginBottom: 'clamp(6px, 1.2vh, 16px)',
        }}>
          ชำระเงินสำเร็จ!
        </h2>

        <p style={{
          fontSize: 'clamp(14px, 2.2vw, 26px)',
          fontWeight: 800, color: 'rgba(255,200,230,0.9)',
          marginBottom: 'clamp(4px, 0.6vh, 8px)',
        }}>
          🚪 ประตูกำลังเปิด...
        </p>

        <p style={{
          fontSize: 'clamp(12px, 1.6vw, 20px)',
          fontWeight: 700, color: 'rgba(200,140,180,0.7)',
          marginBottom: 'clamp(20px, 3.5vh, 44px)',
        }}>
          ช่อง #{slot.slot_number} · รับสินค้าได้เลย 🛍️
        </p>

        <div style={{ display: 'flex', gap: 'clamp(6px, 1vw, 14px)', marginBottom: 'clamp(20px, 3.5vh, 44px)' }}>
          {['#ff82c8','#d060e8','#ff5ca8','#c030c0'].map((c, i) => (
            <div key={i} style={{
              width: 'clamp(8px, 1.4vw, 18px)',
              height: 'clamp(8px, 1.4vw, 18px)',
              borderRadius: '50%', background: c,
              animation: `kcBounce 1s ${i*0.18}s infinite alternate`,
              boxShadow: `0 0 10px ${c}88`,
            }} />
          ))}
        </div>

        <button
          type="button" onClick={onClose}
          style={T.pinkBtn}
          onMouseDown={e => e.currentTarget.style.transform='scale(0.97)'}
          onMouseUp={e => e.currentTarget.style.transform='scale(1)'}
          onTouchStart={e => e.currentTarget.style.transform='scale(0.97)'}
          onTouchEnd={e => e.currentTarget.style.transform='scale(1)'}
        >
          ✨ ปิด
        </button>
      </div>
      <style>{`@keyframes kcBounce{from{transform:translateY(0)}to{transform:translateY(-12px)}}`}</style>
    </div>
  );
}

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
    <div style={T.overlay} onClick={onClose}>
      <div style={T.card} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'flex-start',
          justifyContent: 'space-between', gap: 12,
        }}>
          <div style={{ minWidth: 0 }}>
            <h2 style={{
              ...T.gradText,
              fontSize: 'clamp(16px, 2.6vw, 32px)',
              fontWeight: 900, marginBottom: 'clamp(3px, 0.6vh, 8px)',
            }}>
              📱 สแกนจ่าย PromptPay
            </h2>
            <p style={{
              fontSize: 'clamp(11px, 1.5vw, 18px)',
              fontWeight: 700, color: 'rgba(200,140,180,0.65)',
            }}>
              ช่อง #{slot.slot_number} · {slot.product?.name}
            </p>
          </div>
          <button type="button" onClick={onClose} style={T.ghostBtn}>✕</button>
        </div>

        {/* Divider */}
        <div style={{
          height: 1, flexShrink: 0,
          background: 'linear-gradient(90deg,transparent,rgba(255,140,210,0.3),transparent)',
        }} />

        {/* Loading */}
        {loading && (
          <div style={{ textAlign: 'center', padding: 'clamp(24px, 5vh, 64px) 0' }}>
            <div style={{
              fontSize: 'clamp(40px, 7vw, 80px)', marginBottom: 16,
              animation: 'kcSpin 1.5s linear infinite', display: 'inline-block',
            }}>🌸</div>
            <p style={{
              fontSize: 'clamp(13px, 2vw, 24px)', fontWeight: 800,
              color: 'rgba(255,180,220,0.8)',
            }}>กำลังสร้าง QR Code...</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{
            background: 'rgba(200,40,80,0.12)',
            border: '1.5px solid rgba(200,60,80,0.4)',
            borderRadius: 'clamp(10px, 1.6vw, 18px)',
            padding: 'clamp(14px, 2.2vh, 28px)',
            textAlign: 'center',
          }}>
            <p style={{
              fontSize: 'clamp(13px, 1.8vw, 22px)',
              fontWeight: 800, color: '#ff8888',
            }}>⚠️ {error}</p>
          </div>
        )}

        {/* QR Content */}
        {!loading && !error && checkout && (
          <div style={{
            display: 'flex', flexDirection: 'column',
            alignItems: 'center',
            gap: 'clamp(10px, 2vh, 24px)',
          }}>

            {/* Amount */}
            <div style={{
              background: 'linear-gradient(135deg,rgba(255,92,168,0.15),rgba(192,48,192,0.15))',
              border: '1.5px solid rgba(255,140,210,0.3)',
              borderRadius: 'clamp(12px, 2vw, 22px)',
              padding: 'clamp(8px, 1.4vh, 18px) clamp(24px, 4vw, 56px)',
              textAlign: 'center',
            }}>
              <p style={{
                fontSize: 'clamp(10px, 1.3vw, 16px)',
                fontWeight: 700, color: 'rgba(200,140,180,0.6)',
                marginBottom: 4,
              }}>ยอดชำระ</p>
              <p style={{
                ...T.gradText,
                fontSize: 'clamp(26px, 4.5vw, 56px)',
                fontWeight: 900, lineHeight: 1,
              }}>
                ฿{checkout.amount?.toFixed(0)}
              </p>
            </div>

            {/* QR image
              ✅ แก้: min 180px → 200px, 38vw → 42vw
              portrait 480px: min(42vw=202px, 38vh=304px) → 202px (เดิม 182px)
              landscape 800px wide: min(42vw=336px, 38vh=228px) → 228px (ยังถูก vh จำกัด)
            */}
            {qrUrl ? (
              <div style={{
                background: 'white',
                borderRadius: 'clamp(12px, 2vw, 28px)',
                padding: 'clamp(10px, 1.6vw, 20px)',
                boxShadow: '0 0 0 1.5px rgba(255,140,210,0.3), 0 12px 40px rgba(180,40,140,0.25)',
              }}>
                <img
                  src={qrUrl}
                  alt="PromptPay QR Code"
                  style={{
                    width: 'clamp(200px, min(42vw, 38vh), 380px)',
                    height: 'clamp(200px, min(42vw, 38vh), 380px)',
                    display: 'block',
                    borderRadius: 'clamp(6px, 1vw, 14px)',
                  }}
                />
              </div>
            ) : (
              <div style={{
                background: 'rgba(255,160,40,0.08)',
                border: '1.5px solid rgba(255,160,40,0.3)',
                borderRadius: 'clamp(10px, 1.6vw, 20px)',
                padding: 'clamp(14px, 2.2vh, 28px) clamp(16px, 3vw, 40px)',
                textAlign: 'center', width: '100%',
              }}>
                <p style={{
                  fontSize: 'clamp(13px, 1.8vw, 22px)',
                  fontWeight: 800, color: 'rgba(255,180,60,0.9)',
                }}>
                  ⚠️ ไม่พบ QR image จาก Stripe<br/>
                  <span style={{ fontSize: '0.8em', fontWeight: 700, opacity: 0.7 }}>
                    กรุณาติดต่อเจ้าหน้าที่
                  </span>
                </p>
              </div>
            )}

            {/* WebSocket status */}
            <div style={{
              width: '100%',
              background: connectionError ? 'rgba(200,40,80,0.1)' : 'rgba(40,180,100,0.08)',
              border: `1.5px solid ${connectionError ? 'rgba(200,60,80,0.3)' : 'rgba(40,180,100,0.3)'}`,
              borderRadius: 'clamp(8px, 1.4vw, 16px)',
              padding: 'clamp(8px, 1.4vh, 18px) clamp(12px, 2.2vw, 28px)',
              display: 'flex', alignItems: 'center',
              justifyContent: 'center', gap: 10,
            }}>
              {connectionError ? (
                <p style={{
                  fontSize: 'clamp(11px, 1.5vw, 18px)',
                  fontWeight: 800, color: '#ff8888', textAlign: 'center',
                }}>
                  ⚠️ {connectionError}
                </p>
              ) : (
                <>
                  <span style={{
                    width: 'clamp(8px, 1.2vw, 14px)', height: 'clamp(8px, 1.2vw, 14px)',
                    borderRadius: '50%', background: '#50dc8c',
                    boxShadow: '0 0 8px #50dc8c',
                    animation: 'kcPulse 1.5s infinite', flexShrink: 0,
                  }}/>
                  <p style={{
                    fontSize: 'clamp(11px, 1.5vw, 18px)',
                    fontWeight: 700, color: 'rgba(80,220,140,0.85)',
                  }}>
                    รอการยืนยัน · สแกนแล้วรอประตูเปิดอัตโนมัติ
                  </p>
                </>
              )}
            </div>

            <p style={{
              fontSize: 'clamp(10px, 1.3vw, 16px)',
              fontWeight: 700, color: 'rgba(180,120,160,0.5)',
            }}>
              🐻 แตะนอก popup เพื่อปิด
            </p>
          </div>
        )}
      </div>

      <style>{`
        @keyframes kcSpin  { to  { transform: rotate(360deg); } }
        @keyframes kcPulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
      `}</style>
    </div>
  );
}