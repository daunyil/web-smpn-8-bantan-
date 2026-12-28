import React from 'react';
import { Eye } from 'lucide-react';
import type { MediaLibraryAsset, SiteSettings } from '../../../types';
import { CMS_PRESET_MEDIA_ASSETS } from '../../../lib/cmsStudio';
import { ImageMediaPicker } from './ImageMediaPicker';

interface CmsHeroAndIdentityTabProps {
  draft: SiteSettings;
  setDraft: React.Dispatch<React.SetStateAction<SiteSettings>>;
  mediaLibrary: MediaLibraryAsset[];
  onSaveSettings: (e?: React.FormEvent) => Promise<void>;
  onError: (msg: string) => void;
  onOpenFullPreview: () => void;
}

export const CmsHeroAndIdentityTab: React.FC<CmsHeroAndIdentityTabProps> = ({
  draft,
  setDraft,
  mediaLibrary,
  onSaveSettings,
  onError,
  onOpenFullPreview,
}) => {
  return (
    <div className="grid xl:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={onSaveSettings}
        className="xl:col-span-7 rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 sm:p-6 space-y-5"
      >
        <div className="border-b border-slate-100 pb-3">
          <h3 className="font-heading font-bold text-base text-ocean">
            Identitas Sekolah &amp; Teks Utama Hero
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Perubahan pada judul, sorotan kuning, dan gambar latar langsung terlihat pada pratinjau.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cms-school-name" className="block text-xs font-semibold text-ocean mb-1">
              Nama Resmi Sekolah
            </label>
            <input
              id="cms-school-name"
              type="text"
              value={draft.schoolName}
              onChange={(e) => setDraft({ ...draft, schoolName: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
            />
          </div>
          <div>
            <label htmlFor="cms-npsn" className="block text-xs font-semibold text-ocean mb-1">
              NPSN
            </label>
            <input
              id="cms-npsn"
              type="text"
              value={draft.npsn}
              onChange={(e) => setDraft({ ...draft, npsn: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
            />
          </div>
          <div>
            <label htmlFor="cms-accred" className="block text-xs font-semibold text-ocean mb-1">
              Status Akreditasi
            </label>
            <input
              id="cms-accred"
              type="text"
              value={draft.accreditation}
              onChange={(e) => setDraft({ ...draft, accreditation: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
            />
          </div>
          <div>
            <label htmlFor="cms-est-year" className="block text-xs font-semibold text-ocean mb-1">
              Tahun Berdiri
            </label>
            <input
              id="cms-est-year"
              type="number"
              min={1950}
              max={2035}
              value={draft.establishedYear}
              onChange={(e) =>
                setDraft({ ...draft, establishedYear: Number(e.target.value) || draft.establishedYear })
              }
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
            />
          </div>

          <div>
            <label htmlFor="cms-hero-title" className="block text-xs font-semibold text-ocean mb-1">
              Judul Hero (Baris Pertama)
            </label>
            <input
              id="cms-hero-title"
              type="text"
              value={draft.heroTitle}
              onChange={(e) => setDraft({ ...draft, heroTitle: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
            />
          </div>
          <div>
            <label htmlFor="cms-hero-hl" className="block text-xs font-semibold text-ocean mb-1">
              Sorotan Judul (Warna Kuning Layar)
            </label>
            <input
              id="cms-hero-hl"
              type="text"
              value={draft.heroHighlight}
              onChange={(e) => setDraft({ ...draft, heroHighlight: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="cms-hero-sub" className="block text-xs font-semibold text-ocean mb-1">
              Subjudul Hero
            </label>
            <textarea
              id="cms-hero-sub"
              rows={4}
              value={draft.heroSubtitle}
              onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100">
          <ImageMediaPicker
            id="cms-hero-upload"
            label="Gambar Latar Hero Landing Page"
            value={draft.heroImage}
            onChange={(val) => setDraft({ ...draft, heroImage: val })}
            onError={onError}
            presets={CMS_PRESET_MEDIA_ASSETS.slice(0, 4)}
            mediaLibrary={mediaLibrary}
          />
        </div>

        <div className="pt-4 border-t border-slate-100 space-y-3">
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.showPantunCorner !== false}
              onChange={(e) => setDraft({ ...draft, showPantunCorner: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-bantan focus:ring-bantan"
            />
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-ocean">
                Tampilkan Pojok Pantun Melayu di Beranda
              </span>
              <span className="block text-[11px] text-slate-500">
                Berganti otomatis setiap hari dari bank 24 pantun Melayu pesisir Bantan.
              </span>
            </span>
          </label>

          {draft.showPantunCorner !== false && (
            <div>
              <label htmlFor="cms-featured-pantun" className="block text-xs font-semibold text-ocean mb-1">
                Pantun Pilihan Khusus (Opsional, 4 baris)
              </label>
              <textarea
                id="cms-featured-pantun"
                rows={4}
                maxLength={500}
                value={draft.featuredPantun || ''}
                onChange={(e) => setDraft({ ...draft, featuredPantun: e.target.value })}
                placeholder={'Kosongkan untuk rotasi otomatis harian.\nContoh: satu baris per larik pantun (maks. 4 baris).'}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-editorial italic leading-relaxed focus:outline-none focus:border-bantan"
              />
            </div>
          )}
        </div>
      </form>

      <div className="xl:col-span-5 rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 space-y-3 xl:sticky xl:top-22">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-heading font-bold text-sm text-ocean">Pratinjau Ringkas Hero</h3>
          <button
            type="button"
            onClick={onOpenFullPreview}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-bantan hover:text-ocean whitespace-nowrap cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Pratinjau Penuh</span>
          </button>
        </div>

        <div className="relative rounded-xl overflow-hidden bg-ocean min-h-[260px] flex items-end p-5">
          <img
            src={draft.heroImage}
            alt="Pratinjau latar hero sekolah"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 hero-scrim" />
          <div className="relative z-10 space-y-2 text-white">
            <div className="text-[11px] font-semibold text-gold">
              {draft.accreditation} · NPSN {draft.npsn}
            </div>
            <div className="font-heading font-extrabold text-xl leading-snug">
              {draft.heroTitle}{' '}
              <span className="text-gold">{draft.heroHighlight}</span>
            </div>
            <p className="text-xs text-slate-100/90 line-clamp-3 leading-relaxed">
              {draft.heroSubtitle}
            </p>
            <div className="pt-1 flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-md bg-gold text-ocean text-[11px] font-bold">
                Info SPMB {draft.spmbAcademicYear}
              </span>
              <span className="px-3 py-1.5 rounded-md bg-white/15 border border-white/30 text-white text-[11px] font-semibold">
                Cek Nilai Anak
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs pt-1">
          <div className="rounded-lg bg-[#F3F6FA] p-2.5">
            <div className="text-slate-500">Identitas Header</div>
            <div className="font-heading font-bold text-ocean truncate mt-0.5">
              {draft.schoolName}
            </div>
          </div>
          <div className="rounded-lg bg-[#F3F6FA] p-2.5">
            <div className="text-slate-500">Statistik Berdiri</div>
            <div className="font-mono font-bold text-ocean tabular-nums mt-0.5">
              Sejak {draft.establishedYear}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
