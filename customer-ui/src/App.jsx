/**
 * App.jsx — Kawaii Cake Vending Machine
 *
 * Flow: ProductCard → ProductDetailModal → PaymentModal
 *
 * selectedSlot  = slot ที่กด (เปิด DetailModal)
 * payingSlot    = slot ที่กด "ซื้อเลย" ใน DetailModal (เปิด PaymentModal)
 */
import { useState } from 'react';
import ProductGrid        from './components/ProductGrid';
import ProductDetailModal from './components/ProductDetailModal';
import PaymentModal       from './components/PaymentModal';
import { useMachineSlots } from './hooks/useMachineSlots';

const MACHINE_ID = Number.parseInt(import.meta.env.VITE_MACHINE_ID ?? '1', 10);

export default function App() {
  const { data, loading, error, reload } = useMachineSlots(MACHINE_ID);
  const [selectedSlot, setSelectedSlot] = useState(null); // Detail modal
  const [payingSlot,   setPayingSlot]   = useState(null); // Payment modal

  const machineName = data?.machine?.name     ?? 'Kawaii Cakes 🎂';
  const location    = data?.machine?.location ?? 'เลือกสินค้าที่ต้องการ';
  const isOnline    = data?.machine?.is_online ?? true;

  function handleSelectSlot(slot) {
    setSelectedSlot(slot);
  }

  function handleBuy(slot) {
    setSelectedSlot(null);   // ปิด Detail
    setPayingSlot(slot);     // เปิด Payment
  }

  function handleCloseDetail() {
    setSelectedSlot(null);
  }

  function handleClosePayment() {
    setPayingSlot(null);
  }

  function handlePaymentSuccess() {
    setPayingSlot(null);
    reload();
  }

  return (
    <div className="kc-app">

      {/* Background orbs */}
      <div className="kc-orbs" aria-hidden>
        <div className="kc-orb kc-orb--pink"   />
        <div className="kc-orb kc-orb--purple" />
        <div className="kc-orb kc-orb--amber"  />
      </div>

      {/* ── HEADER ── */}
      <header className="kc-header">
        <div className="kc-header__brand">
          <div className="kc-logo">🎂</div>
          <div className="kc-header__text">
            <h1 className="kc-title">{machineName}</h1>
            <p  className="kc-location">📍 {location}</p>
          </div>
        </div>
        <div className="kc-header__actions">
          <div className={`kc-status-pill ${isOnline ? 'kc-status-pill--online' : 'kc-status-pill--offline'}`}>
            <span className="kc-status-dot" />
            <span className="kc-status-label">{isOnline ? 'ออนไลน์' : 'ออฟไลน์'}</span>
          </div>
          <button type="button" className="kc-refresh-btn" onClick={reload} aria-label="รีเฟรช">
            <span className="kc-refresh-icon">↺</span>
            <span className="kc-refresh-label">รีเฟรช</span>
          </button>
        </div>
      </header>

      {/* ── MAIN ── */}
      <main className="kc-main">
        {loading && (
          <div className="kc-state-center">
            <span className="kc-spin-icon">🌸</span>
            <p className="kc-state-text">กำลังโหลดสินค้า...</p>
          </div>
        )}
        {error && !loading && (
          <div className="kc-state-center">
            <span style={{ fontSize: 'clamp(48px,12vw,96px)' }}>😢</span>
            <p className="kc-state-text kc-state-text--error">{error}</p>
            <button type="button" className="kc-retry-btn" onClick={reload}>ลองใหม่</button>
          </div>
        )}
        {!loading && !error && data?.slots && (
          <ProductGrid slots={data.slots} onSelectSlot={handleSelectSlot} />
        )}
      </main>

      {/* ── FOOTER ── */}
      <footer className="kc-footer">
        🍓 Kawaii Cakes · Smart Vending · {new Date().getFullYear()}
      </footer>

      {/* ── MODALS ── */}
      {selectedSlot && !payingSlot && (
        <ProductDetailModal
          slot={selectedSlot}
          onClose={handleCloseDetail}
          onBuy={handleBuy}
        />
      )}

      {payingSlot && (
        <PaymentModal
          slot={payingSlot}
          machineId={MACHINE_ID}
          onClose={handleClosePayment}
          onPaymentSuccess={handlePaymentSuccess}
        />
      )}

      {/* ── ALL GLOBAL STYLES ── */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900&display=swap');

        *, *::before, *::after {
          box-sizing: border-box;
          margin: 0; padding: 0;
          -webkit-tap-highlight-color: transparent;
        }

        /* ══ APP SHELL ══ */
        .kc-app {
          min-height: 100dvh;
          display: flex; flex-direction: column;
          font-family: 'Nunito', sans-serif;
          background: linear-gradient(175deg, #2d0a1f 0%, #1a0630 40%, #0f0320 100%);
          background-attachment: fixed;
          position: relative;
          overflow-x: hidden;
          width: 100%; max-width: 100vw;
          padding-top:    env(safe-area-inset-top);
          padding-bottom: env(safe-area-inset-bottom);
          padding-left:   env(safe-area-inset-left);
          padding-right:  env(safe-area-inset-right);
        }

        /* ══ BG ORBS ══ */
        .kc-orbs { position: fixed; inset: 0; pointer-events: none; z-index: 0; overflow: hidden; }
        .kc-orb  { position: absolute; border-radius: 50%; }
        .kc-orb--pink   { top: -10%; left: -15%; width: min(60vw,480px); height: min(60vw,480px); background: radial-gradient(circle, rgba(255,100,180,0.18) 0%, transparent 70%); }
        .kc-orb--purple { bottom: 5%; right: -10%; width: min(50vw,400px); height: min(50vw,400px); background: radial-gradient(circle, rgba(160,80,220,0.15) 0%, transparent 70%); }
        .kc-orb--amber  { top: 40%; right: 5%; width: min(30vw,240px); height: min(30vw,240px); background: radial-gradient(circle, rgba(255,180,100,0.08) 0%, transparent 70%); }

        /* ══ HEADER ══ */
        .kc-header {
          position: sticky; top: 0; z-index: 20;
          display: flex; align-items: center; justify-content: space-between; gap: 12px;
          padding: 12px 16px;
          border-bottom: 1px solid rgba(255,180,220,0.12);
          background: linear-gradient(180deg, rgba(45,10,31,0.95) 0%, rgba(26,6,48,0.92) 100%);
          backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
        }
        @media (min-width: 768px)  { .kc-header { padding: 16px 32px; } }
        @media (min-width: 1200px) { .kc-header { padding: 20px 48px; } }

        .kc-header__brand { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }

        .kc-logo {
          flex-shrink: 0;
          width: clamp(36px,8vw,52px); height: clamp(36px,8vw,52px);
          border-radius: 50%;
          background: linear-gradient(135deg, #ff5ca8, #c030c0);
          display: flex; align-items: center; justify-content: center;
          font-size: clamp(18px,4vw,26px);
          box-shadow: 0 4px 16px rgba(255,92,168,0.45);
        }

        .kc-header__text { min-width: 0; }

        .kc-title {
          font-size: clamp(15px,4vw,22px); font-weight: 900; color: white;
          line-height: 1.1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .kc-location {
          font-size: clamp(10px,2.5vw,13px); color: rgba(255,200,230,0.65); font-weight: 700;
          margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }

        .kc-header__actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
        @media (min-width: 768px) { .kc-header__actions { gap: 12px; } }

        .kc-status-pill {
          display: flex; align-items: center; gap: 6px;
          border-radius: 100px; padding: 6px 12px; border: 1.5px solid;
        }
        .kc-status-pill--online  { background: rgba(80,220,140,0.2);  border-color: rgba(80,220,140,0.45); }
        .kc-status-pill--offline { background: rgba(255,80,80,0.2);   border-color: rgba(255,80,80,0.45); }
        .kc-status-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
        .kc-status-pill--online  .kc-status-dot { background: #50dc8c; box-shadow: 0 0 8px #50dc8c; animation: kcPulse 2s infinite; }
        .kc-status-pill--offline .kc-status-dot { background: #ff5050; box-shadow: 0 0 8px #ff5050; }
        .kc-status-label { font-size: clamp(10px,2.5vw,13px); font-weight: 800; }
        .kc-status-pill--online  .kc-status-label { color: #80f0b0; }
        .kc-status-pill--offline .kc-status-label { color: #ff9090; }
        @media (max-width: 380px) { .kc-status-label { display: none; } }

        .kc-refresh-btn {
          display: flex; align-items: center; gap: 5px;
          background: rgba(255,255,255,0.07);
          border: 1.5px solid rgba(255,255,255,0.18); border-radius: 12px;
          color: rgba(255,220,240,0.85);
          font-family: 'Nunito', sans-serif; font-weight: 800; font-size: clamp(11px,2.5vw,14px);
          padding: 8px 14px; cursor: pointer;
          min-height: 44px; min-width: 44px; touch-action: manipulation;
          transition: background 0.15s;
        }
        .kc-refresh-btn:hover  { background: rgba(255,255,255,0.14); }
        .kc-refresh-btn:active { background: rgba(255,255,255,0.2); transform: scale(0.95); }
        .kc-refresh-icon { font-size: 16px; line-height: 1; }
        @media (max-width: 380px) { .kc-refresh-label { display: none; } }

        /* ══ MAIN ══ */
        .kc-main {
          flex: 1; position: relative; z-index: 1;
          width: 100%; max-width: 100%; overflow-x: hidden;
          padding: 12px; box-sizing: border-box;
        }
        @media (min-width: 600px)  { .kc-main { padding: 20px 24px; } }
        @media (min-width: 1024px) { .kc-main { padding: 28px 40px; } }
        @media (min-width: 1600px) { .kc-main { max-width: 1440px; margin: 0 auto; } }

        /* ══ GRID META ══ */
        .kc-grid-meta {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 12px; gap: 8px;
        }
        .kc-grid-heading {
          font-size: 14px; font-weight: 900; color: rgba(255,200,230,0.75);
          font-family: 'Nunito', sans-serif;
        }
        .kc-grid-count {
          font-size: 12px; font-weight: 700; color: rgba(200,140,180,0.5);
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,140,210,0.15);
          border-radius: 100px; padding: 4px 12px;
          white-space: nowrap; font-family: 'Nunito', sans-serif;
        }

        /* ══ STATE SCREENS ══ */
        .kc-state-center {
          display: flex; flex-direction: column; align-items: center;
          justify-content: center; gap: 16px; padding: 60px 24px; text-align: center;
        }
        .kc-spin-icon {
          font-size: clamp(48px,12vw,80px); display: inline-block;
          animation: kcSpin 1.5s linear infinite;
        }
        .kc-state-text { font-size: clamp(14px,3.5vw,20px); font-weight: 800; color: rgba(255,180,220,0.8); }
        .kc-state-text--error { color: #ff8888; }
        .kc-retry-btn {
          background: linear-gradient(135deg, #ff5ca8, #c030c0);
          color: white; border: none; border-radius: 16px;
          font-family: 'Nunito', sans-serif; font-weight: 900;
          font-size: clamp(14px,3.5vw,18px); padding: 14px 36px;
          cursor: pointer; box-shadow: 0 8px 24px rgba(200,50,180,0.4);
          min-height: 52px; touch-action: manipulation;
        }
        .kc-retry-btn:active { transform: scale(0.97); }

        /* ══ FOOTER ══ */
        .kc-footer {
          position: relative; z-index: 1; text-align: center;
          padding: 12px 16px; font-size: 11px; font-weight: 700;
          color: rgba(255,180,220,0.25); letter-spacing: 0.4px;
          border-top: 1px solid rgba(255,180,220,0.08);
        }
        @media (max-width: 480px) { .kc-footer { display: none; } }

        /* ══ KEYFRAMES ══ */
        @keyframes kcSpin  { to { transform: rotate(360deg); } }
        @keyframes kcPulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
      `}</style>
    </div>
  );
}