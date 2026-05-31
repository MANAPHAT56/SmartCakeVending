/**
 * ProductGrid.jsx
 * ไม่มี <style> ในนี้แล้ว — CSS ทั้งหมดอยู่ใน App.jsx
 * ใช้ class ที่ define ใน App.jsx เท่านั้น
 */
import ProductCard from './ProductCard';

export default function ProductGrid({ slots, onSelectSlot }) {
  const availableCount = slots.filter(s => s.product && s.stock_quantity > 0).length;
  const totalCount = slots.length;

  return (
    <div>
      <div className="kc-grid-meta">
        <span className="kc-grid-heading">สินค้าทั้งหมด</span>
        <span className="kc-grid-count">{availableCount} / {totalCount} ว่าง</span>
      </div>
      <div className="kc-product-grid">
        {slots.map((slot) => (
          <ProductCard key={slot.slot_number} slot={slot} onSelect={onSelectSlot} />
        ))}
      </div>
    </div>
  );
}