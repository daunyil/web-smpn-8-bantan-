import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ExternalLink, Menu, X } from 'lucide-react';
import type { SiteSettings } from '../types';

export type AppView = 'home' | 'spmb' | 'keuangan' | 'cek-siswa' | 'pengaduan' | 'admin';

interface SchoolNavbarProps {
  settings: SiteSettings;
  activeView: AppView;
  onNavigate: (view: AppView, hash?: string) => void;
  onOpenAnnouncements: () => void;
}

interface QuickServiceItem {
  id: string;
  label: string;
  description: string;
  active?: boolean;
  externalHref?: string;
  onSelect?: () => void;
}

export const SchoolNavbar: React.FC<SchoolNavbarProps> = ({
  settings,
  activeView,
  onNavigate,
  onOpenAnnouncements,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [inTeachersSection, setInTeachersSection] = useState(false);

  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const isOverlayHero = activeView === 'home' && !scrolled && !mobileOpen;
  const isServiceViewActive =
    activeView === 'spmb' ||
    activeView === 'pengaduan' ||
    activeView === 'cek-siswa' ||
    activeView === 'admin';

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 36);

      const docEl = document.documentElement;
      const maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, y / maxScroll)));

      if (activeView === 'home') {
        const guruEl = document.getElementById('guru');
        if (guruEl) {
          const rect = guruEl.getBoundingClientRect();
          setInTeachersSection(rect.top <= 140 && rect.bottom >= 140);
        } else {
          setInTeachersSection(false);
        }
      } else {
        setInTeachersSection(false);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [activeView]);

  // Close dropdown on outside click or Escape
  useEffect(() => {
    if (!servicesOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setServicesOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setServicesOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [servicesOpen]);

  const handleNav = (view: AppView, hash?: string) => {
    setMobileOpen(false);
    setServicesOpen(false);
    onNavigate(view, hash);
  };

  // Single data-driven registry so adding future school services takes 1 config item
  const serviceItems: QuickServiceItem[] = useMemo(() => {
    const waHref = `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(
      `Assalamu'alaikum Admin / TU ${settings.schoolName}, saya ingin bertanya informasi layanan sekolah.`
    )}`;
    return [
      {
        id: 'portal-wali',
        label: 'Portal Wali Murid',
        description: 'Cek nilai rapor, kehadiran, jadwal & poin anak',
        active: activeView === 'cek-siswa',
        onSelect: () => handleNav('cek-siswa'),
      },
      {
        id: 'spmb',
        label: `SPMB Online ${settings.spmbAcademicYear}`,
        description: 'Pendaftaran peserta didik baru (standar Dapodik)',
        active: activeView === 'spmb',
        onSelect: () => handleNav('spmb'),
      },
      {
        id: 'pengaduan',
        label: 'Pengaduan Wali & Siswa',
        description: 'Kirim laporan/aspirasi resmi & lacak kode tiket',
        active: activeView === 'pengaduan',
        onSelect: () => handleNav('pengaduan'),
      },
      {
        id: 'pengumuman',
        label: 'Pengumuman & Agenda Sekolah',
        description: 'Info resmi terbaru & jadwal kegiatan semester',
        onSelect: () => {
          setMobileOpen(false);
          setServicesOpen(false);
          onOpenAnnouncements();
        },
      },
      {
        id: 'kubuku',
        label: 'Perpustakaan Digital Kubuku',
        description: 'Baca e-book pelajaran & literasi resmi sekolah',
        externalHref: settings.kubukuUrl,
      },
      {
        id: 'kontak-admin',
        label: 'Kontak Admin / TU (WhatsApp)',
        description: `Layanan cepat tata usaha (${settings.whatsapp.replace(/^62/, '0')})`,
        externalHref: waHref,
      },
    ];
  }, [settings, activeView, onOpenAnnouncements]);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-[background-color,color,border-color,box-shadow] duration-200 no-print ${
        isOverlayHero
          ? 'bg-transparent text-white'
          : 'bg-white text-ocean border-b border-slate-200/80 shadow-xs'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-18 sm:h-20 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark + Official School Logo */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="group flex items-center gap-3 shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold rounded-lg cursor-pointer"
          >
            <span className="w-10 h-10 rounded-xl bg-white p-1 shadow-xs flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
              <img
                src="/assets/aistudio/image_1eeadee5.png"
                alt="Logo Resmi SMPN 8 Bantan"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </span>
            <span
              className={`font-heading font-extrabold text-base sm:text-lg tracking-tight whitespace-nowrap shrink-0 transition-colors duration-200 ${
                isOverlayHero ? 'text-white' : 'text-ocean'
              }`}
            >
              {settings.schoolName}
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Primary Navigation Links */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden lg:flex items-center gap-8 text-sm font-semibold"
          >
            <button
              type="button"
              onClick={() => handleNav('home')}
              className={`whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer pb-0.5 border-b-2 ${
                activeView === 'home' && !inTeachersSection
                  ? isOverlayHero
                    ? 'border-gold text-gold'
                    : 'border-bantan text-bantan'
                  : 'border-transparent hover:text-gold'
              }`}
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => handleNav('home', 'guru')}
              className={`whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer pb-0.5 border-b-2 ${
                activeView === 'home' && inTeachersSection
                  ? 'border-bantan text-bantan'
                  : 'border-transparent hover:text-gold'
              }`}
            >
              Profil Guru
            </button>
            <button
              type="button"
              onClick={() => handleNav('keuangan')}
              className={`whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer pb-0.5 border-b-2 ${
                activeView === 'keuangan'
                  ? 'border-bantan text-bantan'
                  : 'border-transparent hover:text-gold'
              }`}
            >
              Keuangan
            </button>
          </nav>

          {/* Zone 3: Primary CTA + Far-Right Layanan Dropdown + Mobile Drawer Toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNav('cek-siswa')}
              className={`hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-lg font-heading font-bold text-xs sm:text-sm whitespace-nowrap shrink-0 transition-[background-color,transform,box-shadow] duration-150 active:scale-[0.98] cursor-pointer ${
                activeView === 'cek-siswa'
                  ? 'bg-bantan text-white'
                  : 'bg-gold hover:bg-yellow-400 text-ocean shadow-xs'
              }`}
            >
              Portal Wali Murid
            </button>

            {/* Far-Right Layanan Dropdown (Desktop) */}
            <div ref={dropdownRef} className="relative hidden lg:block">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={servicesOpen}
                onClick={() => setServicesOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                  isOverlayHero
                    ? servicesOpen || isServiceViewActive
                      ? 'bg-white/20 border-gold text-gold'
                      : 'bg-white/10 hover:bg-white/20 border-white/25 text-white'
                    : servicesOpen || isServiceViewActive
                      ? 'bg-blue-50 border-bantan text-bantan'
                      : 'bg-white hover:bg-slate-50 border-slate-300 text-ocean'
                }`}
              >
                <span>Layanan</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-150 ${
                    servicesOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {servicesOpen && (
                <div
                  role="menu"
                  aria-label="Daftar Layanan Cepat Sekolah"
                  className="absolute right-0 top-full mt-3 w-80 rounded-xl bg-white text-ocean border border-slate-200 shadow-2xl ring-1 ring-ocean/5 py-2 z-50"
                >
                  {serviceItems.map((item) =>
                    item.externalHref ? (
                      <a
                        key={item.id}
                        role="menuitem"
                        href={item.externalHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setServicesOpen(false)}
                        className="flex items-start justify-between gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-ocean leading-snug">
                            {item.label}
                          </div>
                          <div className="text-xs text-slate-500 font-normal mt-0.5 leading-snug">
                            {item.description}
                          </div>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-1" />
                      </a>
                    ) : (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        onClick={item.onSelect}
                        className={`w-full text-left px-4 py-2.5 transition-colors cursor-pointer ${
                          item.active ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div
                          className={`text-sm font-semibold leading-snug ${
                            item.active ? 'text-bantan' : 'text-ocean'
                          }`}
                        >
                          {item.label}
                        </div>
                        <div className="text-xs text-slate-500 font-normal mt-0.5 leading-snug">
                          {item.description}
                        </div>
                      </button>
                    )
                  )}

                  {/* Internal Portal Section: Dashboard Admin & Redaksi OSIS */}
                  <div className="my-1.5 border-t border-slate-200" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNav('admin')}
                    className={`w-full text-left px-4 py-2.5 transition-colors cursor-pointer ${
                      activeView === 'admin' ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div
                      className={`text-sm font-semibold leading-snug ${
                        activeView === 'admin' ? 'text-bantan' : 'text-ocean'
                      }`}
                    >
                      Dashboard Admin & Redaksi OSIS
                    </div>
                    <div className="text-xs text-slate-500 font-normal mt-0.5 leading-snug">
                      Login Operator, Guru, Bendahara, BK & Pengurus OSIS
                    </div>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              aria-expanded={mobileOpen}
              className={`lg:hidden p-2.5 rounded-lg transition-colors duration-150 cursor-pointer ${
                isOverlayHero
                  ? 'bg-white/15 hover:bg-white/25 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-ocean'
              }`}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Subtle 2px School-Gold Reading Progress Bar (Compositor-Only scaleX) */}
      {activeView === 'home' && scrolled && (
        <div
          aria-hidden="true"
          className="absolute bottom-0 inset-x-0 h-[2px] bg-slate-200/50 overflow-hidden pointer-events-none"
        >
          <div
            className="h-full bg-gold origin-left transition-transform duration-100 ease-out"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Navigasi Seluler"
          className="lg:hidden bg-white text-ocean border-t border-slate-200 shadow-2xl px-4 py-4 space-y-1 max-h-[82vh] overflow-y-auto"
        >
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-semibold hover:bg-slate-100 cursor-pointer"
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => handleNav('home', 'guru')}
            className="w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-semibold hover:bg-slate-100 cursor-pointer"
          >
            Profil Guru & Staf
          </button>
          <button
            type="button"
            onClick={() => handleNav('keuangan')}
            className="w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-semibold hover:bg-slate-100 cursor-pointer"
          >
            Transparansi Keuangan
          </button>

          <div className="pt-3 mt-2 border-t border-slate-200 space-y-1">
            <div className="px-3.5 pb-1 text-xs font-bold text-slate-500">
              Layanan Sekolah
            </div>
            {serviceItems.map((item) =>
              item.externalHref ? (
                <a
                  key={item.id}
                  href={item.externalHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-sm font-semibold hover:bg-slate-100"
                >
                  <span>{item.label}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </a>
              ) : (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onSelect}
                  className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer ${
                    item.active ? 'bg-blue-50 text-bantan' : 'hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              )
            )}
          </div>

          <div className="pt-3 mt-2 border-t border-slate-200 space-y-1">
            <div className="px-3.5 pb-1 text-xs font-bold text-slate-500">
              Portal Internal
            </div>
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer ${
                activeView === 'admin' ? 'bg-blue-50 text-bantan' : 'hover:bg-slate-100'
              }`}
            >
              Dashboard Admin & Redaksi OSIS
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleNav('cek-siswa')}
            className="w-full mt-3 px-4 py-3 rounded-lg bg-gold text-ocean text-center font-heading font-bold text-sm cursor-pointer"
          >
            Portal Wali Murid (Cek Nilai Anak)
          </button>
        </nav>
      )}
    </header>
  );
};
