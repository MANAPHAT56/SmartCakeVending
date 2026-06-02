// SlotEditForm.jsx
import { useEffect, useState } from 'react';
import ImageUploadField from './ImageUploadField';
import { updateMachineSlot, uploadFileToS3, fetchProducts } from '../api/adminApi';

const emptyForm = {
  name: '',
  price: '',
  description: '',
  image_url: '',
  stock_quantity: 0,
};

export default function SlotEditForm({ machineUuid, slot, onSaved }) {
  // โหมดของฟอร์ม: 'EXISTING' = เลือกจากที่มีอยู่, 'NEW' = สร้างสินค้าใหม่
  const [mode, setMode] = useState('EXISTING'); 
  const [existingProducts, setExistingProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');

  const [form, setForm] = useState(emptyForm);
  const [pendingFile, setPendingFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [saveError, setSaveError] = useState(null);
  const [success, setSuccess] = useState(false);

  // 1. โหลดรายการสินค้าทั้งหมดในระบบมาเตรียมไว้สำหรับ Dropdown
  useEffect(() => {
    // ดึงข้อมูลหน้าแรกมาสัก 100 รายการเพื่อให้ครอบคลุมสินค้าที่มีทั้งหมดในระบบ
    fetchProducts(1, 100)
      .then((res) => {
        if (res && res.data) {
          setExistingProducts(res.data);
        } else if (Array.isArray(res)) {
          setExistingProducts(res);
        }
      })
      .catch((err) => console.error('Failed to fetch products:', err));
  }, []);

  // 2. ล้างค่าฟอร์มและตั้งค่าเริ่มต้นใหม่เมื่อเปลี่ยน Slot ที่กดแก้ไข
  useEffect(() => {
    const product = slot.product;
    if (product) {
      setMode('EXISTING');
      setSelectedProductId(product.id?.toString() ?? '');
      setForm({
        name: product.name ?? '',
        price: product.price?.toString() ?? '',
        description: product.description ?? '',
        image_url: product.image_url || product.imageUrl || '',
        stock_quantity: slot.stock_quantity ?? 0,
      });
    } else {
      setMode('EXISTING');
      setSelectedProductId('');
      setForm(emptyForm);
    }
    setPendingFile(null);
    setUploadError(null);
    setSaveError(null);
    setSuccess(false);
  }, [slot]);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSuccess(false);
  }

  // 3. จัดการเมื่อแอดมินเลือกสินค้าจาก Dropdown
  function handleProductSelect(productId) {
    setSelectedProductId(productId);
    setSuccess(false);

    const foundProduct = existingProducts.find((p) => p.id.toString() === productId.toString());
    if (foundProduct) {
      setForm((prev) => ({
        ...prev,
        name: foundProduct.name,
        price: foundProduct.price?.toString() ?? '',
        description: foundProduct.description ?? '',
        image_url: foundProduct.image_url || foundProduct.imageUrl || '',
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        name: '',
        price: '',
        description: '',
        image_url: '',
      }));
    }
  }

  async function handleFileSelect(file) {
    setPendingFile(file);
    setUploadError(null);
    setSuccess(false);

    if (!file) return;

    try {
      setUploading(true);
      const publicUrl = await uploadFileToS3(file);
      updateField('image_url', publicUrl);
      setPendingFile(null);
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
    }
  }

  // 4. จัดการการ Submit บันทึกข้อมูล
  async function handleSubmit(e) {
    e.preventDefault();

    if (mode === 'EXISTING' && !selectedProductId) {
      setSaveError('กรุณาเลือกสินค้าที่มีอยู่ในระบบ หรือสลับไปโหมดสร้างสินค้าใหม่');
      return;
    }

    setSaving(true);
    setSaveError(null);
    setSuccess(false);

    try {
      let imageUrl = form.image_url;

      // อัปโหลดไฟล์รูปภาพเฉพาะตอนสร้างสินค้าใหม่เท่านั้น
      if (mode === 'NEW' && pendingFile && !uploading) {
        setUploading(true);
        imageUrl = await uploadFileToS3(pendingFile);
        setUploading(false);
      }

      // เตรียมโครงสร้าง Payload ส่งไปหลังบ้าน
      // ส่งไปทั้ง product_id (ถ้ามี) และข้อมูลฟิลด์ต่างๆ เพื่อให้รองรับระบบหลังบ้านทุกแบบ
      await updateMachineSlot(machineUuid, slot.slot_number, {
        product_id: mode === 'EXISTING' ? Number(selectedProductId) : null,
        name: form.name,
        price: Number(form.price),
        description: form.description,
        image_url: imageUrl || null,
        stock_quantity: Number(form.stock_quantity),
      });

      setSuccess(true);
      onSaved?.();
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
      setUploading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <h3 className="text-lg font-semibold text-slate-900">ช่อง {slot.slot_number}</h3>
        {success && <span className="text-sm font-medium text-emerald-600">บันทึกเรียบร้อย ✓</span>}
      </div>

      {/* ── Tabs เลือกระหว่างสินค้าเดิม กับ สร้างใหม่ ── */}
      <div className="flex gap-2 rounded-lg bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => { setMode('EXISTING'); setSaveError(null); }}
          className={`flex-1 rounded-md py-1.5 text-sm font-medium transition-all ${
            mode === 'EXISTING'
              ? 'bg-white text-indigo-600 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          เลือกจากสินค้าที่มีอยู่
        </button>
        <button
          type="button"
          onClick={() => { setMode('NEW'); setForm({ ...emptyForm, stock_quantity: form.stock_quantity }); setSaveError(null); }}
          className={`flex-1 rounded-md py-1.5 text-sm font-medium transition-all ${
            mode === 'NEW'
              ? 'bg-white text-indigo-600 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          สร้างสินค้าใหม่
          <span className="ml-1 text-xs text-indigo-400 font-normal">(ลงตู้ทันที)</span>
        </button>
      </div>

      {/* ── CASE 1: โหมดเลือกสินค้าเดิมที่มีอยู่ ── */}
      {mode === 'EXISTING' && (
        <div className="space-y-4 animate-fadeIn">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">เลือกสินค้า</label>
            <select
              value={selectedProductId}
              onChange={(e) => handleProductSelect(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base bg-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">-- กรุณาเลือกสินค้า --</option>
              {existingProducts.map((prod) => (
                <option key={prod.id} value={prod.id}>
                  {prod.name} ({prod.price} บาท)
                </option>
              ))}
            </select>
          </div>

          {/* การ์ดพรีวิวขนาดเล็กเมื่อเลือกสินค้าแล้ว เพื่อความมั่นใจ */}
          {selectedProductId && form.name && (
            <div className="flex items-center gap-3 rounded-lg border border-dashed border-slate-200 bg-slate-50 p-3">
              {form.image_url ? (
                <img src={form.image_url} alt="" className="h-12 w-12 rounded object-cover border bg-white" />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded bg-slate-200 text-slate-400 text-xs">ไม่มีรูป</div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-800 truncate">{form.name}</p>
                <p className="text-xs text-indigo-600 font-medium">ราคา: {form.price} บาท</p>
                <p className="text-xs text-slate-400 truncate">{form.description || 'ไม่มีคำอธิบาย'}</p>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">จำนวนสต็อกในช่องนี้</label>
            <input
              required
              type="number"
              min="0"
              value={form.stock_quantity}
              onChange={(e) => updateField('stock_quantity', e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base"
            />
          </div>
        </div>
      )}

      {/* ── CASE 2: โหมดสร้างสินค้าใหม่ (จะแสดงฟอร์มชุดเดิมทั้งหมด) ── */}
      {mode === 'NEW' && (
        <div className="space-y-4 animate-fadeIn">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">ชื่อสินค้าใหม่</label>
            <input
              required
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="เช่น นมจืดพาสเจอร์ไรส์"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">ราคา (บาท)</label>
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(e) => updateField('price', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">จำนวนสต็อก</label>
              <input
                required
                type="number"
                min="0"
                value={form.stock_quantity}
                onChange={(e) => updateField('stock_quantity', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">คำอธิบายสินค้า</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="ระบุรายละเอียดสั้นๆ ของสินค้า..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base"
            />
          </div>

          <ImageUploadField
            previewUrl={form.image_url}
            onFileSelect={handleFileSelect}
            uploading={uploading}
            error={uploadError}
          />

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Image URL (หลังอัปโหลดเสร็จ หรือใส่ลิงก์ตรง)
            </label>
            <input
              value={form.image_url}
              onChange={(e) => updateField('image_url', e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base text-xs text-slate-500 font-mono"
            />
          </div>
        </div>
      )}

      {/* ส่วนแสดงข้อความแจ้งเตือน Error */}
      {saveError && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 border border-red-200">
          {saveError}
        </div>
      )}

      {/* ปุ่มกดบันทึก */}
      <button
        type="submit"
        disabled={saving || uploading}
        className="touch-manipulation w-full rounded-lg bg-indigo-600 px-4 py-3 text-base font-semibold text-white transition-all hover:bg-indigo-700 active:scale-[0.98] active:bg-indigo-800 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {saving ? 'กำลังบันทึกข้อมูล...' : `บันทึกข้อมูลช่อง ${slot.slot_number}`}
      </button>
    </form>
  );
}