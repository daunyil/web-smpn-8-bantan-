import React, { useEffect, useState } from 'react';
import { ArrowUp, Download, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { SiteSettings } from '../../types/cms';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import type { AppView } from '../SchoolNavbar';
import { SafeImage } from './landingPrimitives';

interface LandingFooterProps {
  settings: SiteSettings;
  waHref: string;
  onNavigate: (view: AppView, hash?: string) => void;
  onShowIOSGuide: () => void;
}

export const LandingFooter: React.FC<LandingFooterProps> = ({
  settings,
  waHref,
  onNavigate,
  onShowIOSGuide,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showBackTop, setShowBackTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowBackTop(window.scrollY > 520);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <footer className="bg-ocean text-white pt-16 pb-10 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-12 gap-10 pb-12 border-b border-white/15">
            <div className="md:col-span-5 space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-xl bg-white p-1 flex items-center justify-center shrink-0">
                  <SafeImage
                    src="/assets/aistudio/image_1eeadee5.png"
                    alt="Logo SMPN 8 Bantan"
                    fallbackLabel="SMPN 8"
                    className="w-full h-full object-contain"
                  />
                </span>
                <div>
                  <div className="font-heading font-extrabold text-lg">{settings.schoolName}</div>
                  <div className="text-xs text-blue-100/90">
                    NPSN {settings.npsn} · {settings.accreditation}
                  </div>
                </div>
              </div>
              <p className="text-sm text-blue-100/90 leading-relaxed max-w-md">
                Sekolah Menengah Pertama Negeri di Desa Muntai, Kecamatan Bantan, Kabupaten Bengkalis, Provinsi Riau.
              </p>

              {/* In-App PWA Install Prompt */}
              {!isInstalled && (isInstallable || isIOS) && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => (isInstallable ? install() : onShowIOSGuide())}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold border border-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-gold" />
                    <span>{isIOS ? 'Pasang Aplikasi di iPhone/iPad' : 'Pasang Aplikasi Sekolah (PWA)'}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="font-heading font-bold text-white text-sm">Layanan Sekolah</h3>
              <ul className="space-y-2.5 text-sm text-blue-100/90">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('home', 'guru')}
                    className="rounded-sm hover:text-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer"
                  >
                    Profil Guru
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('spmb')}
                    className="rounded-sm hover:text-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer"
                  >
                    SPMB Online {settings.spmbAcademicYear}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('cek-siswa')}
                    className="rounded-sm hover:text-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer"
                  >
                    Portal Wali Murid
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('pengaduan')}
                    className="rounded-sm hover:text-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer"
                  >
                    Pengaduan Wali & Siswa
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('keuangan')}
                    className="rounded-sm hover:text-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer"
                  >
                    Transparansi Keuangan
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    className="rounded-sm hover:text-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer"
                  >
                    Dashboard Admin & OSIS
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-3">
              <h3 className="font-heading font-bold text-white text-sm">Kontak Resmi</h3>
              <ul className="space-y-3 text-sm text-blue-100/90">
                <li className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-gold shrink-0 mt-1" />
                  <div className="space-y-1.5">
                    <span className="block leading-relaxed">{settings.address}</span>
                    <a
                      href={settings.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-sm text-xs font-semibold text-gold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                    >
                      <span>Buka di Google Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </li>
                <li className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-gold shrink-0" />
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-sm hover:text-gold transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                  >
                    {settings.whatsapp.replace(/^62/, '0')} (Telepon / WhatsApp)
                  </a>
                </li>
                <li className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-gold shrink-0" />
                  <a
                    href={`mailto:${settings.email}`}
                    className="rounded-sm hover:text-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                  >
                    {settings.email}
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-slate-200">
            <div>© {new Date().getFullYear()} {settings.schoolName}, Kabupaten Bengkalis. Seluruh hak cipta dilindungi.</div>
            <div>Portal Informasi Resmi Pendidikan · Desa Muntai, Riau</div>
          </div>
        </div>
      </footer>

      {/* Back-to-Top Button */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        title="Kembali ke atas"
        aria-label="Kembali ke atas"
        aria-hidden={!showBackTop}
        tabIndex={showBackTop ? 0 : -1}
        className={`fixed bottom-19 sm:bottom-20 right-4 sm:right-5 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-ocean/90 hover:bg-ocean text-white flex items-center justify-center shadow-lg border border-white/20 transition-[opacity,transform] duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer no-print ${
          showBackTop ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-3 pointer-events-none'
        }`}
      >
        <ArrowUp className="w-4 h-4" />
      </button>

      {/* Floating WhatsApp Button */}
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        title="Hubungi SMPN 8 Bantan via WhatsApp"
        aria-label="Hubungi SMPN 8 Bantan via WhatsApp"
        className="fixed bottom-4 sm:bottom-5 right-4 sm:right-5 z-30 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-leaf hover:bg-emerald-800 text-white flex items-center justify-center shadow-lg transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold no-print"
      >
        <MessageCircle className="w-5 h-5" />
      </a>
    </>
  );
};
