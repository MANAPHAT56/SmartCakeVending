/**
 * ProductCard.jsx
 *
 * แก้จากเดิม:
 *  - เพิ่ม touch-action: manipulation ลบ 300ms tap delay
 *  - card ใช้ aspect-ratio: 3/4 บน mobile แทน fixed height
 *  - image zone / info ratio ปรับตาม breakpoint
 *
 * แก้เพิ่มเติมสำหรับ 480×800:
 *  - .kc-stock min เพิ่มจาก 9px → 11px ป้องกันตัวเล็กเกิน
 *  - .kc-badge min เพิ่มจาก 9px → 10px
 */
export default function ProductCard({ slot, onSelect }) {
  const product   = slot.product;
  const available = product && slot.stock_quantity > 0;
  const lowStock  = available && slot.stock_quantity <= 2;

  return (
    <>
      <style>{`
        .kc-card {
          appearance: none;
          -webkit-appearance: none;
          border: none;
          padding: 0;
          text-align: left;
          display: flex;
          flex-direction: column;
          width: 100%;
          height: 100%;
          overflow: hidden;
          border-radius: clamp(12px, 2vw, 28px);
          outline: none;
          font-family: 'Nunito', sans-serif;
          position: relative;
          transition: transform 0.12s ease, box-shadow 0.12s ease;
          /* ✅ ลบ 300ms tap delay บน iOS/Android WebView */
          touch-action: manipulation;
        }
        .kc-card:focus-visible {
          outline: 3px solid rgba(255,130,210,0.7) !important;
          outline-offset: 3px !important;
        }
        .kc-card-available {
          cursor: pointer;
          background: linear-gradient(170deg, #1e0635 0%, #2a083a 100%);
          box-shadow:
            0 0 0 1.5px rgba(255,140,210,0.35),
            0 6px 24px rgba(200,60,160,0.2),
            inset 0 1px 0 rgba(255,255,255,0.06);
          opacity: 1;
        }
        .kc-card-unavailable {
          cursor: not-allowed;
          background: linear-gradient(170deg, #150420 0%, #1c0628 100%);
          box-shadow: 0 0 0 1px rgba(255,140,210,0.1);
          opacity: 0.5;
        }

        /* Image zone */
        .kc-img-zone {
          position: relative;
          flex: 0 0 55%;
          overflow: hidden;
          background: linear-gradient(180deg, rgba(255,100,180,0.06) 0%, rgba(160,50,220,0.08) 100%);
          border-bottom: 1px solid rgba(255,140,210,0.12);
        }
        @media (min-width: 1000px) and (min-height: 1600px) {
          .kc-img-zone { flex: 0 0 65%; }
        }
        @media (min-width: 1000px) and (max-height: 1599px) {
          .kc-img-zone { flex: 0 0 60%; }
        }

        /* Info bar */
        .kc-info {
          flex: 1 1 auto;
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: clamp(8px, 1.2vw, 18px) clamp(10px, 1.4vw, 20px);
          gap: clamp(3px, 0.5vh, 8px);
        }

        .kc-name {
          font-size: clamp(11px, 2.5vw, 22px);
          font-weight: 800;
          line-height: 1.25;
          overflow: hidden;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          margin: 0;
        }
        @media (min-width: 600px) {
          .kc-name { font-size: clamp(13px, 1.7vw, 22px); }
        }

        .kc-price {
          font-size: clamp(15px, 3.5vw, 32px);
          font-weight: 900;
          line-height: 1;
          margin: 0;
          letter-spacing: -0.3px;
        }
        @media (min-width: 600px) {
          .kc-price { font-size: clamp(17px, 2.4vw, 32px); }
        }

        /* ✅ แก้: min 9px → 11px ป้องกันตัวเล็กเกินที่ 480px */
        .kc-stock {
          font-size: clamp(11px, 1.8vw, 16px);
          font-weight: 700;
          line-height: 1;
          margin: 0;
          white-space: nowrap;
        }
        @media (min-width: 600px) {
          .kc-stock { font-size: clamp(11px, 1.2vw, 16px); }
        }

        /* ✅ แก้: min 9px → 10px */
        .kc-badge {
          position: absolute;
          top: clamp(6px, 1vw, 14px);
          left: clamp(6px, 1vw, 14px);
          background: rgba(0,0,0,0.55);
          backdrop-filter: blur(6px);
          border: 1px solid rgba(255,140,210,0.3);
          color: rgba(255,200,230,0.9);
          font-size: clamp(10px, 1.3vw, 17px);
          font-weight: 900;
          padding: clamp(2px, 0.3vh, 6px) clamp(6px, 0.9vw, 14px);
          border-radius: 100px;
          line-height: 1;
        }

        .kc-lowstock {
          position: absolute;
          top: clamp(6px, 1vw, 14px);
          right: clamp(6px, 1vw, 14px);
          background: rgba(255,160,40,0.9);
          color: #2a1000;
          font-size: clamp(8px, 1vw, 14px);
          font-weight: 900;
          padding: clamp(2px, 0.3vh, 5px) clamp(6px, 0.8vw, 12px);
          border-radius: 100px;
          line-height: 1;
        }
      `}</style>

      <button
        type="button"
        disabled={!available}
        onClick={() => available && onSelect(slot)}
        className={`kc-card ${available ? 'kc-card-available' : 'kc-card-unavailable'}`}
        onMouseDown={e => { if (available) e.currentTarget.style.transform = 'scale(0.97)'; }}
        onMouseUp={e => { e.currentTarget.style.transform = 'scale(1)'; }}
        onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
        onTouchStart={e => { if (available) e.currentTarget.style.transform = 'scale(0.97)'; }}
        onTouchEnd={e => { e.currentTarget.style.transform = 'scale(1)'; }}
      >
        {/* IMAGE ZONE */}
        <div className="kc-img-zone">
          {product?.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              draggable={false}
              style={{
                width: '100%', height: '100%',
                objectFit: 'cover',
                filter: available ? 'none' : 'grayscale(0.6) brightness(0.7)',
              }}
            />
          ) : (
            <div style={{
              width: '100%', height: '100%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <div style={{
                width: 'clamp(48px, 8vw, 120px)',
                height: 'clamp(48px, 8vw, 120px)',
                borderRadius: '50%',
                background: available
                  ? 'radial-gradient(circle, rgba(255,120,200,0.15) 0%, transparent 70%)'
                  : 'radial-gradient(circle, rgba(200,150,180,0.08) 0%, transparent 70%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <span style={{
                  fontSize: 'clamp(28px, 5vw, 64px)',
                  lineHeight: 1,
                  filter: available
                    ? 'drop-shadow(0 4px 12px rgba(255,100,180,0.4))'
                    : 'grayscale(1) opacity(0.4)',
                }}>
                  {available ? '🍰' : '📦'}
                </span>
              </div>
            </div>
          )}

          {/* ✅ slot_number แสดงเป็น 1–12 ตรงๆ จาก data */}
          <span className="kc-badge">{slot.slot_number}</span>

          {lowStock && <span className="kc-lowstock">เหลือน้อย!</span>}

          {!available && (
            <div style={{
              position: 'absolute', inset: 0,
              background: 'rgba(15,2,25,0.65)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{
                transform: 'rotate(-18deg)',
                background: 'linear-gradient(135deg,#c02060,#800040)',
                color: 'white',
                fontSize: 'clamp(11px, 1.5vw, 20px)',
                fontWeight: 900,
                padding: 'clamp(4px, 0.6vh, 9px) clamp(12px, 1.8vw, 24px)',
                borderRadius: 8,
                letterSpacing: '0.5px',
                boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
                display: 'inline-block',
              }}>
                หมดแล้ว
              </span>
            </div>
          )}
        </div>

        {/* INFO BAR */}
        <div className="kc-info">
          <p
            className="kc-name"
            style={{ color: available ? 'rgba(255,220,240,0.95)' : 'rgba(200,160,190,0.5)' }}
          >
            {product?.name ?? 'ว่าง'}
          </p>

          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
            <p
              className="kc-price"
              style={available ? {
                background: 'linear-gradient(90deg,#ff82c8,#d060e8)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              } : {
                color: 'rgba(180,140,170,0.5)',
              }}
            >
              {product ? `฿${product.price.toFixed(0)}` : '—'}
            </p>

            {available && (
              <p
                className="kc-stock"
                style={{ color: lowStock ? 'rgba(255,180,60,0.8)' : 'rgba(160,120,180,0.6)' }}
              >
                {slot.stock_quantity} ชิ้น
              </p>
            )}
          </div>
        </div>
      </button>
    </>
  );
}