import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { MediaLibraryAsset, SiteSettings } from '../../../types';
import { moveItemInArray } from '../../../lib/cmsStudio';
import { ImageMediaPicker } from './ImageMediaPicker';

interface CmsPrincipalAndVisionTabProps {
  draft: SiteSettings;
  setDraft: React.Dispatch<React.SetStateAction<SiteSettings>>;
  mediaLibrary: MediaLibraryAsset[];
  onError: (msg: string) => void;
}

export const CmsPrincipalAndVisionTab: React.FC<CmsPrincipalAndVisionTabProps> = ({
  draft,
  setDraft,
  mediaLibrary,
  onError,
}) => {
  const handleUpdateMission = (index: number, field: 'title' | 'description', value: string) => {
    const next = draft.missions.map((m, idx) => (idx === index ? { ...m, [field]: value } : m));
    setDraft({ ...draft, missions: next });
  };

  const handleAddMission = () => {
    setDraft({
      ...draft,
      missions: [...draft.missions, { title: 'Misi Baru', description: '' }],
    });
  };

  const handleRemoveMission = (index: number) => {
    if (draft.missions.length <= 1) return;
    setDraft({ ...draft, missions: draft.missions.filter((_, idx) => idx !== index) });
  };

  const handleMoveMission = (index: number, direction: 'up' | 'down') => {
    setDraft({ ...draft, missions: moveItemInArray(draft.missions, index, direction) });
  };

  return (
    <div className="space-y-6">
      <div className="grid xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 sm:p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-heading font-bold text-base text-ocean">
              Sambutan &amp; Profil Kepala Sekolah
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Perbarui nama, jabatan, kutipan editorial, dan pesan resmi Kepala Sekolah.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cms-kepsek-name" className="block text-xs font-semibold text-ocean mb-1">
                Nama Kepala Sekolah &amp; Gelar
              </label>
              <input
                id="cms-kepsek-name"
                type="text"
                value={draft.principalName}
                onChange={(e) => setDraft({ ...draft, principalName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
              />
            </div>
            <div>
              <label htmlFor="cms-kepsek-title" className="block text-xs font-semibold text-ocean mb-1">
                Jabatan Lengkap
              </label>
              <input
                id="cms-kepsek-title"
                type="text"
                value={draft.principalTitle}
                onChange={(e) => setDraft({ ...draft, principalTitle: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="cms-kepsek-quote" className="block text-xs font-semibold text-ocean mb-1">
                Kutipan Utama (Ditampilkan dengan Font Editorial)
              </label>
              <textarea
                id="cms-kepsek-quote"
                rows={2}
                value={draft.principalQuote}
                onChange={(e) => setDraft({ ...draft, principalQuote: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="cms-kepsek-msg" className="block text-xs font-semibold text-ocean mb-1">
                Paragraf Lengkap Sambutan Kepala Sekolah
              </label>
              <textarea
                id="cms-kepsek-msg"
                rows={4}
                value={draft.principalMessage}
                onChange={(e) => setDraft({ ...draft, principalMessage: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <ImageMediaPicker
              id="cms-kepsek-photo"
              label="Foto Potret Kepala Sekolah"
              value={draft.principalPhoto}
              onChange={(val) => setDraft({ ...draft, principalPhoto: val })}
              onError={onError}
              aspectClass="aspect-[4/3]"
              mediaLibrary={mediaLibrary}
            />
          </div>
        </div>

        <div className="xl:col-span-4 rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 space-y-3 xl:sticky xl:top-22">
          <div className="text-xs font-bold text-ocean">Pratinjau Kartu Potret</div>
          <div className="relative rounded-xl overflow-hidden aspect-[4/5] bg-slate-100 border border-slate-200">
            <img
              src={draft.principalPhoto}
              alt={draft.principalName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-[50%_26%]"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ocean/95 via-ocean/60 to-transparent p-4 pt-12 text-white">
              <div className="font-heading font-bold text-base">{draft.principalName}</div>
              <div className="text-xs text-gold font-medium">{draft.principalTitle}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Visi & Misi */}
      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-heading font-bold text-base text-ocean">
              Visi &amp; Daftar Misi Sekolah ({draft.missions.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Gunakan tombol panah untuk menggeser urutan poin misi yang tampil di halaman depan.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddMission}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-bantan text-bantan hover:bg-blue-50 text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Poin Misi</span>
          </button>
        </div>

        <div>
          <label htmlFor="cms-vision" className="block text-xs font-semibold text-ocean mb-1">
            Pernyataan Visi Sekolah
          </label>
          <textarea
            id="cms-vision"
            rows={2}
            value={draft.vision}
            onChange={(e) => setDraft({ ...draft, vision: e.target.value })}
            className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {draft.missions.map((m, idx) => (
            <div
              key={idx}
              className="rounded-lg bg-[#F3F6FA] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-bantan tabular-nums">
                  Misi {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveMission(idx, 'up')}
                    aria-label={`Geser misi ${idx + 1} ke atas`}
                    className="p-1 rounded text-slate-500 hover:text-ocean hover:bg-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === draft.missions.length - 1}
                    onClick={() => handleMoveMission(idx, 'down')}
                    aria-label={`Geser misi ${idx + 1} ke bawah`}
                    className="p-1 rounded text-slate-500 hover:text-ocean hover:bg-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  {draft.missions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMission(idx)}
                      aria-label={`Hapus misi ${idx + 1}`}
                      className="p-1 rounded text-slate-400 hover:text-crimson hover:bg-white cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <input
                type="text"
                aria-label={`Judul misi ${idx + 1}`}
                value={m.title}
                onChange={(e) => handleUpdateMission(idx, 'title', e.target.value)}
                placeholder="Judul misi"
                className="w-full px-3 py-1.5 rounded-md bg-white border border-slate-300 text-sm font-semibold text-ocean focus:outline-none focus:border-bantan"
              />
              <textarea
                rows={2}
                aria-label={`Deskripsi misi ${idx + 1}`}
                value={m.description}
                onChange={(e) => handleUpdateMission(idx, 'description', e.target.value)}
                placeholder="Penjelasan singkat misi..."
                className="w-full px-3 py-1.5 rounded-md bg-white border border-slate-300 text-xs text-slate-700 focus:outline-none focus:border-bantan"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
