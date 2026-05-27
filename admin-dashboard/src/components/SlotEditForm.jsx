// SlotEditForm.jsx
import { useEffect, useState } from 'react';
import ImageUploadField from './ImageUploadField';
import { updateMachineSlot, uploadFileToS3 } from '../api/adminApi';

const emptyForm = {
  name: '',
  price: '',
  description: '',
  image_url: '',
  stock_quantity: 0,
};

export default function SlotEditForm({ machineId, slot, onSaved }) {
  const [form, setForm] = useState(emptyForm);
  const [pendingFile, setPendingFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [saveError, setSaveError] = useState(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const product = slot.product;
    setForm({
      name: product?.name ?? '',
      price: product?.price?.toString() ?? '',
      description: product?.description ?? '',
      image_url: product?.image_url ?? '',
      stock_quantity: slot.stock_quantity ?? 0,
    });
    setPendingFile(null);
    setUploadError(null);
    setSaveError(null);
    setSuccess(false);
  }, [slot]);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSuccess(false);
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

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    setSuccess(false);

    try {
      let imageUrl = form.image_url;

      if (pendingFile && !uploading) {
        setUploading(true);
        imageUrl = await uploadFileToS3(pendingFile);
        setUploading(false);
      }

      await updateMachineSlot(machineId, slot.slot_number, {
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
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-900">ช่อง {slot.slot_number}</h3>
        {success && <span className="text-sm font-medium text-emerald-600">บันทึกแล้ว ✓</span>}
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">ชื่อสินค้า</label>
        <input
          required
          value={form.name}
          onChange={(e) => updateField('name', e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base"
        />
      </div>

      {/* stack 1 col on mobile, 2 col on sm+ */}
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
        <label className="mb-1 block text-sm font-medium text-slate-700">คำอธิบาย</label>
        <textarea
          rows={2}
          value={form.description}
          onChange={(e) => updateField('description', e.target.value)}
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
          Image URL (หลังอัปโหลด)
        </label>
        <input
          value={form.image_url}
          onChange={(e) => updateField('image_url', e.target.value)}
          placeholder="https://..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base"
        />
      </div>

      {saveError && <p className="text-sm text-red-600">{saveError}</p>}

      <button
        type="submit"
        disabled={saving || uploading}
        className="touch-manipulation w-full rounded-lg bg-indigo-600 px-4 py-3 text-base font-semibold text-white transition-colors hover:bg-indigo-700 active:scale-[0.98] active:bg-indigo-800 disabled:opacity-60"
      >
        {saving ? 'กำลังบันทึก...' : 'บันทึกช่องนี้'}
      </button>
    </form>
  );
}