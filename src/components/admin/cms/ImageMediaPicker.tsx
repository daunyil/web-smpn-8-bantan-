import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, FolderOpen, Upload, X } from 'lucide-react';
import type { MediaLibraryAsset } from '../../../types';
import {
  ALLOWED_CMS_IMAGE_MIMES,
  CMS_PRESET_MEDIA_ASSETS,
  MAX_CMS_IMAGE_BYTES,
} from '../../../lib/cmsStudio';
import { compressImageFile, formatBytesCompact } from '../../../lib/imageCompressor';

interface ImageMediaPickerProps {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  onError: (msg: string) => void;
  aspectClass?: string;
  presets?: { label: string; url: string }[];
  mediaLibrary?: MediaLibraryAsset[];
}

export const ImageMediaPicker: React.FC<ImageMediaPickerProps> = ({
  id,
  label,
  value,
  onChange,
  onError,
  aspectClass = 'aspect-[16/9]',
  presets = CMS_PRESET_MEDIA_ASSETS,
  mediaLibrary = [],
}) => {
  const [urlInput, setUrlInput] = useState(value.startsWith('http') ? value : '');
  const [showLibraryModal, setShowLibraryModal] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [compressNote, setCompressNote] = useState('');

  useEffect(() => {
    if (value.startsWith('http')) {
      setUrlInput(value);
    }
  }, [value]);

  useEffect(() => {
    if (!showLibraryModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowLibraryModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showLibraryModal]);

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    const rawMime = file.type.toLowerCase();
    const mime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
    if (!ALLOWED_CMS_IMAGE_MIMES.includes(mime)) {
      onError('Format gambar harus JPG, PNG, atau WebP.');
      return;
    }

    setCompressing(true);
    setCompressNote('');
    try {
      const processed = await compressImageFile(file, { maxWidth: 1280, quality: 0.82 });
      if (processed.size > MAX_CMS_IMAGE_BYTES) {
        onError(
          `Ukuran foto masih ${formatBytesCompact(processed.size)} (maks. 2 MB). Pilih gambar lebih kecil.`
        );
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onChange(reader.result);
          onError('');
          if (processed !== file && processed.size < file.size) {
            setCompressNote(
              `Dikompres otomatis: ${formatBytesCompact(file.size)} → ${formatBytesCompact(processed.size)}`
            );
          }
        }
      };
      reader.readAsDataURL(processed);
    } finally {
      setCompressing(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold text-ocean">
          {label}
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {mediaLibrary.length > 0 && (
            <button
              type="button"
              onClick={() => setShowLibraryModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 hover:border-ocean text-ocean text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Pustaka Media ({mediaLibrary.length})</span>
            </button>
          )}
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-bantan text-bantan hover:bg-blue-50 text-xs font-semibold whitespace-nowrap cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>{compressing ? 'Mengompres foto...' : 'Unggah (Auto-Kompres)'}</span>
            <input
              id={id}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={compressing}
              className="sr-only"
              onChange={(e) => {
                void handleFileChange(e.target.files?.[0] || null);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      {compressNote && (
        <div className="text-[11px] font-medium text-leaf">{compressNote}</div>
      )}

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {presets.map((preset) => {
          const active = value === preset.url;
          return (
            <button
              key={preset.url}
              type="button"
              onClick={() => onChange(preset.url)}
              className={`group relative rounded-lg overflow-hidden border text-left cursor-pointer transition-colors ${
                active
                  ? 'border-bantan ring-2 ring-bantan/30'
                  : 'border-slate-200 hover:border-slate-400'
              }`}
            >
              <div className={aspectClass}>
                <img
                  src={preset.url}
                  alt={preset.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="px-1.5 py-1 bg-white text-[11px] font-medium text-ocean truncate">
                {preset.label}
              </div>
              {active && (
                <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-bantan text-white flex items-center justify-center">
                  <Check className="w-3 h-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex gap-2">
        <input
          type="url"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="Atau tempel tautan gambar https://..."
          className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-bantan"
        />
        <button
          type="button"
          onClick={() => {
            const trimmed = urlInput.trim();
            if (!trimmed) return;
            if (!/^https?:\/\//i.test(trimmed)) {
              onError('Tautan gambar harus diawali http:// atau https://');
              return;
            }
            onError('');
            onChange(trimmed);
          }}
          className="px-3.5 py-2 rounded-lg border border-slate-300 hover:border-ocean text-ocean text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
        >
          Terapkan URL
        </button>
      </div>

      {showLibraryModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pilih Gambar dari Pustaka Media"
            onClick={() => setShowLibraryModal(false)}
            className="fixed inset-0 z-[100] bg-ocean/75 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[85vh] rounded-2xl bg-[#FAFBFD] ring-1 ring-ocean/[0.08] shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="px-5 py-4 bg-ocean text-white flex items-center justify-between gap-3 shrink-0">
                <div>
                  <h3 className="font-heading font-bold text-base">Pustaka Media Portal</h3>
                  <p className="text-xs text-blue-200">
                    Pilih aset yang sudah ada agar tidak perlu mengunggah ulang berkas yang sama.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLibraryModal(false)}
                  aria-label="Tutup pustaka media"
                  className="p-2 rounded-lg hover:bg-white/15 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {mediaLibrary.map((asset) => {
                  const selected = value === asset.url;
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => {
                        onChange(asset.url);
                        onError('');
                        setShowLibraryModal(false);
                      }}
                      className={`group rounded-xl overflow-hidden border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-bantan ring-2 ring-bantan/30'
                          : 'border-slate-200 hover:border-ocean'
                      }`}
                    >
                      <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                        <img
                          src={asset.url}
                          alt={asset.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        {selected && (
                          <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-bantan text-white flex items-center justify-center">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                      <div className="p-2.5 bg-white">
                        <div className="text-xs font-semibold text-ocean truncate">{asset.label}</div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {asset.category}
                          {asset.usages.length > 0 ? ` · ${asset.usages.length} lokasi` : ''}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
