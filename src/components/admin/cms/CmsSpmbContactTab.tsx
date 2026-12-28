import React from 'react';
import type { SiteSettings, SpmbMode } from '../../../types';

interface CmsSpmbContactTabProps {
  draft: SiteSettings;
  setDraft: React.Dispatch<React.SetStateAction<SiteSettings>>;
  onSaveSettings: (e?: React.FormEvent) => Promise<void>;
}

export const CmsSpmbContactTab: React.FC<CmsSpmbContactTabProps> = ({
  draft,
  setDraft,
  onSaveSettings,
}) => {
  return (
    <form
      onSubmit={onSaveSettings}
      className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 sm:p-6 space-y-6"
    >
      <div className="space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="font-heading font-bold text-base text-ocean">
            Konfigurasi Portal SPMB &amp; Tautan Eksternal
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Pastikan seluruh tautan eksternal diawali <span className="font-mono">https://</span> agar aman bagi pengunjung.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cms-spmb-mode" className="block text-xs font-semibold text-ocean mb-1">
              Mode Modul SPMB
            </label>
            <select
              id="cms-spmb-mode"
              value={draft.spmbMode}
              onChange={(e) => setDraft({ ...draft, spmbMode: e.target.value as SpmbMode })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
            >
              <option value="DUAL">Dual-Mode (Integrasi Disdik + Pra-Pendaftaran Mandiri)</option>
              <option value="INTEGRASI_DAERAH">Integrasi Portal Disdik Bengkalis Saja</option>
              <option value="MANDIRI">Pra-Pendaftaran Mandiri Sekolah Saja</option>
            </select>
          </div>
          <div>
            <label htmlFor="cms-spmb-year" className="block text-xs font-semibold text-ocean mb-1">
              Tahun Ajaran SPMB
            </label>
            <input
              id="cms-spmb-year"
              type="text"
              value={draft.spmbAcademicYear}
              onChange={(e) => setDraft({ ...draft, spmbAcademicYear: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="cms-spmb-sched" className="block text-xs font-semibold text-ocean mb-1">
              Teks Jadwal &amp; Keterangan SPMB
            </label>
            <input
              id="cms-spmb-sched"
              type="text"
              value={draft.spmbScheduleText}
              onChange={(e) => setDraft({ ...draft, spmbScheduleText: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
            />
          </div>
          <div>
            <label htmlFor="cms-spmb-url" className="block text-xs font-semibold text-ocean mb-1">
              Tautan Portal SPMB Disdik Bengkalis
            </label>
            <input
              id="cms-spmb-url"
              type="url"
              value={draft.spmbPortalUrl}
              onChange={(e) => setDraft({ ...draft, spmbPortalUrl: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
            />
          </div>
          <div>
            <label htmlFor="cms-kubuku-url" className="block text-xs font-semibold text-ocean mb-1">
              Tautan Perpustakaan Digital (SIBI / E-Book)
            </label>
            <input
              id="cms-kubuku-url"
              type="url"
              placeholder="https://buku.kemendikdasmen.go.id/katalog"
              value={draft.kubukuUrl}
              onChange={(e) => setDraft({ ...draft, kubukuUrl: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
            />
          </div>
        </div>
      </div>

      <div className="pt-5 border-t border-ocean/[0.06] space-y-4">
        <h3 className="font-heading font-bold text-base text-ocean">
          Kontak Resmi &amp; Alamat Sekolah
        </h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cms-wa" className="block text-xs font-semibold text-ocean mb-1">
              Nomor WhatsApp Resmi (diawali 62...)
            </label>
            <input
              id="cms-wa"
              type="text"
              value={draft.whatsapp}
              onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
            />
          </div>
          <div>
            <label htmlFor="cms-email" className="block text-xs font-semibold text-ocean mb-1">
              Email Resmi Sekolah
            </label>
            <input
              id="cms-email"
              type="email"
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="cms-address" className="block text-xs font-semibold text-ocean mb-1">
              Alamat Lengkap Sekolah
            </label>
            <input
              id="cms-address"
              type="text"
              value={draft.address}
              onChange={(e) => setDraft({ ...draft, address: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="cms-maps" className="block text-xs font-semibold text-ocean mb-1">
              Tautan Google Maps Lokasi Sekolah
            </label>
            <input
              id="cms-maps"
              type="url"
              value={draft.mapsUrl}
              onChange={(e) => setDraft({ ...draft, mapsUrl: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
            />
          </div>
        </div>
      </div>
    </form>
  );
};
