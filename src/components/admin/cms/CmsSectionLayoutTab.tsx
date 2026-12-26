import React from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, RotateCcw } from 'lucide-react';
import type { SiteSettings } from '../../../types';
import {
  DEFAULT_SECTION_ORDER,
  LANDING_SECTION_META,
  moveItemInArray,
  normalizeSectionOrder,
} from '../../../lib/cmsStudio';

interface CmsSectionLayoutTabProps {
  draft: SiteSettings;
  setDraft: React.Dispatch<React.SetStateAction<SiteSettings>>;
  onOpenFullPreview: () => void;
}

export const CmsSectionLayoutTab: React.FC<CmsSectionLayoutTabProps> = ({
  draft,
  setDraft,
  onOpenFullPreview,
}) => {
  const orderedKeys = normalizeSectionOrder(draft.sectionOrder);
  const isDefaultOrder =
    JSON.stringify(orderedKeys) === JSON.stringify(DEFAULT_SECTION_ORDER);
  const visibleCount =
    orderedKeys.filter((k) => draft.sections[k]).length +
    (draft.sections.showAnnouncementBar ? 1 : 0);

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const nextOrder = moveItemInArray(orderedKeys, index, direction);
    setDraft({ ...draft, sectionOrder: nextOrder });
  };

  const handleResetOrder = () => {
    setDraft({ ...draft, sectionOrder: [...DEFAULT_SECTION_ORDER] });
  };

  return (
    <div className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="font-heading font-bold text-base text-ocean">
            Tata Letak &amp; Urutan Seksi Halaman Depan ({visibleCount}/9 Aktif)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Atur urutan tampil dari atas ke bawah serta sembunyikan seksi yang belum diperlukan sesuai kalender sekolah.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isDefaultOrder && (
            <button
              type="button"
              onClick={handleResetOrder}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 hover:border-ocean text-ocean text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Urutan Default</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenFullPreview}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-bantan text-bantan hover:bg-blue-50 text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Pratinjau Susunan</span>
          </button>
        </div>
      </div>

      {/* Fixed Top Hero Notice Bar Toggle */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs text-slate-500">
            <span className="font-semibold text-ocean">Posisi Tetap di Hero</span>
            {' · '}
            <span>Sisi kanan atas halaman utama</span>
          </div>
          <div className="text-sm font-heading font-bold text-ocean mt-0.5">
            Papan Pengumuman Resmi (Hero)
          </div>
          <div className="text-xs text-slate-600 mt-0.5">
            Menampilkan pengumuman urutan teratas langsung di layar pertama pengunjung.
          </div>
        </div>
        <button
          type="button"
          aria-pressed={draft.sections.showAnnouncementBar}
          onClick={() =>
            setDraft({
              ...draft,
              sections: {
                ...draft.sections,
                showAnnouncementBar: !draft.sections.showAnnouncementBar,
              },
            })
          }
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            draft.sections.showAnnouncementBar
              ? 'bg-emerald-50 border border-emerald-200 text-leaf'
              : 'bg-white border border-slate-300 text-slate-600'
          }`}
        >
          {draft.sections.showAnnouncementBar ? (
            <>
              <Eye className="w-3.5 h-3.5" />
              <span>Ditampilkan</span>
            </>
          ) : (
            <>
              <EyeOff className="w-3.5 h-3.5" />
              <span>Disembunyikan</span>
            </>
          )}
        </button>
      </div>

      {/* Ordered Draggable-Free Accessible List */}
      <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
        {orderedKeys.map((key, idx) => {
          const meta = LANDING_SECTION_META[key];
          const enabled = draft.sections[key];
          return (
            <div
              key={key}
              className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                enabled ? 'bg-white' : 'bg-slate-50/75 opacity-75'
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <span className="font-mono text-xs font-bold text-slate-500 tabular-nums pt-0.5 w-6 shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-heading font-bold text-ocean leading-snug">
                    {meta.label}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{meta.desc}</div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, 'up')}
                    aria-label={`Naikkan urutan ${meta.label}`}
                    className="p-1.5 rounded-md text-slate-600 hover:bg-white hover:text-ocean disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === orderedKeys.length - 1}
                    onClick={() => handleMove(idx, 'down')}
                    aria-label={`Turunkan urutan ${meta.label}`}
                    className="p-1.5 rounded-md text-slate-600 hover:bg-white hover:text-ocean disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  aria-pressed={enabled}
                  aria-label={`${enabled ? 'Sembunyikan' : 'Tampilkan'} seksi ${meta.label}`}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      sections: { ...draft.sections, [key]: !enabled },
                    })
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    enabled
                      ? 'bg-emerald-50 border border-emerald-200 text-leaf'
                      : 'bg-white border border-slate-300 text-slate-600'
                  }`}
                >
                  {enabled ? (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Tampil</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Sembunyi</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
