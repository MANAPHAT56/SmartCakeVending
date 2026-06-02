// ImageUploadField.jsx — Cake Bin themed (props/logic unchanged)
import { useRef } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';

export default function ImageUploadField({ previewUrl, onFileSelect, uploading, error }) {
  const inputRef = useRef(null);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-bold text-cb-ink">รูปสินค้า 🍰</label>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="h-32 w-32 flex-shrink-0 self-center overflow-hidden rounded-3xl border-2 border-dashed border-cb-secondary bg-cb-bg-soft sm:h-28 sm:w-28 sm:self-start">
          {previewUrl ? (
            <img src={previewUrl} alt="Preview" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-cb-ink-faint">
              <ImagePlus className="h-6 w-6" />
              <span className="text-[10px] font-medium">ยังไม่มีรูป</span>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={uploading}
            onChange={(e) => onFileSelect(e.target.files?.[0] ?? null)}
            className="sr-only"
          />

          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="cb-btn cb-btn-secondary touch-manipulation disabled:opacity-60"
          >
            {uploading
              ? (<><Loader2 className="h-4 w-4 animate-spin" /> กำลังอัปโหลด...</>)
              : (<><ImagePlus className="h-4 w-4" /> เลือกรูปภาพ</>)}
          </button>

          <p className="text-xs text-cb-ink-faint">PNG, JPG, WEBP · max ~5MB</p>

          {uploading && <p className="text-sm text-cb-primary-deep">กำลังอัปโหลดไป S3...</p>}
          {error      && <p className="text-sm text-cb-error">{error}</p>}
        </div>
      </div>
    </div>
  );
}
