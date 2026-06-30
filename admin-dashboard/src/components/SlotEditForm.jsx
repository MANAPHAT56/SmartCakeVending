import { useEffect, useMemo, useState } from 'react';
import ImageUploadField from './ImageUploadField';
import {
  fetchAdminProductOptions,
  updateMachineSlot,
  uploadFileToS3,
} from '../api/adminApi';

const emptyForm = {
  name: '',
  price: '',
  description: '',
  image_url: '',
  stock_quantity: 0,
};

function normalizeProduct(product) {
  if (!product) return null;
  return {
    id: product.id,
    name: product.name ?? '',
    price: product.price ?? '',
    description: product.description ?? '',
    image_url: product.image_url || product.imageUrl || '',
  };
}

export default function SlotEditForm({ machineUuid, slot, onSaved }) {
  const [mode, setMode] = useState('EXISTING');
  const [productQuery, setProductQuery] = useState('');
  const [productOptions, setProductOptions] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searching, setSearching] = useState(false);

  const [form, setForm] = useState(emptyForm);
  const [pendingFile, setPendingFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [saveError, setSaveError] = useState(null);
  const [success, setSuccess] = useState(false);

  const currentProduct = useMemo(() => normalizeProduct(slot.product), [slot.product]);

  useEffect(() => {
    if (currentProduct) {
      setMode('EXISTING');
      setSelectedProduct(currentProduct);
      setProductQuery(currentProduct.name);
      setForm({
        name: currentProduct.name,
        price: currentProduct.price?.toString() ?? '',
        description: currentProduct.description ?? '',
        image_url: currentProduct.image_url ?? '',
        stock_quantity: slot.stock_quantity ?? 0,
      });
    } else {
      setMode('EXISTING');
      setSelectedProduct(null);
      setProductQuery('');
      setForm(emptyForm);
    }

    setPendingFile(null);
    setUploadError(null);
    setSaveError(null);
    setSuccess(false);
    setShowSuggestions(false);
  }, [currentProduct, slot]);

  useEffect(() => {
    if (mode !== 'EXISTING') return;

    const timer = setTimeout(async () => {
      try {
        setSearching(true);
        setProductOptions(await fetchAdminProductOptions(productQuery, 20));
      } catch {
        setProductOptions([]);
      } finally {
        setSearching(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [mode, productQuery]);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSuccess(false);
  }

  function handleProductSelect(product) {
    const normalized = normalizeProduct(product);
    setSelectedProduct(normalized);
    setProductQuery(normalized.name);
    setShowSuggestions(false);
    setSaveError(null);
    setSuccess(false);
    setForm((prev) => ({
      ...prev,
      name: normalized.name,
      price: normalized.price?.toString() ?? '',
      description: normalized.description ?? '',
      image_url: normalized.image_url ?? '',
    }));
  }

  function handleProductQueryChange(value) {
    setProductQuery(value);
    setSelectedProduct(null);
    setShowSuggestions(true);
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

  async function handleSubmit(event) {
    event.preventDefault();

    if (mode === 'EXISTING' && !selectedProduct?.id) {
      setSaveError('Select a product from the search results before saving this slot.');
      return;
    }

    setSaving(true);
    setSaveError(null);
    setSuccess(false);

    try {
      let imageUrl = form.image_url;

      if (mode === 'NEW' && pendingFile && !uploading) {
        setUploading(true);
        imageUrl = await uploadFileToS3(pendingFile);
        setUploading(false);
      }

      await updateMachineSlot(machineUuid, slot.slot_number, {
        productId: mode === 'EXISTING' ? Number(selectedProduct.id) : undefined,
        name: form.name,
        price: form.price === '' ? undefined : Number(form.price),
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
      className="space-y-4 rounded-lg border border-cb-secondary/60 bg-white/85 p-5 shadow-sm backdrop-blur"
    >
      <div className="flex items-center justify-between border-b border-cb-secondary/40 pb-3">
        <h3 className="text-lg font-semibold text-cb-ink">Slot {slot.slot_number}</h3>
        {success && <span className="text-sm font-medium text-emerald-600">Saved</span>}
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-lg bg-cb-bg-soft p-1">
        <button
          type="button"
          onClick={() => {
            setMode('EXISTING');
            setSaveError(null);
            setShowSuggestions(true);
          }}
          className={`rounded-md px-3 py-2 text-sm font-semibold transition ${
            mode === 'EXISTING'
              ? 'bg-white text-cb-primary-deep shadow-sm'
              : 'text-cb-ink-soft hover:text-cb-ink'
          }`}
        >
          Existing product
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('NEW');
            setSelectedProduct(null);
            setProductQuery('');
            setForm({ ...emptyForm, stock_quantity: form.stock_quantity });
            setSaveError(null);
            setShowSuggestions(false);
          }}
          className={`rounded-md px-3 py-2 text-sm font-semibold transition ${
            mode === 'NEW'
              ? 'bg-white text-cb-primary-deep shadow-sm'
              : 'text-cb-ink-soft hover:text-cb-ink'
          }`}
        >
          New product
        </button>
      </div>

      {mode === 'EXISTING' && (
        <div className="space-y-4">
          {/* ✅ FIX: min-w-0 ป้องกัน relative container ขยายออก, dropdown ใช้ left-0 right-0 แทน w-full */}
          <div className="relative min-w-0">
            <label className="mb-1 block text-sm font-medium text-cb-ink">Product</label>
            <input
              value={productQuery}
              onChange={(event) => handleProductQueryChange(event.target.value)}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Search product by name"
              className="w-full rounded-lg border-2 border-cb-secondary bg-white px-3 py-2 text-base text-cb-ink focus:border-cb-primary focus:outline-none focus:ring-1 focus:ring-cb-primary"
            />

            {showSuggestions && (
              /* ✅ FIX: left-0 right-0 แทน w-full, overflow-x-hidden ป้องกันล้นข้าง */
              <div className="absolute left-0 right-0 z-20 mt-1 max-h-72 overflow-y-auto overflow-x-hidden rounded-lg border border-cb-secondary bg-white shadow-lg">
                {searching && (
                  <div className="px-3 py-2 text-sm text-cb-ink-soft">Searching...</div>
                )}
                {!searching && productOptions.length === 0 && (
                  <div className="px-3 py-2 text-sm text-cb-ink-soft">No products found.</div>
                )}
                {!searching && productOptions.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => handleProductSelect(product)}
                    className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-cb-bg-soft"
                  >
                    {product.image_url ? (
                      <img src={product.image_url} alt="" className="h-10 w-10 flex-shrink-0 rounded object-cover" />
                    ) : (
                      <div className="h-10 w-10 flex-shrink-0 rounded bg-cb-secondary" />
                    )}
                    {/* ✅ FIX: overflow-hidden บน wrapper ให้ truncate ทำงานได้ถูกต้อง */}
                    <span className="min-w-0 flex-1 overflow-hidden">
                      <span className="block truncate text-sm font-semibold text-cb-ink">{product.name}</span>
                      <span className="block text-xs text-cb-ink-soft">{product.price ?? 0} THB</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedProduct && (
            /* ✅ FIX: min-w-0 + overflow-hidden ป้องกัน card ขยายออกด้านข้าง */
            <div className="flex min-w-0 items-center gap-3 overflow-hidden rounded-lg border border-dashed border-cb-secondary bg-cb-bg-soft p-3">
              {form.image_url ? (
                <img src={form.image_url} alt="" className="h-12 w-12 flex-shrink-0 rounded object-cover" />
              ) : (
                <div className="h-12 w-12 flex-shrink-0 rounded bg-cb-secondary" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-cb-ink">{form.name}</p>
                <p className="text-xs font-medium text-cb-primary-deep">{form.price || 0} THB</p>
                <p className="truncate text-xs text-cb-ink-faint">{form.description || 'No description'}</p>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-cb-ink">Stock quantity</label>
            <input
              required
              type="number"
              min="0"
              value={form.stock_quantity}
              onChange={(event) => updateField('stock_quantity', event.target.value)}
              className="w-full rounded-lg border-2 border-cb-secondary px-3 py-2 text-base"
            />
          </div>
        </div>
      )}

      {mode === 'NEW' && (
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-cb-ink">Product name</label>
            <input
              required
              value={form.name}
              onChange={(event) => updateField('name', event.target.value)}
              className="w-full rounded-lg border-2 border-cb-secondary px-3 py-2 text-base"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-cb-ink">Price</label>
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(event) => updateField('price', event.target.value)}
                className="w-full rounded-lg border-2 border-cb-secondary px-3 py-2 text-base"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-cb-ink">Stock quantity</label>
              <input
                required
                type="number"
                min="0"
                value={form.stock_quantity}
                onChange={(event) => updateField('stock_quantity', event.target.value)}
                className="w-full rounded-lg border-2 border-cb-secondary px-3 py-2 text-base"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-cb-ink">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(event) => updateField('description', event.target.value)}
              className="w-full rounded-lg border-2 border-cb-secondary px-3 py-2 text-base"
            />
          </div>

          <ImageUploadField
            previewUrl={form.image_url}
            onFileSelect={handleFileSelect}
            uploading={uploading}
            error={uploadError}
          />
{/* เพิ่มตรงนี้ */}
<p className="mt-1 text-xs text-red-500 font-medium">⚠️ แนะนำรูปภาพขนาด 800 × 800 พิกเซล (1:1) เพื่อผลลัพธ์ที่ดีที่สุด</p>
<p className="mt-0.5 text-xs text-cb-ink-faint">หรือใส่ URL รูปภาพด้านล่าง</p>
          <div>
            <label className="mb-1 block text-sm font-medium text-cb-ink">Image URL</label>
            <input
              value={form.image_url}
              onChange={(event) => updateField('image_url', event.target.value)}
              className="w-full rounded-lg border-2 border-cb-secondary px-3 py-2 font-mono text-xs text-cb-ink-soft"
            />
          </div>
        </div>
      )}

      {saveError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {saveError}
        </div>
      )}

      <button
        type="submit"
        disabled={saving || uploading}
        className="cb-btn cb-btn-primary w-full touch-manipulation px-4 py-3 text-base disabled:cursor-not-allowed disabled:opacity-60"
      >
        {saving ? 'Saving...' : `Save slot ${slot.slot_number}`}
      </button>
    </form>
  );
}