export default function ImageUploadField({ previewUrl, onFileSelect, uploading, error }) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-700">รูปสินค้า</label>

      <div className="flex items-start gap-4">
        <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
          {previewUrl ? (
            <img src={previewUrl} alt="Preview" className="h-full w-full object-cover" />
          ) : (
            <span className="text-xs text-slate-400">ไม่มีรูป</span>
          )}
        </div>

        <div className="flex-1">
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={uploading}
            onChange={(e) => onFileSelect(e.target.files?.[0] ?? null)}
            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
          />
          {uploading && <p className="mt-1 text-sm text-indigo-600">กำลังอัปโหลดไป S3...</p>}
          {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}
