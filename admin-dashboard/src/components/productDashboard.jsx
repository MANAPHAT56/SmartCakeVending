// ProductDashboard.jsx
import { useEffect, useState } from 'react';
import { fetchProducts, deleteProduct } from '../api/adminApi'; // เช็คชื่อฟังก์ชันและ path ให้ตรงกับโปรเจกต์ของคุณนะครับ
import Navbar from './Navbar';

export default function ProductDashboard() {
  // เริ่มต้นให้เป็น Array ว่างเสมอ เพื่อป้องกัน .length พังตั้งแต่โหลดหน้าแรก
  const [products, setProducts] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // State สำหรับการค้นหาและการแบ่งหน้า (Pagination)
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ totalPages: 1, total: 0, limit: 9 });

  // ฟังก์ชันดึงข้อมูลสินค้าจาก API
  const loadProducts = async (currentPage, searchQuery) => {
    try {
      setLoading(true);
      setError(null);
      
      // ส่งค่า page, limit, search ไปที่ API หลังบ้าน
      const response = await fetchProducts(currentPage, 9, searchQuery);
      
      // ตรวจสอบโครงสร้างข้อมูลที่ส่งมา (รองรับทั้ง response.data หรือแกะมาแล้ว)
      const resultData = response?.data || response;
      
      if (resultData && Array.isArray(resultData.data)) {
        setProducts(resultData.data); // เซ็ตเฉพาะอาเรย์สินค้าข้างใน [ ... ]
        setMeta(resultData.meta || { totalPages: 1, total: resultData.data.length });
      } else if (Array.isArray(resultData)) {
        // เผื่อกรณี API เก่าส่งกลับมาเป็น Array ตรงๆ
        setProducts(resultData);
        setMeta({ totalPages: 1, total: resultData.length });
      } else {
        setProducts([]);
      }
    } catch (err) {
      setError(err.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูลสินค้า');
    } finally {
      setLoading(false);
    }
  };

  // ดึงข้อมูลใหม่ทุกครั้งที่ หน้าปัจจุบัน (page) เปลี่ยนไป
  useEffect(() => {
    loadProducts(page, search);
  }, [page]);

  // จัดการเมื่อกดปุ่มค้นหา
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1); // รีเซ็ตกลับไปหน้า 1 เสมอเมื่อค้นหาคำใหม่
    loadProducts(1, search);
  };

  // จัดการลบสินค้า
  const handleDelete = async (id) => {
    if (!window.confirm('คุณต้องการลบสินค้าชิ้นนี้ใช่หรือไม่? (การลบจะไม่กระทบกับสินค้าที่อยู่ในตู้แล้ว)')) return;
    try {
      await deleteProduct(id);
      // เมื่อลบเสร็จให้โหลดข้อมูลหน้าเดิมซ้ำอีกครั้ง
      loadProducts(page, search);
    } catch (err) {
      alert('ลบสินค้าไม่สำเร็จ: ' + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-6 pb-24">
        {/* หัวข้อ & ปุ่มเพิ่มสินค้า */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">คลังจัดการสินค้าทั้งหมด</h1>
            <p className="text-sm text-slate-500">สร้างและแก้ไขรายการสินค้าส่วนกลางเพื่อนำไปจัดใส่ตู้เวนดิ้ง</p>
          </div>
          <button 
            onClick={() => alert('เปิดโมดอลหรือลิงก์ไปหน้าสร้างสินค้าใหม่')}
            className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 active:scale-[0.98]"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            เพิ่มสินค้าใหม่
          </button>
        </div>

        {/* ฟอร์มค้นหาสินค้า */}
        <form onSubmit={handleSearchSubmit} className="mb-6 flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="ค้นหาชื่อสินค้า..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
            <svg className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
          >
            ค้นหา
          </button>
        </form>

        {/* แสดงสถานะ Loading */}
        {loading && (
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl bg-white border border-slate-200" />
            ))}
          </div>
        )}

        {/* แสดงข้อความแจ้งเตือน Error */}
        {error && !loading && (
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700 border border-red-100">
            {error}
          </div>
        )}

        {/* ป้องกันบั๊กตัวเลขด้วยการใช้ ?.length ในการตรวจเช็คข้อมูล */}
        {!loading && !error && (!products || products.length === 0) && (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200">
            <p className="text-slate-400 text-sm">ไม่พบรายการสินค้าในระบบ</p>
          </div>
        )}

        {/* ส่วนแสดงตาราง/การ์ดรายการสินค้า */}
        {!loading && !error && products && products.length > 0 && (
          <>
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
              {products.map((product) => (
                <div 
                  key={product.id} 
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
                >
                  {/* รูปภาพสินค้า */}
                  <div className="mb-3 flex aspect-square w-full items-center justify-center rounded-xl bg-slate-50 border overflow-hidden">
                    {product.imageUrl || product.image_url ? (
                      <img 
                        src={product.imageUrl || product.image_url} 
                        alt={product.name} 
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-xs text-slate-400">ไม่มีรูปภาพ</span>
                    )}
                  </div>

                  {/* รายละเอียด */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-semibold text-slate-800 line-clamp-1">{product.name}</h3>
                      <p className="mt-1 text-xs text-slate-400 line-clamp-2 min-h-[32px]">
                        {product.description || 'ไม่มีคำอธิบายสินค้า'}
                      </p>
                    </div>
                    
                    <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-lg font-bold text-indigo-600">{product.price} ฿</span>
                      
                      {/* ปุ่มจัดการ */}
                      <div className="flex gap-1">
                        <button 
                          onClick={() => alert(`แก้ไข ID: ${product.id}`)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                          title="แก้ไขสินค้า"
                        >
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                          </svg>
                        </button>
                        <button 
                          onClick={() => handleDelete(product.id)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                          title="ลบสินค้า"
                        >
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* ── ส่วนปุ่มควบคุมการเปลี่ยนหน้า (Pagination UI) ── */}
            {meta.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <button
                  disabled={page === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white"
                >
                  ก่อนหน้า
                </button>
                <span className="text-sm font-medium text-slate-600 mx-2">
                  หน้า {page} จาก {meta.totalPages}
                </span>
                <button
                  disabled={page === meta.totalPages}
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white"
                >
                  ถัดไป
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}