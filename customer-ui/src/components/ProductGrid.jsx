/**
 * ProductGrid.jsx
 * ไม่มี <style> — CSS ทั้งหมดอยู่ใน App.jsx
 */
import ProductCard from './ProductCard';

export default function ProductGrid({ slots, onSelectSlot }) {
  const available = slots.filter(s => s.product && s.stock_quantity > 0).length;

  return (
    <div>
      <div className="kc-grid-meta">
        <span className="kc-grid-heading">สินค้าทั้งหมด</span>
        <span className="kc-grid-count">{available} / {slots.length} ว่าง</span>
      </div>
      <div className="kc-product-grid">
        {slots.map((slot) => (
          <ProductCard key={slot.slot_number} slot={slot} onSelect={onSelectSlot} />
        ))}
      </div>
    </div>
  );
}