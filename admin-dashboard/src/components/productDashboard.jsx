
// ProductDashboard.jsx
import { useEffect, useState } from 'react';

import {
  fetchProducts,
  deleteProduct,
  restoreProduct,
} from '../api/adminApi';

import Navbar from './Navbar';
import ProductCard from './ProductCard';
import ProductModal from './ProductModal';

const PAGE_SIZE = 9;

export default function ProductDashboard() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [meta, setMeta] = useState({
    totalPages: 1,
    total: 0,
    limit: PAGE_SIZE,
  });

  const [showDeleted, setShowDeleted] = useState(false);

  // null | 'create' | product-object
  const [modal, setModal] = useState(null);

  // ─────────────────────────────────────────────────────
  // LOAD PRODUCTS
  // ─────────────────────────────────────────────────────
  const loadProducts = async (
    currentPage,
    searchQuery,
    includeDeleted
  ) => {
    try {
      setLoading(true);
      setError(null);

      const result = await fetchProducts(
        currentPage,
        PAGE_SIZE,
        searchQuery,
        includeDeleted
      );

      /**
       * Backend response:
       * {
       *   success: true,
       *   data: {
       *     data: [...],
       *     meta: {...}
       *   }
       * }
       */

      const payload = result?.data || {};

      setProducts(payload.data || []);

      setMeta(
        payload.meta || {
          totalPages: 1,
          total: 0,
          limit: PAGE_SIZE,
        }
      );
    } catch (err) {
      setError(
        err.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูลสินค้า'
      );
    } finally {
      setLoading(false);
    }
  };

  // ─────────────────────────────────────────────────────
  // DEBOUNCE SEARCH
  // ─────────────────────────────────────────────────────
  useEffect(() => {
    const debounce = setTimeout(() => {
      loadProducts(page, search, showDeleted);
    }, 500);

    return () => clearTimeout(debounce);
  }, [page, search, showDeleted]);

  // ─────────────────────────────────────────────────────
  // HANDLERS
  // ─────────────────────────────────────────────────────
  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      'ต้องการลบสินค้าชิ้นนี้ใช่หรือไม่?\n(ประวัติธุรกรรมจะยังคงอยู่ครบถ้วน)'
    );

    if (!confirmed) return;

    try {
      await deleteProduct(id);
      loadProducts(page, search, showDeleted);
    } catch (err) {
      alert('ลบสินค้าไม่สำเร็จ: ' + err.message);
    }
  };

  const handleRestore = async (id) => {
    const confirmed = window.confirm(
      'ต้องการกู้คืนสินค้าชิ้นนี้ใช่หรือไม่?'
    );

    if (!confirmed) return;

    try {
      await restoreProduct(id);
      loadProducts(page, search, showDeleted);
    } catch (err) {
      alert('กู้คืนสินค้าไม่สำเร็จ: ' + err.message);
    }
  };

  const handleModalSaved = () => {
    setModal(null);
    loadProducts(page, search, showDeleted);
  };

  // ─────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      {/* Modal */}
      {modal !== null && (
        <ProductModal
          product={modal === 'create' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={handleModalSaved}
        />
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 pb-24">

        {/* Header */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              คลังสินค้า
            </h1>

            <p className="mt-0.5 text-xs text-slate-400">
              {meta.total > 0
                ? `${meta.total} รายการ`
                : 'จัดการสินค้าสำหรับตู้เวนดิ้ง'}
            </p>
          </div>

          <button
            onClick={() => setModal('create')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-[0.98]"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>

            เพิ่มสินค้าใหม่
          </button>
        </div>

        {/* Search + Filter */}
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">

          {/* Search */}
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="ค้นหาชื่อสินค้า..."
              value={search}
              onChange={handleSearchChange}
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />

            <svg
              className="absolute left-3 top-2.5 h-4 w-4 text-slate-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>

          {/* Deleted toggle */}
          <button
            onClick={() => {
              setShowDeleted((v) => !v);
              setPage(1);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              showDeleted
                ? 'border-red-300 bg-red-50 text-red-600 hover:bg-red-100'
                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
            }`}
          >
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>

            {showDeleted
              ? 'ซ่อนสินค้าที่ลบแล้ว'
              : 'แสดงสินค้าที่ลบแล้ว'}
          </button>
        </div>

        {/* Deleted Banner */}
        {showDeleted && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-700">
            <svg
              className="h-3.5 w-3.5 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 100 20A10 10 0 0012 2z"
              />
            </svg>

            กำลังแสดงสินค้าที่ถูกลบแล้วด้วย — กด "กู้คืน"
            เพื่อนำสินค้ากลับมาใช้งาน
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {[...Array(PAGE_SIZE)].map((_, i) => (
              <div
                key={i}
                className="h-56 animate-pulse rounded-xl border border-slate-100 bg-white"
              />
            ))}
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Empty */}
        {!loading && !error && products.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-white py-20 text-center">
            <svg
              className="h-12 w-12 text-slate-200"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1}
                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
              />
            </svg>

            <p className="text-sm text-slate-400">
              ไม่พบรายการสินค้า
            </p>

            <button
              onClick={() => setModal('create')}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              เพิ่มสินค้าแรก
            </button>
          </div>
        )}

        {/* Product Grid */}
        {!loading && !error && products.length > 0 && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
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
                  onClick={() =>
                    setPage((p) => Math.max(1, p - 1))
                  }
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
                >
                  ← ก่อนหน้า
                </button>

                <span className="px-2 text-xs text-slate-500">
                  {page} / {meta.totalPages}
                </span>

                <button
                  disabled={page === meta.totalPages}
                  onClick={() =>
                    setPage((p) =>
                      Math.min(meta.totalPages, p + 1)
                    )
                  }
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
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
