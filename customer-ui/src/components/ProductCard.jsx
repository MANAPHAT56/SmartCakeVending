/**
 * ProductCard.jsx
 * กดการ์ด → เปิด Detail Modal (ภาพใหญ่ + คำอธิบาย + ปุ่มซื้อ)
 * ไม่มี <style> — CSS ทั้งหมดอยู่ใน App.jsx
 */
export default function ProductCard({ slot, onSelect }) {
  const product   = slot.product;
  const available = product && slot.stock_quantity > 0;
  const lowStock  = available && slot.stock_quantity <= 3;

  return (
    <button
      type="button"
      disabled={!available}
      onClick={() => available && onSelect(slot)}
      className={`kc-card ${available ? 'kc-card--available' : 'kc-card--unavailable'}`}
      aria-label={product ? `${product.name} ราคา ฿${product.price}` : 'ช่องว่าง'}
    >
      {/* IMAGE ZONE */}
      <div className="kc-img-zone">
        {product?.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            draggable={false}
            style={{ filter: available ? 'none' : 'grayscale(0.6) brightness(0.6)' }}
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

        <span className="kc-slot-badge">#{slot.slot_number}</span>

        {!available && (
          <div className="kc-oos-overlay">
            <span className="kc-oos-tag">หมดแล้ว</span>
          </div>
        )}

        {/* ไอคอน zoom hint — แสดงเฉพาะ available */}
        {available && (
          <div className="kc-zoom-hint" aria-hidden>
            <span className="kc-zoom-icon">🔍</span>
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
          style={{ color: available ? 'rgba(255,220,240,0.92)' : 'rgba(200,160,190,0.38)' }}
        >
          {product?.name ?? 'ว่าง'}
        </p>
        <div className="kc-price-row">
          <p className={`kc-price ${available ? 'kc-price--available' : 'kc-price--unavailable'}`}>
            {product ? `฿${product.price.toLocaleString()}` : '—'}
          </p>
          {available && (
            <span
              className="kc-stock-count"
              style={{ color: lowStock ? 'rgba(255,180,60,0.85)' : 'rgba(160,120,180,0.5)' }}
            >
              {slot.stock_quantity.toLocaleString()} ชิ้น
            </span>
          )}
        </div>
      </div>
    </button>
  );
}