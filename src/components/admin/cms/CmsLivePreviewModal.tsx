import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Monitor, Smartphone, X } from 'lucide-react';
import type { PublicBootstrapPayload } from '../../../types';

export const CMS_PREVIEW_MESSAGE_TYPE = 'SMPN8_CMS_PREVIEW_DRAFT';

interface CmsLivePreviewModalProps {
  open: boolean;
  payload: PublicBootstrapPayload;
  isDirty: boolean;
  onClose: () => void;
}

export const CmsLivePreviewModal: React.FC<CmsLivePreviewModalProps> = ({
  open,
  payload,
  isDirty,
  onClose,
}) => {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [frameReady, setFrameReady] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (!open) {
      setFrameReady(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !frameReady) return;
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      { type: CMS_PREVIEW_MESSAGE_TYPE, payload },
      window.location.origin
    );
  }, [open, frameReady, payload, viewport]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau Portal Langsung"
      className="fixed inset-0 z-[100] bg-ocean/85 backdrop-blur-xs flex flex-col"
    >
      {/* Top Toolbar */}
      <div className="h-14 px-4 sm:px-6 bg-ocean border-b border-white/15 text-white flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <div className="font-heading font-bold text-sm truncate">
            Pratinjau Langsung Portal Resmi
          </div>
          <div className="text-[11px] text-blue-200 truncate">
            {isDirty
              ? 'Menampilkan draf perubahan belum disimpan (hanya terlihat oleh Anda)'
              : 'Menampilkan versi portal yang sedang tayang'}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex rounded-lg bg-white/10 p-1">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              aria-pressed={viewport === 'desktop'}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                viewport === 'desktop'
                  ? 'bg-white text-ocean'
                  : 'text-blue-100 hover:text-white'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              aria-pressed={viewport === 'mobile'}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                viewport === 'mobile'
                  ? 'bg-white text-ocean'
                  : 'text-blue-100 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mobile (390px)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau portal"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Tutup (Esc)</span>
          </button>
        </div>
      </div>

      {/* Authentic Responsive Iframe Viewport */}
      <div className="flex-1 overflow-auto bg-slate-900/60 p-3 sm:p-5 flex justify-center">
        <div
          className={`bg-white shadow-2xl overflow-hidden transition-all duration-200 ${
            viewport === 'mobile'
              ? 'w-[390px] max-w-full h-full min-h-[680px] rounded-[28px] border-[8px] border-slate-800'
              : 'w-full max-w-[1440px] h-full rounded-xl border border-white/15'
          }`}
        >
          <iframe
            ref={iframeRef}
            title="Pratinjau Portal SMPN 8 Bantan"
            src="/?cmsPreview=1"
            onLoad={() => {
              setFrameReady(true);
              iframeRef.current?.contentWindow?.postMessage(
                { type: CMS_PREVIEW_MESSAGE_TYPE, payload },
                window.location.origin
              );
            }}
            className="w-full h-full border-0 bg-white"
          />
        </div>
      </div>
    </div>,
    document.body
  );
};
