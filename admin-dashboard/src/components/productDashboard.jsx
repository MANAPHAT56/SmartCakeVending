import { useEffect, useState, useRef } from 'react';
import { fetchProducts, deleteProduct, restoreProduct, createProduct, updateProduct, uploadFileToS3 } from '../api/adminApi';
import Navbar from './Navbar';

// ─── Edit / Create Modal ──────────────────────────────────────────────────────
function formatMoney(value) {
  return Number(value ?? 0).toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function ProductModal({ product, onClose, onSaved }) {
  const isEdit = Boolean(product);
  const [form, setForm] = useState({
    name:        product?.name        ?? '',
    price:       product?.price       ?? '',
    description: product?.description ?? '',
    image_url:   product?.image_url   ?? '',
  });
  const [imageFile, setImageFile]   = useState(null);
  const [preview,   setPreview]     = useState(product?.image_url ?? null);
  const [saving,    setSaving]      = useState(false);
  const [error,     setError]       = useState(null);
  const fileRef = useRef();

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setImageFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) return setError('กรุณากรอกชื่อสินค้า');
    if (!form.price || isNaN(Number(form.price))) return setError('กรุณากรอกราคาที่ถูกต้อง');

    try {
      setSaving(true);
      setError(null);

      let imageUrl = form.image_url;
      if (imageFile) {
        imageUrl = await uploadFileToS3(imageFile);
      }

      const payload = {
        name:        form.name.trim(),
        price:       Number(form.price),
        description: form.description.trim(),
        image_url:   imageUrl,
      };

      if (isEdit) {
        await updateProduct(product.id, payload);
      } else {
        await createProduct(payload);
      }

      onSaved();
    } catch (err) {
      setError(err.message || 'บันทึกไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cb-secondary/40 px-6 py-4">
          <h2 className="text-base font-semibold text-cb-ink">
            {isEdit ? 'แก้ไขสินค้า' : 'เพิ่มสินค้าใหม่'}
          </h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-cb-ink-faint hover:bg-cb-bg-soft hover:text-cb-ink transition-colors">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">

          {/* Image upload */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-cb-ink-soft">รูปภาพสินค้า</label>
            <div
              onClick={() => fileRef.current?.click()}
              className="group relative flex h-36 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-200 bg-cb-bg-soft transition-colors hover:border-indigo-400 hover:bg-indigo-50"
            >
              {preview ? (
                <>
                  <img src={preview} alt="preview" className="h-full w-full object-contain p-2" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                    <span className="text-xs font-medium text-white">เปลี่ยนรูป</span>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center gap-2 text-cb-ink-faint">
                  <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span className="text-xs">คลิกเพื่ออัปโหลดรูปภาพ</span>
                </div>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
            <p className="mt-1 text-xs text-cb-ink-faint">หรือใส่ URL รูปภาพด้านล่าง</p>
            <input
              type="url"
              placeholder="https://example.com/image.jpg"
              value={form.image_url}
              onChange={set('image_url')}
              onBlur={(e) => { if (e.target.value && !imageFile) setPreview(e.target.value); }}
              className="mt-1 w-full rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur px-3 py-2 text-sm text-cb-ink placeholder:text-cb-ink-faint focus:border-cb-primary focus:outline-none focus:ring-1 focus:ring-cb-primary"
            />
          </div>

          {/* Name */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-cb-ink-soft">ชื่อสินค้า <span className="text-red-500">*</span></label>
            <input
              type="text"
              placeholder="กรอกชื่อสินค้า"
              value={form.name}
              onChange={set('name')}
              className="w-full rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur px-3 py-2 text-sm text-cb-ink placeholder:text-cb-ink-faint focus:border-cb-primary focus:outline-none focus:ring-1 focus:ring-cb-primary"
            />
          </div>

          {/* Price */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-cb-ink-soft">ราคา (฿) <span className="text-red-500">*</span></label>
            <input
              type="number"
              placeholder="0.00"
              value={form.price}
              onChange={set('price')}
              min={0}
              step={0.01}
              className="w-full rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur px-3 py-2 text-sm text-cb-ink placeholder:text-cb-ink-faint focus:border-cb-primary focus:outline-none focus:ring-1 focus:ring-cb-primary"
            />
          </div>

          {isEdit && (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-cb-primary-deep">Sales Analytics</p>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-cb-ink-soft">Total Sold</dt>
                  <dd className="font-bold text-cb-ink">{product.sales_count ?? 0}</dd>
                </div>
                <div>
                  <dt className="text-cb-ink-soft">Total Revenue</dt>
                  <dd className="font-bold text-cb-primary-deep">฿{formatMoney(product.total_revenue)}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-cb-ink-soft">Current Price</dt>
                  <dd className="font-semibold text-cb-ink">฿{formatMoney(product.price)}</dd>
                </div>
              </dl>
            </div>
          )}

          {/* Description */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-cb-ink-soft">คำอธิบายสินค้า</label>
            <textarea
              placeholder="อธิบายสินค้าเพิ่มเติม..."
              value={form.description}
              onChange={set('description')}
              rows={3}
              className="w-full resize-none rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur px-3 py-2 text-sm text-cb-ink placeholder:text-cb-ink-faint focus:border-cb-primary focus:outline-none focus:ring-1 focus:ring-cb-primary"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 border border-red-100">{error}</p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-cb-secondary/40 px-6 py-4">
          <button
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur px-4 py-2 text-sm font-medium text-cb-ink-soft hover:bg-cb-bg-soft transition-colors disabled:opacity-50"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors disabled:opacity-60"
          >
            {saving && (
              <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
            )}
            {saving ? 'กำลังบันทึก...' : isEdit ? 'บันทึกการแก้ไข' : 'สร้างสินค้า'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Product Card ─────────────────────────────────────────────────────────────
function ProductCard({ product, onEdit, onDelete, onRestore }) {
  return (
    <div
      className={`group flex flex-col rounded-3xl border border-cb-secondary/60 bg-white shadow-[var(--shadow-cb-sm)] shadow-sm transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 ${
        product.is_deleted ? 'border-red-200 opacity-60' : 'border-slate-150'
      }`}
    >
      {/* Image — fixed compact height */}
      <div className="relative overflow-hidden rounded-t-xl bg-cb-bg-soft h-40">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <svg className="h-10 w-10 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}
        {product.is_deleted && (
          <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-semibold text-white shadow">
            ถูกลบ
          </span>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col p-3 gap-1">
        <p className="text-sm font-semibold text-cb-ink line-clamp-1 leading-snug">{product.name}</p>
        <p className="text-[11px] text-cb-ink-faint line-clamp-2 leading-relaxed flex-1">
          {product.description || 'ไม่มีคำอธิบาย'}
        </p>

        <div className="mt-2 space-y-1 text-[11px] text-cb-ink-soft">
          <p>ขายแล้ว <span className="font-semibold text-cb-ink">{product.sales_count ?? 0}</span> ชิ้น</p>
          <p>รายได้รวม <span className="font-semibold text-cb-primary-deep">฿{formatMoney(product.total_revenue)}</span></p>
        </div>

        <div className="mt-2 flex items-center justify-between">
          <span className="text-base font-bold text-cb-primary-deep tracking-tight">
            ฿{formatMoney(product.price)}
          </span>

          <div className="flex gap-0.5">
            {product.is_deleted ? (
              <button
                onClick={() => onRestore(product.id)}
                className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-emerald-600 border border-emerald-200 hover:bg-emerald-50 transition-colors"
              >
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                กู้คืน
              </button>
            ) : (
              <>
                <button
                  onClick={() => onEdit(product)}
                  className="rounded-md p-1.5 text-cb-ink-faint hover:bg-indigo-50 hover:text-cb-primary-deep transition-colors"
                  title="แก้ไข"
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </button>
                <button
                  onClick={() => onDelete(product.id)}
                  className="rounded-md p-1.5 text-cb-ink-faint hover:bg-red-50 hover:text-red-500 transition-colors"
                  title="ลบ"
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export default function ProductDashboard() {
  const [products,      setProducts]      = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState(null);
  const [notification,  setNotification]  = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [search,        setSearch]        = useState('');
  const [page,          setPage]          = useState(1);
  const [meta,          setMeta]          = useState({ totalPages: 1, total: 0, limit: 12 });
  const [showDeleted,   setShowDeleted]   = useState(false);
  const [sortBy,        setSortBy]        = useState('created_at');
  const [sortOrder,     setSortOrder]     = useState('desc');
  const [modal,         setModal]         = useState(null); // null | 'create' | product-object
  const [refreshing,    setRefreshing]    = useState(false);
  const initialLoadDone = useRef(false);

  const loadProducts = async (currentPage, searchQuery, includeDeleted, sort, order, isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      const result = await fetchProducts(currentPage, 12, searchQuery, includeDeleted, {
        sortBy: sort,
        sortOrder: order,
      });
      setProducts(result.data ?? []);
      setMeta(result.meta ?? { totalPages: 1, total: 0, limit: 12 });
    } catch (err) {
      setError(err.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูลสินค้า');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // โหลดเมื่อ page หรือ showDeleted เปลี่ยน
  useEffect(() => {
    const isRefresh = initialLoadDone.current;
    loadProducts(page, search, showDeleted, sortBy, sortOrder, isRefresh);
    initialLoadDone.current = true;
  }, [page, showDeleted, sortBy, sortOrder]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      const isRefresh = initialLoadDone.current;
      loadProducts(1, search, showDeleted, sortBy, sortOrder, isRefresh);
      initialLoadDone.current = true;
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!notification) return undefined;
    const timer = setTimeout(() => setNotification(null), 4000);
    return () => clearTimeout(timer);
  }, [notification]);

  const handleDelete = (id) => {
    setConfirmAction({
      type: 'delete',
      id,
      title: 'ลบสินค้า',
      description: 'ต้องการลบสินค้าชิ้นนี้ใช่หรือไม่?\n(ประวัติธุรกรรมจะยังคงอยู่ครบถ้วน)',
      execute: async () => {
        setConfirmLoading(true);
        try {
          await deleteProduct(id);
          setNotification('ลบสินค้าเรียบร้อยแล้ว');
          loadProducts(page, search, showDeleted, sortBy, sortOrder, true);
        } catch (err) {
          setError('ลบสินค้าไม่สำเร็จ: ' + err.message);
        } finally {
          setConfirmLoading(false);
          setConfirmAction(null);
        }
      },
    });
  };

  const handleRestore = (id) => {
    setConfirmAction({
      type: 'restore',
      id,
      title: 'กู้คืนสินค้า',
      description: 'ต้องการกู้คืนสินค้าชิ้นนี้ใช่หรือไม่?',
      execute: async () => {
        setConfirmLoading(true);
        try {
          await restoreProduct(id);
          setNotification('กู้คืนสินค้าสำเร็จ');
          loadProducts(page, search, showDeleted, sortBy, sortOrder, true);
        } catch (err) {
          setError('กู้คืนสินค้าไม่สำเร็จ: ' + err.message);
        } finally {
          setConfirmLoading(false);
          setConfirmAction(null);
        }
      },
    });
  };

  const handleModalSaved = () => {
    setModal(null);
    loadProducts(page, search, showDeleted, sortBy, sortOrder, true);
  };

  const confirmButtonLabel = confirmAction?.type === 'delete' ? 'ลบสินค้า' : 'กู้คืนสินค้า';
  const confirmButtonClass = confirmAction?.type === 'delete'
    ? 'flex-1 rounded-lg bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition disabled:opacity-40 disabled:cursor-not-allowed'
    : 'flex-1 rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <div className="min-h-screen cb-page-bg">
      <Navbar />

      {/* Modal */}
      {modal !== null && (
        <ProductModal
          product={modal === 'create' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={handleModalSaved}
        />
      )}

      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="p-6">
              <h3 className="text-lg font-bold text-cb-ink">{confirmAction.title}</h3>
              <p className="mt-3 whitespace-pre-line text-sm text-cb-ink-soft">{confirmAction.description}</p>
            </div>
            <div className="flex gap-3 bg-cb-bg-soft px-6 py-4">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="flex-1 rounded-lg border-2 border-cb-secondary bg-white py-2.5 text-sm font-medium text-cb-ink hover:bg-cb-bg-soft transition"
                disabled={confirmLoading}
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={confirmAction.execute}
                disabled={confirmLoading}
                className={confirmButtonClass}
              >
                {confirmLoading ? 'กำลังดำเนินการ...' : confirmButtonLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 pb-24">

        {/* Header */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-cb-ink">คลังสินค้า</h1>
              {refreshing && (
                <svg className="h-4 w-4 animate-spin text-cb-ink-soft" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
              )}
            </div>
            <p className="text-xs text-cb-ink-faint mt-0.5">
              {meta.total > 0 ? `${meta.total} รายการ` : 'จัดการสินค้าสำหรับตู้เวนดิ้ง'}
            </p>
          </div>
          <button
            onClick={() => setModal('create')}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 active:scale-[0.98] transition-all"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            เพิ่มสินค้าใหม่
          </button>
        </div>

        {notification && (
          <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 shadow-sm">
            {notification}
          </div>
        )}

        {/* Search + filter bar */}
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
          {/* ✅ เปลี่ยนจาก <form> เป็น <div> และเอาปุ่มค้นหาออก */}
          <div className="flex flex-1">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="ค้นหาชื่อสินค้า..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-cb-secondary/60 bg-white/85 backdrop-blur py-2 pl-9 pr-4 text-sm shadow-sm focus:border-cb-primary focus:outline-none focus:ring-1 focus:ring-cb-primary"
              />
              <svg className="absolute left-3 top-2.5 h-4 w-4 text-slate-350" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          <select
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [field, order] = e.target.value.split(':');
              setSortBy(field);
              setSortOrder(order);
              setPage(1);
            }}
            className="rounded-xl border border-cb-secondary/60 bg-white/85 backdrop-blur px-3 py-2 text-xs text-cb-ink focus:border-cb-primary focus:outline-none focus:ring-1 focus:ring-cb-primary"
          >
            <option value="created_at:desc">ใหม่สุด</option>
            <option value="sales_count:desc">ขายดีสุด</option>
            <option value="total_revenue:desc">รายได้สูงสุด</option>
            <option value="price:asc">ราคาต่ำ → สูง</option>
            <option value="price:desc">ราคาสูง → ต่ำ</option>
            <option value="name:asc">ชื่อ A–Z</option>
          </select>

          <button
            onClick={() => { setShowDeleted((v) => !v); setPage(1); }}
            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              showDeleted
                ? 'border-red-300 bg-red-50 text-red-600 hover:bg-red-100'
                : 'border-cb-secondary/60 bg-white/85 backdrop-blur text-cb-ink-soft hover:bg-cb-bg-soft'
            }`}
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            {showDeleted ? 'ซ่อนสินค้าที่ลบแล้ว' : 'แสดงสินค้าที่ลบแล้ว'}
          </button>
        </div>

        {/* Deleted mode banner */}
        {showDeleted && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-700">
            <svg className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 100 20A10 10 0 0012 2z" />
            </svg>
            กำลังแสดงสินค้าที่ถูกลบแล้วด้วย — กด "กู้คืน" เพื่อนำสินค้ากลับมาใช้งาน
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-56 animate-pulse rounded-xl bg-white border border-cb-secondary/40" />
            ))}
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700 border border-red-100">{error}</div>
        )}

        {/* Empty state */}
        {!loading && !error && products.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-cb-secondary/60 bg-white/85 backdrop-blur py-20 text-center">
            <svg className="h-12 w-12 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            <p className="text-sm text-cb-ink-faint">ไม่พบรายการสินค้า</p>
            <button
              onClick={() => setModal('create')}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              เพิ่มสินค้าแรก
            </button>
          </div>
        )}

        {/* Product grid — 2 col mobile, 3 col sm, 4 col md+, 5 col xl */}
        {!loading && !error && products.length > 0 && (
          <>
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onEdit={(p) => setModal(p)}
                  onDelete={handleDelete}
                  onRestore={handleRestore}
                />
              ))}
            </div>

            {/* Pagination */}
            {meta.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <button
                  disabled={page === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur px-3 py-1.5 text-sm font-medium text-cb-ink-soft hover:bg-cb-bg-soft disabled:opacity-40 transition-colors"
                >
                  ← ก่อนหน้า
                </button>
                <span className="text-xs text-cb-ink-soft px-2">
                  {page} / {meta.totalPages}
                </span>
                <button
                  disabled={page === meta.totalPages}
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  className="rounded-lg border border-cb-secondary/60 bg-white/85 backdrop-blur px-3 py-1.5 text-sm font-medium text-cb-ink-soft hover:bg-cb-bg-soft disabled:opacity-40 transition-colors"
                >
                  ถัดไป →
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}