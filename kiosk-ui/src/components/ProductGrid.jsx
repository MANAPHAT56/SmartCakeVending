/**
 * ProductGrid.jsx
 *
 * Breakpoints:
 *  - มือถือ portrait  (≤599px)   → 2 คอลัมน์, scroll ได้
 *  - 5×7" / landscape (600–999px) → 2 คอลัมน์, scroll ได้
 *  - Tablet           (1000–1199px)→ 3 คอลัมน์
 *  - Kiosk 1080×1920              → 3 คอลัมน์, 4 rows เต็มหน้าจอ
 *
 * Pagination:
 *  - ถ้า slots > 6 และจอ ≤ 999px → แสดง 6 ต่อหน้า + ปุ่ม prev/next
 *  - kiosk / desktop              → แสดงทั้งหมด (grid เลื่อนได้อยู่แล้ว)
 *
 * แก้ 480×800 portrait:
 *  - grid-auto-rows ใช้ minmax(180px, 38vw) แทน minmax(0,1fr)
 *    เพื่อให้ card มีความสูงที่ชัดเจนและ info bar ไม่ถูกตัด
 *  - gap min 8px → 10px
 */
import { useState } from 'react';
import ProductCard from './ProductCard';

const PAGE_SIZE_MOBILE = 6;

export default function ProductGrid({ slots, onSelectSlot }) {
  const [page, setPage] = useState(0);

  const usePagination =
    typeof window !== 'undefined' && window.innerWidth < 1000 && slots.length > PAGE_SIZE_MOBILE;

  const totalPages = usePagination ? Math.ceil(slots.length / PAGE_SIZE_MOBILE) : 1;
  const visibleSlots = usePagination
    ? slots.slice(page * PAGE_SIZE_MOBILE, (page + 1) * PAGE_SIZE_MOBILE)
    : slots;

  function goTo(p) {
    setPage(Math.max(0, Math.min(p, totalPages - 1)));
  }

  return (
    <>
      <style>{`
        .kc-grid {
          display: grid;
          gap: clamp(10px, 1.4vw, 20px);
          width: 100%;
          grid-template-columns: repeat(2, 1fr);
          /* ✅ แก้หลัก: ใช้ minmax(180px, 38vw) แทน minmax(0,1fr)
             card จะสูงอย่างน้อย 180px เสมอ ไม่ collapse
             38vw ที่ 480px = 182px, portrait ได้ card สี่เหลี่ยมพอดี */
          grid-auto-rows: minmax(180px, 38vw);
          height: auto;
        }

        /* 5×7" และ tablet เล็ก */
        @media (min-width: 600px) and (max-width: 999px) {
          .kc-grid {
            grid-template-columns: repeat(2, 1fr);
            grid-auto-rows: minmax(200px, 32vw);
          }
        }

        /* tablet ≥ 1000px → 3 คอลัมน์ */
        @media (min-width: 1000px) {
          .kc-grid {
            grid-template-columns: repeat(3, 1fr);
            grid-auto-rows: minmax(260px, auto);
          }
        }

        /* kiosk 1080×1920 — เต็มหน้าจอ 4 rows */
        @media (min-width: 1000px) and (min-height: 1600px) {
          .kc-grid {
            grid-template-columns: repeat(3, 1fr);
            grid-template-rows: repeat(4, 1fr);
            grid-auto-rows: unset;
            height: 100%;
          }
        }

        /* wide desktop → 4 คอลัมน์ */
        @media (min-width: 1400px) {
          .kc-grid {
            grid-template-columns: repeat(4, 1fr);
          }
        }

        /* Pagination bar */
        .kc-pagination {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: clamp(8px, 2vw, 20px);
          padding: clamp(10px, 1.5vh, 20px) 0 clamp(6px, 1vh, 12px);
          flex-shrink: 0;
        }

        .kc-page-btn {
          appearance: none;
          -webkit-appearance: none;
          border: 1.5px solid rgba(255,140,210,0.4);
          background: rgba(255,255,255,0.06);
          color: rgba(255,210,240,0.9);
          font-family: 'Nunito', sans-serif;
          font-weight: 900;
          font-size: clamp(13px, 2vw, 20px);
          border-radius: clamp(10px, 1.6vw, 18px);
          padding: clamp(8px, 1.2vh, 14px) clamp(16px, 3vw, 32px);
          cursor: pointer;
          touch-action: manipulation;
          min-height: 48px;
          min-width: 48px;
          transition: background 0.12s;
        }
        .kc-page-btn:active {
          transform: scale(0.96);
          background: rgba(255,140,210,0.15);
        }
        .kc-page-btn:disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }

        .kc-page-info {
          font-family: 'Nunito', sans-serif;
          font-size: clamp(12px, 1.8vw, 18px);
          font-weight: 800;
          color: rgba(200,140,180,0.7);
          min-width: 80px;
          text-align: center;
        }

        .kc-slot-range {
          font-family: 'Nunito', sans-serif;
          font-size: clamp(10px, 1.4vw, 15px);
          font-weight: 700;
          color: rgba(255,180,220,0.4);
          text-align: center;
          padding-bottom: clamp(4px, 0.6vh, 8px);
        }
      `}</style>

      {usePagination && (
        <p className="kc-slot-range">
          ช่อง {page * PAGE_SIZE_MOBILE + 1}–{Math.min((page + 1) * PAGE_SIZE_MOBILE, slots.length)} จาก {slots.length} ช่อง
        </p>
      )}

      <div className="kc-grid">
        {visibleSlots.map((slot) => (
          <ProductCard key={slot.slot_number} slot={slot} onSelect={onSelectSlot} />
        ))}
      </div>

      {usePagination && totalPages > 1 && (
        <div className="kc-pagination">
          <button
            type="button"
            className="kc-page-btn"
            onClick={() => goTo(page - 1)}
            disabled={page === 0}
          >
            ← ก่อนหน้า
          </button>

          <span className="kc-page-info">
            หน้า {page + 1} / {totalPages}
          </span>

          <button
            type="button"
            className="kc-page-btn"
            onClick={() => goTo(page + 1)}
            disabled={page === totalPages - 1}
          >
            ถัดไป →
          </button>
        </div>
      )}
    </>
  );
}