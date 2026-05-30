/**
 * ProductCard.jsx — mobile-first responsive
 *
 * Layout:
 *   - ใช้ aspect-ratio: 3/4 เป็น base ทำให้ card proportional ทุกขนาดจอ
 *   - Image zone: 58% ของ card height
 *   - Info zone: ส่วนที่เหลือ — flex ยืดได้
 *
 * ไม่ใช้ fixed height / min height แบบ px อีกต่อไป
 * ทุกอย่าง relative กับ card width ผ่าน aspect-ratio + %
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
          font-family: 'Nunito', sans-serif;

          /* Aspect ratio = สัดส่วน card สม่ำเสมอทุกขนาด */
          aspect-ratio: 3 / 4;
          width: 100%;

          display: flex;
          flex-direction: column;
          overflow: hidden;
          border-radius: clamp(12px, 3vw, 20px);
          position: relative;
          outline: none;
          transition: transform 0.12s ease, box-shadow 0.12s ease;
          touch-action: manipulation;
        }
        .kc-card:focus-visible {
          outline: 3px solid rgba(255,130,210,0.7);
          outline-offset: 3px;
        }
        .kc-card--available {
          cursor: pointer;
          background: linear-gradient(170deg, #1e0635 0%, #2a083a 100%);
          box-shadow:
            0 0 0 1.5px rgba(255,140,210,0.3),
            0 6px 20px rgba(200,60,160,0.18),
            inset 0 1px 0 rgba(255,255,255,0.06);
        }
        .kc-card--available:active {
          transform: scale(0.96);
          box-shadow:
            0 0 0 1.5px rgba(255,140,210,0.5),
            0 2px 8px rgba(200,60,160,0.2);
        }
        /* hover เฉพาะ non-touch (pointer: fine) */
        @media (hover: hover) and (pointer: fine) {
          .kc-card--available:hover {
            transform: translateY(-2px) scale(1.01);
            box-shadow:
              0 0 0 1.5px rgba(255,140,210,0.5),
              0 12px 32px rgba(200,60,160,0.3);
          }
        }
        .kc-card--unavailable {
          cursor: default;
          background: linear-gradient(170deg, #150420 0%, #1c0628 100%);
          box-shadow: 0 0 0 1px rgba(255,140,210,0.08);
          opacity: 0.5;
        }

        /* ── Image zone ── 58% ของ card */
        .kc-img-zone {
          position: relative;
          flex: 0 0 58%;
          overflow: hidden;
          background: linear-gradient(180deg, rgba(255,100,180,0.06) 0%, rgba(160,50,220,0.08) 100%);
          border-bottom: 1px solid rgba(255,140,210,0.1);
        }

        .kc-img-zone img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        /* placeholder icon */
        .kc-img-placeholder {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .kc-img-placeholder-icon {
          font-size: clamp(28px, 8vw, 48px);
          line-height: 1;
        }

        /* Slot number badge */
        .kc-badge {
          position: absolute;
          top: clamp(6px, 1.5vw, 10px);
          left: clamp(6px, 1.5vw, 10px);
          background: rgba(0,0,0,0.5);
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
          border: 1px solid rgba(255,140,210,0.25);
          color: rgba(255,200,230,0.85);
          font-size: clamp(9px, 2.2vw, 13px);
          font-weight: 900;
          padding: 2px 7px;
          border-radius: 100px;
          line-height: 1.5;
        }

        /* Low stock badge */
        .kc-lowstock-badge {
          position: absolute;
          top: clamp(6px, 1.5vw, 10px);
          right: clamp(6px, 1.5vw, 10px);
          background: rgba(255,160,40,0.88);
          color: #2a1000;
          font-size: clamp(8px, 2vw, 11px);
          font-weight: 900;
          padding: 2px 7px;
          border-radius: 100px;
          line-height: 1.5;
        }

        /* Out of stock overlay */
        .kc-oos-overlay {
          position: absolute;
          inset: 0;
          background: rgba(15,2,25,0.65);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .kc-oos-tag {
          transform: rotate(-18deg);
          background: linear-gradient(135deg, #c02060, #800040);
          color: white;
          font-size: clamp(10px, 2.5vw, 14px);
          font-weight: 900;
          padding: 4px 12px;
          border-radius: 6px;
          letter-spacing: 0.5px;
          box-shadow: 0 4px 14px rgba(0,0,0,0.45);
        }

        /* ── Info bar ── */
        .kc-info {
          flex: 1 1 auto;
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: clamp(8px, 2.5vw, 14px) clamp(8px, 2.5vw, 14px);
          gap: clamp(3px, 1vw, 6px);
          min-height: 0;
        }

        .kc-name {
          font-size: clamp(10px, 2.8vw, 15px);
          font-weight: 800;
          line-height: 1.25;
          overflow: hidden;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          margin: 0;
        }
        /* tablet+ font ใหญ่ขึ้นนิด */
        @media (min-width: 600px) {
          .kc-name { font-size: clamp(12px, 1.8vw, 16px); }
        }

        .kc-price-row {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 4px;
        }

        .kc-price {
          font-size: clamp(14px, 4vw, 22px);
          font-weight: 900;
          line-height: 1;
          margin: 0;
          letter-spacing: -0.3px;
        }
        @media (min-width: 600px) {
          .kc-price { font-size: clamp(16px, 2.2vw, 22px); }
        }

        .kc-price--available {
          background: linear-gradient(90deg, #ff82c8, #d060e8);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .kc-price--unavailable { color: rgba(180,140,170,0.45); }

        .kc-stock {
          font-size: clamp(9px, 2.2vw, 12px);
          font-weight: 700;
          line-height: 1;
          white-space: nowrap;
        }
        @media (min-width: 600px) {
          .kc-stock { font-size: clamp(10px, 1.2vw, 13px); }
        }
      `}</style>

      <button
        type="button"
        disabled={!available}
        onClick={() => available && onSelect(slot)}
        className={`kc-card ${available ? 'kc-card--available' : 'kc-card--unavailable'}`}
      >
        {/* IMAGE ZONE */}
        <div className="kc-img-zone">
          {product?.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              draggable={false}
              style={{ filter: available ? 'none' : 'grayscale(0.6) brightness(0.7)' }}
            />
          ) : (
            <div className="kc-img-placeholder">
              <span
                className="kc-img-placeholder-icon"
                style={{
                  filter: available
                    ? 'drop-shadow(0 4px 10px rgba(255,100,180,0.4))'
                    : 'grayscale(1) opacity(0.35)',
                }}
              >
                {available ? '🍰' : '📦'}
              </span>
            </div>
          )}

          <span className="kc-badge">{slot.slot_number}</span>
          {lowStock && <span className="kc-lowstock-badge">เหลือน้อย!</span>}

          {!available && (
            <div className="kc-oos-overlay">
              <span className="kc-oos-tag">หมดแล้ว</span>
            </div>
          )}
        </div>

        {/* INFO BAR */}
        <div className="kc-info">
          <p
            className="kc-name"
            style={{ color: available ? 'rgba(255,220,240,0.92)' : 'rgba(200,160,190,0.45)' }}
          >
            {product?.name ?? 'ว่าง'}
          </p>

          <div className="kc-price-row">
            <p className={`kc-price ${available ? 'kc-price--available' : 'kc-price--unavailable'}`}>
              {product ? `฿${product.price.toFixed(0)}` : '—'}
            </p>
            {available && (
              <span
                className="kc-stock"
                style={{ color: lowStock ? 'rgba(255,180,60,0.8)' : 'rgba(160,120,180,0.55)' }}
              >
                {slot.stock_quantity} ชิ้น
              </span>
            )}
          </div>
        </div>
      </button>
    </>
  );
}