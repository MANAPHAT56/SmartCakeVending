// ImageUploadField.jsx
import { useRef } from 'react';

export default function ImageUploadField({ previewUrl, onFileSelect, uploading, error }) {
  const inputRef = useRef(null);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-700">รูปสินค้า</label>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {/* Preview box — ใหญ่ขึ้นบน mobile, เล็กลงบน sm+ */}
        <div className="h-32 w-32 flex-shrink-0 self-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 sm:h-24 sm:w-24 sm:self-start">
          {previewUrl ? (
            <img src={previewUrl} alt="Preview" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <span className="text-xs text-slate-400">ไม่มีรูป</span>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-2">
          {/* Hidden real file input */}
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={uploading}
            onChange={(e) => onFileSelect(e.target.files?.[0] ?? null)}
            className="sr-only"
          />

          {/* Custom button — iOS Safari safe */}
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="touch-manipulation rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 active:bg-slate-100 disabled:opacity-60 sm:py-2"
          >
            {uploading ? 'กำลังอัปโหลด...' : 'เลือกรูปภาพ'}
          </button>

          <p className="text-xs text-slate-400">PNG, JPG, WEBP</p>

          {uploading && <p className="text-sm text-indigo-600">กำลังอัปโหลดไป S3...</p>}
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}