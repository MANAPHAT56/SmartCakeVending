/**
 * App.jsx — Kawaii Cake Vending Machine
 * Kiosk-first: 1080×1920 portrait, also works on tablet/desktop/mobile
 *
 * Responsive fixes:
 *  - Header: ลด padding บน landscape/mobile ไม่กิน main area
 *  - Footer: ซ่อนบนมือถือ (จอเล็กต้องการ space ทุก px)
 *  - Main: padding ใช้ dvh แทน vh, ลดบน landscape
 *  - Loading/Error: ใช้ flex: 1 + minHeight: 0 แทน height: 100%
 *  - Logo/font clamp ใช้ min(vw,vh) รองรับ landscape
 */
import { useState } from 'react';
import ProductGrid from './components/ProductGrid';
import PaymentModal from './components/PaymentModal';
import { useMachineSlots } from './hooks/useMachineSlots';

const MACHINE_ID = Number.parseInt(import.meta.env.VITE_MACHINE_ID ?? '1', 10);

export default function App() {
  const { data, loading, error, reload } = useMachineSlots(MACHINE_ID);
  const [selectedSlot, setSelectedSlot] = useState(null);

  const machineName = data?.machine?.name ?? 'Kawaii Cakes 🎂';
  const location    = data?.machine?.location ?? 'เลือกสินค้าที่ต้องการ';
  const isOnline    = data?.machine?.is_online ?? true;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100dvw',
        height: '100dvh',
        overflow: 'hidden',
        fontFamily: "'Nunito', sans-serif",
        background: 'linear-gradient(175deg, #2d0a1f 0%, #1a0630 40%, #0f0320 100%)',
        position: 'relative',
      }}
    >
      {/* ── Ambient background orbs ── */}
      <div aria-hidden style={{
        position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0,
      }}>
        <div style={{
          position: 'absolute', top: '-10%', left: '-15%',
          width: '60vw', height: '60vw', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,100,180,0.18) 0%, transparent 70%)',
        }} />
        <div style={{
          position: 'absolute', bottom: '5%', right: '-10%',
          width: '50vw', height: '50vw', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(160,80,220,0.15) 0%, transparent 70%)',
        }} />
        <div style={{
          position: 'absolute', top: '40%', right: '5%',
          width: '30vw', height: '30vw', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,180,100,0.08) 0%, transparent 70%)',
        }} />
      </div>

      {/* ════════════ HEADER ════════════ */}
      <header
        style={{
          flexShrink: 0,
          zIndex: 10,
          /*
           * ✅ ใช้ padding-block / padding-inline แยกกัน
           * landscape มือถือ: vh น้อย → padding top/bottom ต้องน้อยตาม
           * ใช้ min(2.5vh, 2.5vw) เพื่อรองรับทั้งสองแกน
           */
          padding: 'clamp(10px, min(2vh, 1.8vw), 28px) clamp(16px, 3vw, 48px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          borderBottom: '1px solid rgba(255,180,220,0.12)',
          background: 'linear-gradient(180deg, rgba(255,100,180,0.08) 0%, transparent 100%)',
        }}
      >
        {/* Left — branding */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(8px, 1.5vw, 20px)', minWidth: 0 }}>
          {/* Logo — ✅ ใช้ min(vw,vh) ไม่ใหญ่เกินบน landscape */}
          <div style={{
            flexShrink: 0,
            width: 'clamp(40px, min(5.5vw, 5.5vh), 68px)',
            height: 'clamp(40px, min(5.5vw, 5.5vh), 68px)',
            borderRadius: '50%',
            background: 'linear-gradient(135deg,#ff5ca8,#c030c0)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 'clamp(20px, min(2.8vw, 2.8vh), 34px)',
            boxShadow: '0 4px 20px rgba(255,92,168,0.5)',
          }}>🎂</div>

          <div style={{ minWidth: 0 }}>
            <h1 style={{
              fontSize: 'clamp(16px, min(2.4vw, 2.4vh), 36px)',
              fontWeight: 900,
              color: 'white',
              lineHeight: 1.1,
              letterSpacing: '-0.5px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>
              {machineName}
            </h1>
            {/* ✅ ซ่อน location บน landscape มือถือที่จอเตี้ยมาก */}
            <p className="kc-location" style={{
              fontSize: 'clamp(10px, min(1.3vw, 1.3vh), 17px)',
              color: 'rgba(255,200,230,0.7)',
              fontWeight: 600,
              marginTop: 2,
            }}>
              📍 {location}
            </p>
          </div>
        </div>

        {/* Right — status + refresh */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(6px, 1.2vw, 16px)', flexShrink: 0 }}>
          {/* Online pill */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: isOnline ? 'rgba(80,220,140,0.15)' : 'rgba(255,80,80,0.15)',
            border: `1.5px solid ${isOnline ? 'rgba(80,220,140,0.5)' : 'rgba(255,80,80,0.5)'}`,
            borderRadius: 100,
            padding: 'clamp(5px, min(0.8vh,0.8vw), 10px) clamp(10px, 1.5vw, 20px)',
          }}>
            <span style={{
              width: 'clamp(6px, min(0.9vw, 0.9vh), 11px)',
              height: 'clamp(6px, min(0.9vw, 0.9vh), 11px)',
              borderRadius: '50%',
              background: isOnline ? '#50dc8c' : '#ff5050',
              boxShadow: isOnline ? '0 0 8px #50dc8c' : '0 0 8px #ff5050',
              animation: isOnline ? 'pulse 2s infinite' : 'none',
              flexShrink: 0,
            }} />
            <span style={{
              fontSize: 'clamp(10px, min(1.3vw, 1.3vh), 17px)',
              fontWeight: 800,
              color: isOnline ? '#80f0b0' : '#ff8888',
            }}>
              {isOnline ? 'ออนไลน์' : 'ออฟไลน์'}
            </span>
          </div>

          {/* Refresh button */}
          <button
            type="button"
            onClick={reload}
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: '1.5px solid rgba(255,255,255,0.2)',
              borderRadius: 'clamp(8px, 1.5vw, 16px)',
              color: 'rgba(255,220,240,0.9)',
              fontFamily: "'Nunito',sans-serif",
              fontWeight: 800,
              fontSize: 'clamp(10px, min(1.3vw, 1.3vh), 17px)',
              padding: 'clamp(5px, min(0.8vh,0.8vw), 10px) clamp(10px, 1.8vw, 24px)',
              cursor: 'pointer',
              transition: 'all 0.15s',
              minHeight: 36, /* touch target */
            }}
            onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
            onMouseOut={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
          >
            ↺ รีเฟรช
          </button>
        </div>
      </header>

      {/* ════════════ MAIN ════════════ */}
      <main style={{
        flex: 1,
        minHeight: 0, /* ✅ สำคัญมาก — ป้องกัน flex child overflow */
        /*
         * ✅ padding ใช้ min(vh,vw) — landscape จอเตี้ย padding จะน้อยตาม
         * ไม่ทำให้ grid area เหลือน้อยเกินไป
         */
        padding: 'clamp(8px, min(1.5vh,1.5vw), 24px) clamp(12px, 2.5vw, 40px)',
        overflowY: 'auto',
        overflowX: 'hidden',
        zIndex: 1,
        scrollbarWidth: 'thin',
        scrollbarColor: 'rgba(255,130,200,0.3) transparent',
        /* ✅ ต้องเป็น flex column เพื่อให้ loading/error/grid stretch เต็ม */
        display: 'flex',
        flexDirection: 'column',
      }}>

        {/* Loading */}
        {loading && (
          <div style={{
            flex: 1, /* ✅ แทน height: 100% */
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: 20,
          }}>
            <div style={{
              fontSize: 'clamp(40px, min(7vw,7vh), 96px)',
              animation: 'spin 1.5s linear infinite',
              display: 'inline-block',
            }}>🌸</div>
            <p style={{
              fontSize: 'clamp(14px, min(2.2vw,2.2vh), 30px)',
              fontWeight: 800, color: 'rgba(255,180,220,0.8)',
            }}>กำลังโหลดสินค้า...</p>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div style={{
            flex: 1,
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: 24,
          }}>
            <span style={{ fontSize: 'clamp(40px, min(7vw,7vh), 96px)' }}>😢</span>
            <p style={{
              fontSize: 'clamp(13px, min(1.8vw,1.8vh), 24px)',
              fontWeight: 800, color: '#ff8888', textAlign: 'center',
            }}>{error}</p>
            <button
              type="button" onClick={reload}
              style={{
                background: 'linear-gradient(135deg,#ff5ca8,#c030c0)',
                color: 'white', border: 'none',
                borderRadius: 'clamp(10px, 2vw, 20px)',
                fontFamily: "'Nunito',sans-serif", fontWeight: 900,
                fontSize: 'clamp(13px, min(1.8vw,1.8vh), 24px)',
                padding: 'clamp(10px, 1.8vh, 20px) clamp(24px, 4vw, 56px)',
                cursor: 'pointer',
                boxShadow: '0 8px 24px rgba(200,50,180,0.5)',
                minHeight: 48,
              }}
            >ลองใหม่</button>
          </div>
        )}

        {/* Grid — ✅ flex: 1 ให้ grid กิน space ที่เหลือทั้งหมด */}
        {!loading && !error && data?.slots && (
          <div style={{ flex: 1, minHeight: 0 }}>
            <ProductGrid slots={data.slots} onSelectSlot={setSelectedSlot} />
          </div>
        )}
      </main>

      {/* ════════════ FOOTER ════════════ */}
      {/* ✅ ซ่อนบนมือถือ / landscape เล็ก — ประหยัด space */}
      <footer className="kc-footer" style={{
        flexShrink: 0,
        zIndex: 10,
        padding: 'clamp(6px, 1.2vh, 16px) clamp(16px, 3vw, 48px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        borderTop: '1px solid rgba(255,180,220,0.1)',
      }}>
        <span style={{
          fontSize: 'clamp(9px, 1.2vw, 15px)',
          color: 'rgba(255,180,220,0.35)',
          fontWeight: 700,
          letterSpacing: '0.5px',
        }}>
          🍓 Kawaii Cakes • Smart Vending • {new Date().getFullYear()}
        </span>
      </footer>

      {/* Payment modal */}
      {selectedSlot && (
        <PaymentModal
          slot={selectedSlot}
          machineId={MACHINE_ID}
          onClose={() => setSelectedSlot(null)}
          onPaymentSuccess={reload}
        />
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
        html, body, #root { width:100%; height:100%; overflow:hidden; }
        @keyframes spin  { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        main::-webkit-scrollbar { width: 4px; }
        main::-webkit-scrollbar-track { background: transparent; }
        main::-webkit-scrollbar-thumb { background: rgba(255,130,200,0.3); border-radius: 4px; }

        /* ✅ ซ่อน footer + location บนจอเล็ก landscape */
        @media (max-height: 500px) {
          .kc-footer { display: none !important; }
          .kc-location { display: none !important; }
        }

        /* ✅ ซ่อน footer บนมือถือ portrait ด้วย — เล็กเกินไม่มีประโยชน์ */
        @media (max-width: 600px) {
          .kc-footer { display: none !important; }
        }
      `}</style>
    </div>
  );
}