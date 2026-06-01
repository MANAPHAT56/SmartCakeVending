/**
 * ProductDetailModal.jsx
 *
 * Flow: ProductCard → ProductDetailModal → PaymentModal
 *
 * Layout:
 *   mobile  (<600px) : bottom sheet เต็มกว้าง, ภาพ 100% ด้านบน 45vh
 *   tablet+ (≥600px) : centered modal max-width 480px, ภาพ 48% ด้านบน
 *
 * ใช้ CSS-in-JS string (DETAIL_STYLES) เหมือน PaymentModal เพื่อ encapsulate
 */
export default function ProductDetailModal({ slot, onClose, onBuy }) {
  const product  = slot?.product;
  const lowStock = slot?.stock_quantity > 0 && slot?.stock_quantity <= 3;

  if (!product) return null;

  return (
    <>
      <style>{DETAIL_STYLES}</style>

      {/* Overlay — กดนอก = ปิด */}
      <div className="kcd-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={product.name}>

        <div className="kcd-sheet" onClick={e => e.stopPropagation()}>

          {/* Handle bar (mobile swipe affordance) */}
          <div className="kcd-handle" aria-hidden />

          {/* ── ภาพ ── */}
          <div className="kcd-hero">
            {product.image_url ? (
              <img
                src={product.image_url}
                alt={product.name}
                className="kcd-hero-img"
                draggable={false}
              />
            ) : (
              <div className="kcd-hero-placeholder">
                <span className="kcd-hero-emoji">🍰</span>
              </div>
            )}

            {/* ปุ่มปิด ซ้อนบนภาพ */}
            <button
              type="button"
              className="kcd-close-btn"
              onClick={onClose}
              aria-label="ปิด"
            >
              ✕
            </button>

            {/* slot badge บนภาพ */}
            <span className="kcd-slot-badge">#{slot.slot_number}</span>
          </div>

          {/* ── Info ── */}
          <div className="kcd-body">

            {lowStock && (
              <span className="kcd-lowstock-tag">⚡ เหลือน้อย · {slot.stock_quantity} ชิ้น</span>
            )}

            <h2 className="kcd-name">{product.name}</h2>

            {product.description && (
              <p className="kcd-desc">{product.description}</p>
            )}

            {/* Stock info (ไม่ low stock) */}
            {!lowStock && (
              <p className="kcd-stock">
                🏪 มีสินค้า {slot.stock_quantity.toLocaleString()} ชิ้น
              </p>
            )}

            {/* Price + Buy row */}
            <div className="kcd-action-row">
              <div className="kcd-price-block">
                <span className="kcd-price-label">ราคา</span>
                <span className="kcd-price-value">฿{product.price.toLocaleString()}</span>
              </div>

              <button
                type="button"
                className="kcd-buy-btn"
                onClick={() => onBuy(slot)}
              >
                🛒 ซื้อเลย
              </button>
            </div>
          </div>

        </div>
      </div>
    </>
  );
}

/* ─────────────────────────────────────────────────
   STYLES
───────────────────────────────────────────────── */
const DETAIL_STYLES = `
  @keyframes kcdSlideUp  { from{transform:translateY(100%);opacity:0} to{transform:translateY(0);opacity:1} }
  @keyframes kcdScaleIn  { from{transform:scale(0.93) translateY(10px);opacity:0} to{transform:scale(1) translateY(0);opacity:1} }
  @keyframes kcdFadeIn   { from{opacity:0} to{opacity:1} }

  /* ── Overlay ── */
  .kcd-overlay {
    position: fixed; inset: 0; z-index: 40;
    display: flex; align-items: flex-end; justify-content: center;
    background: rgba(6,1,14,0.72);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    animation: kcdFadeIn 0.2s ease;
    padding-bottom: env(safe-area-inset-bottom);
  }
  @media (min-width: 600px) {
    .kcd-overlay {
      align-items: center;
      padding: 24px;
    }
  }

  /* ── Sheet ── */
  .kcd-sheet {
    width: 100%;
    max-width: 100%;
    max-height: 92dvh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: linear-gradient(170deg, #1b0530 0%, #280738 100%);
    border: 1.5px solid rgba(255,140,210,0.18);
    border-bottom: none;
    border-radius: 24px 24px 0 0;
    box-shadow: 0 -8px 48px rgba(180,40,140,0.4), 0 -1px 0 rgba(255,140,210,0.08);
    font-family: 'Nunito', sans-serif;
    animation: kcdSlideUp 0.3s cubic-bezier(0.34,1.4,0.64,1);
  }
  @media (min-width: 600px) {
    .kcd-sheet {
      max-width: 480px;
      max-height: min(88vh, calc(100dvh - 48px));
      border-radius: 24px;
      border: 1.5px solid rgba(255,140,210,0.22);
      border-bottom: 1.5px solid rgba(255,140,210,0.22);
      box-shadow: 0 32px 80px rgba(160,30,120,0.45), 0 0 0 1px rgba(255,140,210,0.05);
      animation: kcdScaleIn 0.26s cubic-bezier(0.34,1.4,0.64,1);
    }
  }

  /* ── Handle bar ── */
  .kcd-handle {
    flex-shrink: 0;
    width: 40px; height: 4px;
    background: rgba(255,140,210,0.28);
    border-radius: 2px;
    margin: 12px auto 0;
  }
  @media (min-width: 600px) { .kcd-handle { display: none; } }

  /* ── Hero image zone ── */
  .kcd-hero {
    position: relative;
    flex-shrink: 0;
    /* mobile: 44vw สูงแต่ไม่เกิน 260px */
    height: clamp(190px, 44vw, 260px);
    background: linear-gradient(180deg, rgba(255,80,160,0.06) 0%, rgba(140,40,200,0.1) 100%);
    overflow: hidden;
  }
  @media (min-width: 600px) {
    .kcd-hero {
      /* tablet+: 48% ของ sheet height */
      height: clamp(220px, 40vh, 300px);
    }
  }

  .kcd-hero-img {
    width: 100%; height: 100%;
    object-fit: cover; display: block;
  }

  .kcd-hero-placeholder {
    width: 100%; height: 100%;
    display: flex; align-items: center; justify-content: center;
  }
  .kcd-hero-emoji {
    font-size: clamp(56px, 14vw, 80px);
    filter: drop-shadow(0 4px 12px rgba(255,100,180,0.45));
  }

  /* ปุ่มปิด ซ้อนบนภาพ top-right */
  .kcd-close-btn {
    position: absolute; top: 12px; right: 12px;
    appearance: none;
    width: 38px; height: 38px;
    border-radius: 50%;
    background: rgba(10,2,20,0.55);
    border: 1.5px solid rgba(255,140,210,0.25);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    color: rgba(255,200,230,0.85);
    font-family: 'Nunito', sans-serif;
    font-size: 14px; font-weight: 900;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; touch-action: manipulation;
    transition: background 0.12s, transform 0.1s;
  }
  .kcd-close-btn:active { background: rgba(30,6,50,0.75); transform: scale(0.9); }

  /* slot badge บนภาพ bottom-left */
  .kcd-slot-badge {
    position: absolute; bottom: 10px; left: 10px;
    background: rgba(0,0,0,0.52);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    border: 1px solid rgba(255,140,210,0.25);
    color: rgba(255,200,230,0.88);
    font-size: 10px; font-weight: 900;
    padding: 2px 8px; border-radius: 100px;
    font-family: 'Nunito', sans-serif;
  }

  /* ── Body ── */
  .kcd-body {
    flex: 1 1 0;
    overflow-y: auto;
    padding: 18px 20px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    scrollbar-width: thin;
    scrollbar-color: rgba(255,130,200,0.18) transparent;
    /* push action row to bottom on tall screens */
    justify-content: flex-start;
  }
  @media (min-width: 600px) {
    .kcd-body { padding: 22px 28px; gap: 12px; }
  }

  /* low stock */
  .kcd-lowstock-tag {
    display: inline-flex; align-items: center;
    background: rgba(255,155,35,0.14);
    border: 1px solid rgba(255,155,35,0.38);
    color: rgba(255,190,70,0.95);
    font-size: 11px; font-weight: 900;
    padding: 3px 10px; border-radius: 100px;
    width: fit-content;
    font-family: 'Nunito', sans-serif;
  }

  /* name */
  .kcd-name {
    font-size: clamp(18px, 5vw, 24px);
    font-weight: 900; line-height: 1.25;
    color: rgba(255,225,242,0.95);
    margin: 0;
  }

  /* description */
  .kcd-desc {
    font-size: clamp(13px, 3vw, 15px);
    font-weight: 700;
    color: rgba(200,150,185,0.7);
    line-height: 1.6;
    margin: 0;
  }

  /* stock count */
  .kcd-stock {
    font-size: 12px; font-weight: 700;
    color: rgba(160,120,175,0.5);
    margin: 0;
  }

  /* ── Action row ── */
  .kcd-action-row {
    margin-top: auto;
    padding-top: 14px;
    border-top: 1px solid rgba(255,140,210,0.1);
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .kcd-price-block {
    display: flex; flex-direction: column; gap: 1px;
    flex-shrink: 0;
  }
  .kcd-price-label {
    font-size: 11px; font-weight: 700;
    color: rgba(200,140,180,0.5);
    font-family: 'Nunito', sans-serif;
  }
  .kcd-price-value {
    font-size: clamp(22px, 6vw, 30px);
    font-weight: 900; line-height: 1;
    background: linear-gradient(90deg, #ff82c8, #d060e8);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  /* Buy button */
  .kcd-buy-btn {
    flex: 1;
    appearance: none;
    background: linear-gradient(135deg, #ff5ca8, #c030c0);
    color: white;
    border: none;
    border-radius: 16px;
    font-family: 'Nunito', sans-serif;
    font-weight: 900;
    font-size: clamp(15px, 4vw, 18px);
    padding: 0 20px;
    height: 52px;
    cursor: pointer;
    box-shadow: 0 6px 22px rgba(200,50,180,0.42);
    touch-action: manipulation;
    transition: transform 0.1s ease, box-shadow 0.1s ease;
    white-space: nowrap;
  }
  .kcd-buy-btn:active {
    transform: scale(0.96);
    box-shadow: 0 2px 10px rgba(200,50,180,0.3);
  }
  @media (hover: hover) and (pointer: fine) {
    .kcd-buy-btn:hover {
      box-shadow: 0 10px 28px rgba(200,50,180,0.55);
    }
  }
`;