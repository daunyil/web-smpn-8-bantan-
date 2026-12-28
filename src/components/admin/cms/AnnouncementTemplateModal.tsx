import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { FileText, Send, Sparkles, X } from 'lucide-react';
import {
  ANNOUNCEMENT_TEMPLATES,
  generateAnnouncementFromTemplate,
  type AnnouncementTemplateId,
  type GeneratedAnnouncementLetter,
} from '../../../lib/announcementTemplates';

interface AnnouncementTemplateModalProps {
  open: boolean;
  onClose: () => void;
  schoolName: string;
  academicYear: string;
  nextSequence: number;
  onApplyToForm: (letter: GeneratedAnnouncementLetter) => void;
  onPublishDirect: (letter: GeneratedAnnouncementLetter) => Promise<void>;
}

function buildInitialFieldValues(templateId: AnnouncementTemplateId): Record<string, string> {
  const tpl = ANNOUNCEMENT_TEMPLATES.find((t) => t.id === templateId) || ANNOUNCEMENT_TEMPLATES[0];
  const initial: Record<string, string> = {};
  for (const field of tpl.fields) {
    initial[field.key] = field.defaultValue || '';
  }
  return initial;
}

export const AnnouncementTemplateModal: React.FC<AnnouncementTemplateModalProps> = ({
  open,
  onClose,
  schoolName,
  academicYear,
  nextSequence,
  onApplyToForm,
  onPublishDirect,
}) => {
  const [selectedId, setSelectedId] = useState<AnnouncementTemplateId>('rapat-wali');
  const [fieldValues, setFieldValues] = useState<Record<string, string>>(() =>
    buildInitialFieldValues('rapat-wali')
  );
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const activeTemplate = useMemo(
    () => ANNOUNCEMENT_TEMPLATES.find((t) => t.id === selectedId) || ANNOUNCEMENT_TEMPLATES[0],
    [selectedId]
  );

  const generated = useMemo(
    () =>
      generateAnnouncementFromTemplate(selectedId, fieldValues, {
        schoolName,
        academicYear,
        sequence: nextSequence,
      }),
    [selectedId, fieldValues, schoolName, academicYear, nextSequence]
  );

  const handleSelectTemplate = (id: AnnouncementTemplateId) => {
    setSelectedId(id);
    setFieldValues(buildInitialFieldValues(id));
  };

  const handleDirectPublish = async () => {
    setPublishing(true);
    try {
      await onPublishDirect(generated);
      onClose();
    } finally {
      setPublishing(false);
    }
  };

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Buat Surat Pengumuman dari Template Instan"
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-ocean/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-[#FAFBFD] shadow-2xl ring-1 ring-ocean/[0.08] flex flex-col overflow-hidden"
      >
        {/* Slim Header */}
        <div className="px-4 py-2.5 bg-ocean text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-gold shrink-0" />
            <h3 className="font-heading font-bold text-sm truncate">
              Template Surat Pengumuman Instan
            </h3>
            <span className="hidden sm:inline text-xs text-blue-200 truncate">
              · {schoolName}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup template surat"
            className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Compact 1-Row Dropdown Selector (~44px) */}
        <div className="px-4 py-2 bg-[#E9EFF6] border-b border-ocean/[0.06] flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
          <label
            htmlFor="tpl-select"
            className="text-xs font-bold text-ocean whitespace-nowrap shrink-0"
          >
            Jenis Surat:
          </label>
          <select
            id="tpl-select"
            value={selectedId}
            onChange={(e) => handleSelectTemplate(e.target.value as AnnouncementTemplateId)}
            className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-ocean focus:outline-none focus:border-bantan"
          >
            {ANNOUNCEMENT_TEMPLATES.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.label} ({tpl.categoryLabel} · {tpl.urgency})
              </option>
            ))}
          </select>
          <span className="hidden md:inline-block text-[11px] text-slate-600 truncate max-w-[260px]">
            {activeTemplate.shortDesc}
          </span>
        </div>

        {/* Body: 2 Full Columns Above the Fold (Inputs + Full Live Letter Preview) */}
        <div className="flex-1 overflow-y-auto p-4 grid lg:grid-cols-12 gap-4 items-stretch min-h-0">
          <div className="lg:col-span-5 rounded-xl bg-[#F3F6FA] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-ocean/[0.06]">
              <span className="text-xs font-bold text-ocean">
                Isi Poin Penting ({activeTemplate.fields.length})
              </span>
              <span className="text-[11px] text-slate-500">Bisa diedit lagi</span>
            </div>
            {activeTemplate.fields.map((field) => (
              <div key={field.key}>
                <label
                  htmlFor={`tpl-field-${field.key}`}
                  className="block text-xs font-semibold text-ocean mb-1"
                >
                  {field.label}
                </label>
                {field.multiline ? (
                  <textarea
                    id={`tpl-field-${field.key}`}
                    rows={2}
                    placeholder={field.placeholder}
                    value={fieldValues[field.key] || ''}
                    onChange={(e) =>
                      setFieldValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs focus:outline-none focus:border-bantan"
                  />
                ) : (
                  <input
                    id={`tpl-field-${field.key}`}
                    type="text"
                    placeholder={field.placeholder}
                    value={fieldValues[field.key] || ''}
                    onChange={(e) =>
                      setFieldValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs focus:outline-none focus:border-bantan"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="lg:col-span-7 rounded-xl bg-white ring-1 ring-ocean/[0.08] p-4 flex flex-col gap-2.5 min-h-[340px]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 shrink-0">
              <span className="text-xs font-bold text-ocean inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-bantan" />
                <span>Pratinjau Surat Resmi</span>
              </span>
              <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                No. {generated.letterNumber}
              </span>
            </div>
            <div className="space-y-0.5 shrink-0">
              <div className="text-[11px] text-slate-500">
                Sifat: <strong className="text-ocean">{generated.urgency}</strong> · Yth.{' '}
                <strong className="text-ocean">{generated.recipient}</strong>
              </div>
              <h4 className="font-heading font-bold text-sm text-ocean leading-snug">
                {generated.title}
              </h4>
            </div>
            <div className="flex-1 rounded-lg bg-[#F3F6FA] p-3.5 text-xs text-slate-700 leading-relaxed whitespace-pre-line overflow-y-auto">
              {generated.content}
            </div>
          </div>
        </div>

        {/* Slim Footer Actions */}
        <div className="px-4 py-2.5 bg-[#E9EFF6] border-t border-ocean/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 hover:border-ocean text-slate-700 text-xs font-semibold cursor-pointer order-3 sm:order-1"
          >
            Batal
          </button>
          <div className="flex flex-col sm:flex-row gap-2 order-1 sm:order-2">
            <button
              type="button"
              onClick={() => {
                onApplyToForm(generated);
                onClose();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-bantan hover:bg-ocean text-white text-xs font-bold cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Isi Otomatis ke Form Surat</span>
            </button>
            <button
              type="button"
              disabled={publishing}
              onClick={handleDirectPublish}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-leaf hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{publishing ? 'Menerbitkan...' : 'Terbitkan Langsung'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
