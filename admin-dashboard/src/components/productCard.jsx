
// ProductCard.jsx
export default function ProductCard({
  product,
  onEdit,
  onDelete,
  onRestore,
}) {
  return (
    <div
      className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
        product.is_deleted
          ? 'border-red-200 opacity-80'
          : 'border-slate-200'
      }`}
    >
      {/* IMAGE */}
      <div className="aspect-square overflow-hidden bg-slate-100">
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={(e) => {
            e.currentTarget.src =
              'https://placehold.co/600x600?text=No+Image';
          }}
        />
      </div>

      {/* CONTENT */}
      <div className="p-3">
        <div className="mb-1 flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-sm font-semibold text-slate-800">
            {product.name}
          </h3>

          {product.is_deleted && (
            <span className="shrink-0 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-medium text-red-600">
              ลบแล้ว
            </span>
          )}
        </div>

        <p className="mb-2 text-lg font-bold text-indigo-600">
          ฿{Number(product.price).toLocaleString()}
        </p>

        <p className="mb-4 line-clamp-2 min-h-[40px] text-xs text-slate-500">
          {product.description || 'ไม่มีรายละเอียด'}
        </p>

        <div className="flex gap-2">
          {!product.is_deleted ? (
            <>
              <button
                onClick={() => onEdit(product)}
                className="flex-1 rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200"
              >
                แก้ไข
              </button>

              <button
                onClick={() => onDelete(product.id)}
                className="flex-1 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-100"
              >
                ลบ
              </button>
            </>
          ) : (
            <button
              onClick={() => onRestore(product.id)}
              className="w-full rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-600 transition-colors hover:bg-emerald-100"
            >
              กู้คืนสินค้า
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

