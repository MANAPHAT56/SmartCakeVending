import ProductCard from './ProductCard';

export default function ProductGrid({ slots, onSelectSlot }) {
  return (
    <div className="grid h-full grid-cols-3 grid-rows-4 gap-4">
      {slots.map((slot) => (
        <ProductCard key={slot.slot_number} slot={slot} onSelect={onSelectSlot} />
      ))}
    </div>
  );
}
