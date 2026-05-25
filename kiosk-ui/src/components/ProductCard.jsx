export default function ProductCard({ slot, onSelect }) {
  const product = slot.product;
  const available = product && slot.stock_quantity > 0;

  return (
    <button
      type="button"
      disabled={!available}
      onClick={() => available && onSelect(slot)}
      className={`flex h-full w-full flex-col overflow-hidden rounded-2xl border-2 text-left transition active:scale-[0.98] ${
        available
          ? 'border-slate-600 bg-slate-800 hover:border-cyan-400'
          : 'cursor-not-allowed border-slate-700 bg-slate-900/80 opacity-50'
      }`}
    >
      <div className="relative flex-1 bg-slate-950">
        {product?.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="h-full w-full object-cover"
            draggable={false}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-4xl text-slate-600">
            {available ? '📦' : '—'}
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-lg bg-black/70 px-3 py-1 text-lg font-bold text-white">
          #{slot.slot_number}
        </span>
      </div>

      <div className="space-y-1 p-4">
        <p className="truncate text-2xl font-bold text-white">
          {product?.name ?? 'ว่าง'}
        </p>
        <div className="flex items-center justify-between">
          <p className="text-xl font-semibold text-cyan-300">
            {product ? `฿${product.price.toFixed(0)}` : '—'}
          </p>
          <p className="text-lg text-slate-400">คงเหลือ {slot.stock_quantity}</p>
        </div>
      </div>
    </button>
  );
}
