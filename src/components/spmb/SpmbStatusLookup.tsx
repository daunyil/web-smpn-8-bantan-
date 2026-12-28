import React, { useState } from 'react';
import { Search } from 'lucide-react';
import type { SiteSettings } from '../../types/cms';
import type { SpmbRegistration } from '../../types/spmb';
import { apiRequest, ApiError } from '../../lib/api';
import { SpmbReceiptCard } from './SpmbReceiptCard';

interface SpmbStatusLookupProps {
  settings: SiteSettings;
}

export const SpmbStatusLookup: React.FC<SpmbStatusLookupProps> = ({ settings }) => {
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [foundReg, setFoundReg] = useState<SpmbRegistration | null>(null);

  const handleStatusLookup = async (e: React.FormEvent, preset?: string) => {
    e.preventDefault();
    const code = (preset ?? lookupQuery).trim();
    if (!code) {
      setLookupError('Masukkan nomor registrasi (contoh: SPMB-2026-0001) atau NISN.');
      return;
    }
    setLookupQuery(code);
    setLookupError('');
    setLookupLoading(true);
    try {
      const res = await apiRequest<{ registration: SpmbRegistration }>(
        `/api/public/spmb/status/${encodeURIComponent(code)}`
      );
      setFoundReg(res.registration);
    } catch (err) {
      setFoundReg(null);
      setLookupError(err instanceof ApiError ? err.message : 'Data pendaftaran tidak ditemukan.');
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <div className="space-y-6 lg:space-y-4">
      <form
        onSubmit={(e) => handleStatusLookup(e)}
        className="rounded-2xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-6 sm:p-8 lg:p-5 xl:p-6 space-y-4 lg:space-y-3 no-print"
      >
        <h2 className="font-heading font-bold text-xl lg:text-lg text-ocean">
          Cek Status Verifikasi &amp; Cetak Kartu Bukti
        </h2>
        <div className="flex flex-col sm:flex-row gap-3 lg:gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Nomor Registrasi atau NISN"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder="Masukkan Nomor Registrasi (mis. SPMB-2026-0001) atau NISN"
              className="w-full pl-10 pr-4 py-3 lg:py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono focus:outline-none focus:border-bantan"
            />
          </div>
          <button
            type="submit"
            disabled={lookupLoading}
            className="px-6 py-3 lg:px-5 lg:py-2 rounded-lg bg-ocean hover:bg-bantan text-white font-heading font-bold text-sm whitespace-nowrap cursor-pointer"
          >
            {lookupLoading ? 'Mencari...' : 'Periksa Status'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>Contoh nomor terdaftar:</span>
          {['SPMB-2026-0001', 'SPMB-2026-0002', 'SPMB-2026-0003'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={(e) => handleStatusLookup(e, sample)}
              className="font-mono font-semibold text-bantan hover:underline cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>

        {lookupError && (
          <div role="alert" className="text-sm text-crimson font-medium">
            {lookupError}
          </div>
        )}
      </form>

      {foundReg && <SpmbReceiptCard reg={foundReg} settings={settings} isPublicLookup />}
    </div>
  );
};
