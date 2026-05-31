/**
 * App.jsx — Kawaii Cake Vending Machine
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
    <div className="kc-app">

      <div className="kc-orbs" aria-hidden>
        <div className="kc-orb kc-orb--pink" />
        <div className="kc-orb kc-orb--purple" />
        <div className="kc-orb kc-orb--amber" />
      </div>

      <header className="kc-header">
        <div className="kc-header__brand">
          <div className="kc-logo">🎂</div>
          <div className="kc-header__text">
            <h1 className="kc-title">{machineName}</h1>
            <p className="kc-location">📍 {location}</p>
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

      <main className="kc-main">
        {loading && (
          <div className="kc-state-center">
            <span className="kc-spin-icon">🌸</span>
            <p className="kc-state-text">กำลังโหลดสินค้า...</p>
          </div>
        )}
        {error && !loading && (
          <div className="kc-state-center">
            <span style={{ fontSize: 'clamp(48px, 12vw, 96px)' }}>😢</span>
            <p className="kc-state-text kc-state-text--error">{error}</p>
            <button type="button" className="kc-retry-btn" onClick={reload}>ลองใหม่</button>
          </div>
        )}
        {!loading && !error && data?.slots && (
          <ProductGrid slots={data.slots} onSelectSlot={setSelectedSlot} />
        )}
      </main>

      <footer className="kc-footer">
        🍓 Kawaii Cakes · Smart Vending · {new Date().getFullYear()}
      </footer>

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

        *, *::before, *::after {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
          -webkit-tap-highlight-color: transparent;
        }

        .kc-app {
          min-height: 100dvh;
          display: flex;
          flex-direction: column;
          font-family: 'Nunito', sans-serif;
          background: linear-gradient(175deg, #2d0a1f 0%, #1a0630 40%, #0f0320 100%);
          background-attachment: fixed;
          position: relative;
          /* สำคัญ: กัน child ล้นออกนอกจอ */
          overflow-x: hidden;
          width: 100%;
          max-width: 100vw;
          padding-top: env(safe-area-inset-top);
          padding-bottom: env(safe-area-inset-bottom);
          padding-left: env(safe-area-inset-left);
          padding-right: env(safe-area-inset-right);
        }

        .kc-orbs { position: fixed; inset: 0; pointer-events: none; z-index: 0; overflow: hidden; }
        .kc-orb { position: absolute; border-radius: 50%; }
        .kc-orb--pink   { top: -10%; left: -15%; width: min(60vw, 480px); height: min(60vw, 480px); background: radial-gradient(circle, rgba(255,100,180,0.18) 0%, transparent 70%); }
        .kc-orb--purple { bottom: 5%; right: -10%; width: min(50vw, 400px); height: min(50vw, 400px); background: radial-gradient(circle, rgba(160,80,220,0.15) 0%, transparent 70%); }
        .kc-orb--amber  { top: 40%; right: 5%; width: min(30vw, 240px); height: min(30vw, 240px); background: radial-gradient(circle, rgba(255,180,100,0.08) 0%, transparent 70%); }

        .kc-header {
          position: sticky;
          top: 0;
          z-index: 20;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 12px 16px;
          border-bottom: 1px solid rgba(255,180,220,0.12);
          background: linear-gradient(180deg, rgba(45,10,31,0.95) 0%, rgba(26,6,48,0.92) 100%);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
        }
        @media (min-width: 768px)  { .kc-header { padding: 16px 32px; } }
        @media (min-width: 1200px) { .kc-header { padding: 20px 48px; } }

        .kc-header__brand { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }

        .kc-logo {
          flex-shrink: 0;
          width: clamp(36px, 8vw, 52px);
          height: clamp(36px, 8vw, 52px);
          border-radius: 50%;
          background: linear-gradient(135deg, #ff5ca8, #c030c0);
          display: flex; align-items: center; justify-content: center;
          font-size: clamp(18px, 4vw, 26px);
          box-shadow: 0 4px 16px rgba(255,92,168,0.45);
        }

        .kc-header__text { min-width: 0; }

        .kc-title {
          font-size: clamp(15px, 4vw, 22px);
          font-weight: 900;
          color: white;
          line-height: 1.1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .kc-location {
          font-size: clamp(10px, 2.5vw, 13px);
          color: rgba(255,200,230,0.65);
          font-weight: 700;
          margin-top: 2px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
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
        .kc-status-label { font-size: clamp(10px, 2.5vw, 13px); font-weight: 800; }
        .kc-status-pill--online  .kc-status-label { color: #80f0b0; }
        .kc-status-pill--offline .kc-status-label { color: #ff9090; }
        @media (max-width: 380px) { .kc-status-label { display: none; } }

        .kc-refresh-btn {
          display: flex; align-items: center; gap: 5px;
          background: rgba(255,255,255,0.07);
          border: 1.5px solid rgba(255,255,255,0.18);
          border-radius: 12px;
          color: rgba(255,220,240,0.85);
          font-family: 'Nunito', sans-serif;
          font-weight: 800;
          font-size: clamp(11px, 2.5vw, 14px);
          padding: 8px 14px;
          cursor: pointer;
          min-height: 44px; min-width: 44px;
          touch-action: manipulation;
          transition: background 0.15s;
        }
        .kc-refresh-btn:hover  { background: rgba(255,255,255,0.14); }
        .kc-refresh-btn:active { background: rgba(255,255,255,0.2); transform: scale(0.95); }
        .kc-refresh-icon { font-size: 16px; line-height: 1; }
        @media (max-width: 380px) { .kc-refresh-label { display: none; } }

        /* ══ MAIN + GRID — CSS อยู่ที่เดียว ทำงานแน่นอน ══ */
        .kc-main {
          flex: 1;
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 100%;
          overflow-x: hidden;
          padding: 12px;
          box-sizing: border-box;
        }
        @media (min-width: 768px)  { .kc-main { padding: 24px 32px; } }
        @media (min-width: 1200px) { .kc-main { padding: 32px 48px; } }
        @media (min-width: 1600px) { .kc-main { max-width: 1440px; margin: 0 auto; } }

        /* ── Product grid ── */
        .kc-product-grid {
          display: grid;
          width: 100%;
          box-sizing: border-box;
          gap: 10px;
          /* มือถือ: 1 col */
          grid-template-columns: minmax(0, 1fr);
        }
        @media (min-width: 600px) {
          .kc-product-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 14px;
          }
        }
        @media (min-width: 1024px) {
          .kc-product-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 16px;
          }
        }
        @media (min-width: 1400px) {
          .kc-product-grid {
            grid-template-columns: repeat(4, minmax(0, 1fr));
          }
        }

        /* ── Product card — mobile horizontal ── */
        .kc-card {
          appearance: none; -webkit-appearance: none;
          border: none; padding: 0; text-align: left;
          font-family: 'Nunito', sans-serif;
          width: 100%; min-width: 0; box-sizing: border-box;
          display: flex; flex-direction: row;
          overflow: hidden; border-radius: 16px;
          position: relative; outline: none;
          touch-action: manipulation;
          transition: transform 0.12s ease, box-shadow 0.12s ease;
          height: 100px;
        }
        .kc-card:focus-visible { outline: 3px solid rgba(255,130,210,0.7); outline-offset: 3px; }
        .kc-card--available {
          cursor: pointer;
          background: linear-gradient(170deg, #1e0635 0%, #2a083a 100%);
          box-shadow: 0 0 0 1.5px rgba(255,140,210,0.3), 0 4px 16px rgba(200,60,160,0.15), inset 0 1px 0 rgba(255,255,255,0.06);
        }
        .kc-card--available:active { transform: scale(0.97); }
        @media (hover: hover) and (pointer: fine) {
          .kc-card--available:hover {
            transform: translateY(-2px);
            box-shadow: 0 0 0 1.5px rgba(255,140,210,0.5), 0 10px 28px rgba(200,60,160,0.28);
          }
        }
        .kc-card--unavailable {
          cursor: default;
          background: linear-gradient(170deg, #150420 0%, #1c0628 100%);
          box-shadow: 0 0 0 1px rgba(255,140,210,0.08);
          opacity: 0.5;
        }

        /* tablet+: vertical */
        @media (min-width: 600px) {
          .kc-card {
            flex-direction: column;
            height: auto;
            aspect-ratio: 3 / 4;
            border-radius: 18px;
          }
        }

        /* image zone */
        .kc-img-zone {
          position: relative; overflow: hidden; flex-shrink: 0;
          background: linear-gradient(180deg, rgba(255,100,180,0.07) 0%, rgba(160,50,220,0.1) 100%);
          /* mobile: 30% ของ card width */
          flex: 0 0 30%;
          border-right: 1px solid rgba(255,140,210,0.1);
        }
        @media (min-width: 600px) {
          .kc-img-zone {
            flex: 0 0 58%;
            border-right: none;
            border-bottom: 1px solid rgba(255,140,210,0.1);
          }
        }
        .kc-img-zone img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .kc-img-placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
        .kc-img-placeholder-icon { font-size: 30px; line-height: 1; }
        @media (min-width: 600px) { .kc-img-placeholder-icon { font-size: clamp(28px, 6vw, 44px); } }

        /* badge */
        .kc-slot-badge {
          position: absolute; top: 5px; left: 5px;
          background: rgba(0,0,0,0.55);
          backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
          border: 1px solid rgba(255,140,210,0.25);
          color: rgba(255,200,230,0.9);
          font-size: 9px; font-weight: 900;
          padding: 1px 5px; border-radius: 100px; line-height: 1.5;
          font-family: 'Nunito', sans-serif;
        }

        /* oos */
        .kc-oos-overlay {
          position: absolute; inset: 0;
          background: rgba(15,2,25,0.65);
          display: flex; align-items: center; justify-content: center;
        }
        .kc-oos-tag {
          transform: rotate(-15deg);
          background: linear-gradient(135deg, #c02060, #800040);
          color: white; font-size: 10px; font-weight: 900;
          padding: 2px 8px; border-radius: 5px; letter-spacing: 0.5px;
          font-family: 'Nunito', sans-serif;
        }

        /* info zone */
        .kc-info {
          flex: 1 1 0; min-width: 0; overflow: hidden;
          display: flex; flex-direction: column; justify-content: center;
          padding: 10px 12px; gap: 3px;
        }
        @media (min-width: 600px) {
          .kc-info { padding: clamp(8px, 2vw, 14px); gap: clamp(3px, 0.8vw, 6px); }
        }

        .kc-lowstock-tag {
          display: inline-flex; align-items: center;
          background: rgba(255,160,40,0.18);
          border: 1px solid rgba(255,160,40,0.4);
          color: rgba(255,190,80,0.95);
          font-size: 9px; font-weight: 900;
          padding: 1px 6px; border-radius: 100px;
          width: fit-content; line-height: 1.6;
          font-family: 'Nunito', sans-serif;
          white-space: nowrap;
        }

        .kc-name {
          font-size: 13px; font-weight: 800; line-height: 1.3; margin: 0;
          overflow: hidden; display: -webkit-box;
          -webkit-line-clamp: 2; -webkit-box-orient: vertical;
          word-break: break-word;
        }
        @media (min-width: 600px) { .kc-name { font-size: clamp(11px, 1.6vw, 15px); } }

        .kc-price-row {
          display: flex; align-items: baseline;
          gap: 6px; margin-top: 1px; flex-wrap: wrap; min-width: 0;
        }
        .kc-price {
          font-size: 18px; font-weight: 900; line-height: 1; margin: 0;
          letter-spacing: -0.5px; flex-shrink: 0;
        }
        @media (min-width: 600px) { .kc-price { font-size: clamp(15px, 2.5vw, 22px); } }
        .kc-price--available {
          background: linear-gradient(90deg, #ff82c8, #d060e8);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
        }
        .kc-price--unavailable { color: rgba(180,140,170,0.4); }

        .kc-stock-count {
          font-size: 10px; font-weight: 700; line-height: 1;
          white-space: nowrap; flex-shrink: 0;
          font-family: 'Nunito', sans-serif;
        }
        @media (min-width: 600px) { .kc-stock-count { font-size: clamp(9px, 1.1vw, 12px); } }

        /* ── State screens ── */
        .kc-state-center {
          display: flex; flex-direction: column; align-items: center;
          justify-content: center; gap: 16px; padding: 60px 24px; text-align: center;
        }
        .kc-spin-icon { font-size: clamp(48px, 12vw, 80px); display: inline-block; animation: kcSpin 1.5s linear infinite; }
        .kc-state-text { font-size: clamp(14px, 3.5vw, 20px); font-weight: 800; color: rgba(255,180,220,0.8); }
        .kc-state-text--error { color: #ff8888; }
        .kc-retry-btn {
          background: linear-gradient(135deg, #ff5ca8, #c030c0);
          color: white; border: none; border-radius: 16px;
          font-family: 'Nunito', sans-serif; font-weight: 900;
          font-size: clamp(14px, 3.5vw, 18px); padding: 14px 36px;
          cursor: pointer; box-shadow: 0 8px 24px rgba(200,50,180,0.4);
          min-height: 52px; touch-action: manipulation;
        }
        .kc-retry-btn:active { transform: scale(0.97); }

        /* ── Footer ── */
        .kc-footer {
          position: relative; z-index: 1; text-align: center;
          padding: 12px 16px; font-size: 11px; font-weight: 700;
          color: rgba(255,180,220,0.25); letter-spacing: 0.4px;
          border-top: 1px solid rgba(255,180,220,0.08);
        }
        @media (max-width: 480px) { .kc-footer { display: none; } }

        /* ── Grid meta ── */
        .kc-grid-meta {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 12px; gap: 8px;
        }
        .kc-grid-heading {
          font-size: 14px; font-weight: 900;
          color: rgba(255,200,230,0.75); font-family: 'Nunito', sans-serif;
        }
        .kc-grid-count {
          font-size: 12px; font-weight: 700;
          color: rgba(200,140,180,0.5);
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,140,210,0.15);
          border-radius: 100px; padding: 4px 12px;
          white-space: nowrap; font-family: 'Nunito', sans-serif;
        }

        /* ── Keyframes ── */
        @keyframes kcSpin  { to { transform: rotate(360deg); } }
        @keyframes kcPulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
      `}</style>
    </div>
  );
}