import React, { useState } from 'react';
import { ChevronDown, ExternalLink, MessageCircle } from 'lucide-react';
import type { SiteSettings } from '../types/cms';
import { PATHWAYS } from './spmb/spmbFormHelpers';
import { SpmbRegistrationForm } from './spmb/SpmbRegistrationForm';
import { SpmbStatusLookup } from './spmb/SpmbStatusLookup';

interface SpmbPageProps {
  settings: SiteSettings;
}

export const SpmbPage: React.FC<SpmbPageProps> = ({ settings }) => {
  const [activeTab, setActiveTab] = useState<'daftar' | 'status'>('daftar');

  const waHref = `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(
    'Halo Panitia SPMB SMPN 8 Bantan, saya ingin berkonsultasi mengenai pendaftaran peserta didik baru.'
  )}`;

  const showRegionPortal = settings.spmbMode === 'DUAL' || settings.spmbMode === 'INTEGRASI_DAERAH';
  const showMandiriForm = settings.spmbMode === 'DUAL' || settings.spmbMode === 'MANDIRI';

  const handleStartRegistration = () => {
    setActiveTab('daftar');
    window.setTimeout(() => {
      const el = document.getElementById('spmb-form-card');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  return (
    <main className="pt-20 pb-10 bg-[#F3F6FA] min-h-screen print:pt-4 print:pb-4 print:bg-white">
      <div className="max-w-2xl mx-auto px-4 sm:px-5 space-y-3.5">
        {/* Compact Header Strip with Proper CTA Hierarchy */}
        <section className="rounded-2xl bg-ocean text-white px-4 py-4 sm:px-5 sm:py-4 space-y-2 no-print">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-[11px] font-bold text-gold uppercase tracking-wider">
              SPMB TA {settings.spmbAcademicYear} · Standar Dapodik
            </span>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-100 hover:text-gold transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-gold" />
              <span>Bantuan WA</span>
            </a>
          </div>
          <h1 className="font-heading text-xl sm:text-2xl font-extrabold leading-tight">
            Portal SPMB Online {settings.schoolName}
          </h1>
          <p className="text-xs text-blue-100 leading-relaxed">
            {settings.spmbScheduleText}
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-2">
            {showMandiriForm && (
              <button
                type="button"
                onClick={handleStartRegistration}
                className="inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-gold hover:bg-yellow-400 text-ocean font-heading font-bold text-xs cursor-pointer"
              >
                Mulai Pra-Pendaftaran
              </button>
            )}
            {showMandiriForm && (
              <button
                type="button"
                onClick={() => setActiveTab('status')}
                className="inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold text-xs border border-white/20 cursor-pointer"
              >
                Cek Status &amp; Kartu
              </button>
            )}
            {showRegionPortal && (
              <a
                href={settings.spmbPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-white/25 hover:bg-white/10 text-blue-100 hover:text-white font-medium text-xs"
              >
                <span>Portal Disdik Bengkalis</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </section>

        {/* Compact Collapsible 4-Pathway Strip */}
        <details className="group rounded-xl bg-[#FAFBFD] shadow-2xs ring-1 ring-ocean/[0.06] no-print">
          <summary className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs cursor-pointer list-none select-none">
            <span className="text-slate-600 truncate">
              <strong className="text-ocean">4 Jalur:</strong> Zonasi ≥50% · Afirmasi ≥15% · Prestasi ≤30% · Pindahan ≤5%
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-bantan shrink-0">
              <span>Rincian</span>
              <ChevronDown className="w-3.5 h-3.5 transition-transform group-open:rotate-180" />
            </span>
          </summary>
          <div className="px-4 pb-3.5 pt-2 border-t border-ocean/[0.06] grid sm:grid-cols-2 gap-2.5">
            {PATHWAYS.map((p) => (
              <div key={p.name} className="rounded-lg bg-[#F3F6FA] p-3 space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-heading font-bold text-xs text-ocean">Jalur {p.name}</span>
                  <span className="text-[11px] font-bold text-bantan">{p.quota}</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{p.detail}</p>
              </div>
            ))}
          </div>
        </details>

        {/* Tabs: Formulir vs Cek Status */}
        {showMandiriForm && (
          <section className="space-y-3">
            <div
              role="tablist"
              aria-label="Layanan SPMB Mandiri"
              className="grid grid-cols-2 p-1 bg-[#E9EFF6] rounded-xl no-print"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'daftar'}
                onClick={() => setActiveTab('daftar')}
                className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  activeTab === 'daftar'
                    ? 'bg-[#FAFBFD] text-ocean shadow-xs'
                    : 'text-slate-600 hover:text-ocean'
                }`}
              >
                Formulir Pra-Pendaftaran
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'status'}
                onClick={() => setActiveTab('status')}
                className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  activeTab === 'status'
                    ? 'bg-[#FAFBFD] text-ocean shadow-xs'
                    : 'text-slate-600 hover:text-ocean'
                }`}
              >
                Cek Status &amp; Cetak Kartu
              </button>
            </div>

            {activeTab === 'daftar' && <SpmbRegistrationForm settings={settings} />}
            {activeTab === 'status' && <SpmbStatusLookup settings={settings} />}
          </section>
        )}
      </div>
    </main>
  );
};
