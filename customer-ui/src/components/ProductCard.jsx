/**
 * ProductCard.jsx
 * ไม่มี <style> ในนี้แล้ว — CSS ทั้งหมดอยู่ใน App.jsx
 * ใช้ class ที่ define ใน App.jsx เท่านั้น
 */
export default function ProductCard({ slot, onSelect }) {
  const product   = slot.product;
  const available = product && slot.stock_quantity > 0;
  const lowStock  = available && slot.stock_quantity <= 2;

  return (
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
                  ? 'drop-shadow(0 3px 8px rgba(255,100,180,0.4))'
                  : 'grayscale(1) opacity(0.3)',
              }}
            >
              {available ? '🍰' : '📦'}
            </span>
          </div>
        )}
        <span className="kc-slot-badge">{slot.slot_number}</span>
        {!available && (
          <div className="kc-oos-overlay">
            <span className="kc-oos-tag">หมดแล้ว</span>
          </div>
        )}
      </div>

      {/* INFO ZONE */}
      <div className="kc-info">
        {lowStock && (
          <span className="kc-lowstock-tag">⚡ เหลือน้อย</span>
        )}
        <p
          className="kc-name"
          style={{ color: available ? 'rgba(255,220,240,0.92)' : 'rgba(200,160,190,0.4)' }}
        >
          {product?.name ?? 'ว่าง'}
        </p>
        <div className="kc-price-row">
          <p className={`kc-price ${available ? 'kc-price--available' : 'kc-price--unavailable'}`}>
            {product ? `฿${product.price.toFixed(0)}` : '—'}
          </p>
          {available && (
            <span
              className="kc-stock-count"
              style={{ color: lowStock ? 'rgba(255,180,60,0.8)' : 'rgba(160,120,180,0.5)' }}
            >
              {slot.stock_quantity} ชิ้น
            </span>
          )}
        </div>
      </div>
    </button>
  );
}