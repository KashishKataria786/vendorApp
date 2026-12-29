import { useId, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ImagePlus, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { getUploadConfig, uploadImageToCloudinary } from '../lib/cloudinary.js';

export function ImageUploadField({
  label,
  value,
  onChange,
  folder = 'items',
  placeholder = 'https://...',
  aspect = 'square',
}) {
  const inputId = useId();
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const { data: cfg } = useQuery({
    queryKey: ['cloudinary-upload-config'],
    queryFn: getUploadConfig,
    staleTime: 60000,
  });

  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5 MB.');
      return;
    }

    setUploading(true);
    try {
      const url = await uploadImageToCloudinary(file, folder);
      onChange(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="block text-xs font-bold text-text-secondary">
          {label}
        </label>
        {cfg?.configured ? (
          <span className="text-[11px] font-semibold text-success">Upload ready</span>
        ) : (
          <span className="text-[11px] font-medium text-text-muted">Paste image URL</span>
        )}
      </div>

      <div className="flex items-start gap-3">
        <div
          className={`shrink-0 rounded-md border border-border bg-surface-secondary overflow-hidden flex items-center justify-center ${
            aspect === 'banner' ? 'w-24 h-16' : 'w-16 h-16'
          }`}
        >
          {value ? (
            <img src={value} alt={label} className="w-full h-full object-cover" />
          ) : (
            <ImagePlus className="w-5 h-5 text-text-muted" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {/* Upload Image button temporarily disabled
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-md border border-brand/40 bg-brand-soft text-brand-strong text-xs font-bold hover:bg-brand/15 cursor-pointer disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <UploadCloud className="w-3.5 h-3.5" />
              )}
              <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
            </button>
            */}

            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-md border border-border bg-surface text-xs font-semibold text-danger hover:bg-danger-soft cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>

          <input
            id={inputId}
            type="url"
            maxLength={500}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full min-h-[38px] px-3 rounded-md border border-border bg-surface text-xs text-text-primary focus:border-brand outline-none"
          />
        </div>
      </div>

      {error && (
        <p className="text-xs font-medium text-danger bg-danger-soft px-2.5 py-1.5 rounded-md border border-danger/20">
          {error}
        </p>
      )}
    </div>
  );
}
