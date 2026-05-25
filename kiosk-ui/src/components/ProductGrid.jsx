/**
 * ProductGrid.jsx — responsive fix
 *
 * Breakpoints:
 *  - มือถือ portrait  (≤600px)  → 2 คอลัมน์, rows auto
 *  - มือถือ landscape (≤900px)  → 3 คอลัมน์, rows auto (scroll ได้)
 *  - Tablet           (≤1200px) → 3 คอลัมน์
 *  - Kiosk 1080×1920            → 3 คอลัมน์, gridTemplateRows fill screen
 */
import ProductCard from './ProductCard';

export default function ProductGrid({ slots, onSelectSlot }) {
  return (
    <>
      <style>{`
        .kc-grid {
          display: grid;
          gap: clamp(8px, 1.4vw, 20px);
          width: 100%;
          /* mobile-first: 2 columns, rows auto-size */
          grid-template-columns: repeat(2, 1fr);
          grid-auto-rows: minmax(200px, auto);
          height: auto;
        }

        /* landscape phone & tablet → 3 columns */
        @media (min-width: 600px) {
          .kc-grid {
            grid-template-columns: repeat(3, 1fr);
          }
        }

        /* kiosk portrait 1080×1920 — fill the container height exactly */
        @media (min-width: 1000px) and (min-height: 1600px) {
          .kc-grid {
            grid-template-columns: repeat(3, 1fr);
            /* 12 slots → 4 rows; fill parent height */
            grid-template-rows: repeat(4, 1fr);
            grid-auto-rows: unset;
            height: 100%;
          }
        }

        /* desktop / wide tablet → 3-4 columns, auto height */
        @media (min-width: 1000px) and (max-height: 1599px) {
          .kc-grid {
            grid-template-columns: repeat(3, 1fr);
            grid-auto-rows: minmax(260px, auto);
            height: auto;
          }
        }
        @media (min-width: 1400px) {
          .kc-grid {
            grid-template-columns: repeat(4, 1fr);
          }
        }
      `}</style>

      <div className="kc-grid">
        {slots.map((slot) => (
          <ProductCard key={slot.slot_number} slot={slot} onSelect={onSelectSlot} />
        ))}
      </div>
    </>
  );
}