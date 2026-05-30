/**
 * ProductGrid.jsx — mobile-first responsive
 *
 * Grid columns:
 *   phone  ≤599px   → 2 col
 *   tablet 600–1023px → 3 col
 *   desktop ≥1024px  → 4 col
 *   wide   ≥1400px   → 5 col
 *
 * ไม่มี pagination แบบ kiosk — ใช้ native scroll ของ browser
 * ผู้ใช้คุ้นเคยกับ scroll บนมือถืออยู่แล้ว
 *
 * slot_count badge: แสดงจำนวนสินค้าทั้งหมดแบบ subtle
 */
import ProductCard from './ProductCard';

export default function ProductGrid({ slots, onSelectSlot }) {
  const availableCount  = slots.filter(s => s.product && s.stock_quantity > 0).length;
  const totalCount      = slots.length;

  return (
    <>
      <style>{`
        /* Grid summary bar */
        .kc-grid-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: clamp(10px, 2.5vw, 18px);
          gap: 8px;
        }

        .kc-grid-heading {
          font-size: clamp(13px, 3vw, 16px);
          font-weight: 900;
          color: rgba(255,200,230,0.75);
          letter-spacing: 0.2px;
        }

        .kc-grid-count {
          font-size: clamp(11px, 2.5vw, 13px);
          font-weight: 700;
          color: rgba(200,140,180,0.5);
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,140,210,0.15);
          border-radius: 100px;
          padding: 4px 12px;
          white-space: nowrap;
        }

        /* ── The grid ── */
        .kc-grid {
          display: grid;
          gap: clamp(10px, 2.5vw, 16px);
          width: 100%;
          /* phone: 2 col */
          grid-template-columns: repeat(2, 1fr);
          /* card height: สูงพอดูสวย ไม่แน่นเกิน
             auto-rows: ความสูงตาม content + min ป้องกันยุบ */
          grid-auto-rows: auto;
        }

        /* tablet: 3 col */
        @media (min-width: 600px) {
          .kc-grid {
            grid-template-columns: repeat(3, 1fr);
            gap: 14px;
          }
        }

        /* desktop: 4 col */
        @media (min-width: 1024px) {
          .kc-grid {
            grid-template-columns: repeat(4, 1fr);
            gap: 16px;
          }
        }

        /* wide: 5 col */
        @media (min-width: 1400px) {
          .kc-grid {
            grid-template-columns: repeat(5, 1fr);
          }
        }
      `}</style>

      {/* Summary */}
      <div className="kc-grid-meta">
        <span className="kc-grid-heading">สินค้าทั้งหมด</span>
        <span className="kc-grid-count">
          {availableCount} / {totalCount} ว่าง
        </span>
      </div>

      {/* Grid */}
      <div className="kc-grid">
        {slots.map((slot) => (
          <ProductCard key={slot.slot_number} slot={slot} onSelect={onSelectSlot} />
        ))}
      </div>
    </>
  );
}