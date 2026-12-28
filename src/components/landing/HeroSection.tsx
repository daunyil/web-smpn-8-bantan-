import React from 'react';
import {
  ArrowRight,
  Bell,
  ChevronRight,
  FileText,
  Megaphone,
  Paperclip,
} from 'lucide-react';
import type { PublicBootstrapPayload, SiteSettings } from '../../types/cms';
import type { Announcement } from '../../types/public';
import type { AppView } from '../SchoolNavbar';
import { AnimatedNumber } from './landingPrimitives';

interface HeroSectionProps {
  settings: SiteSettings;
  announcements: Announcement[];
  notificationsCount: number;
  stats: PublicBootstrapPayload['stats'];
  onNavigate: (view: AppView, hash?: string) => void;
  onOpenLetter: (ann: Announcement) => void;
  onOpenNotifPanel: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  settings,
  announcements,
  notificationsCount,
  stats,
  onNavigate,
  onOpenLetter,
  onOpenNotifPanel,
}) => {
  const latestAnnouncement = announcements[0];
  const secondaryAnnouncements = announcements.slice(1, 3);
  const showAnnouncementBoard = settings.sections.showAnnouncementBar && Boolean(latestAnnouncement);

  return (
    <section id="beranda" className="relative pb-6 sm:pb-8 bg-[#E9EFF6]">
      <div className="relative min-h-[70vh] lg:min-h-[74vh] flex items-center pt-18 sm:pt-24 pb-22 sm:pb-24 lg:pb-26 xl:pb-30 overflow-hidden bg-ocean">
        <img
          src={settings.heroImage}
          alt="Lingkungan Gedung SMPN 8 Bantan, Desa Muntai"
          loading="eager"
          decoding="async"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center animate-hero-settle"
        />
        <div className="absolute inset-0 hero-scrim" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div
            className={
              showAnnouncementBoard
                ? 'grid lg:grid-cols-12 gap-5 sm:gap-7 lg:gap-10 items-center'
                : 'max-w-3xl'
            }
          >
            {/* Left Column: School Identity & Single Dominant Primary CTA */}
            <div className={showAnnouncementBoard ? 'lg:col-span-7 space-y-3.5 sm:space-y-6' : 'space-y-6'}>
              <p
                className="text-xs sm:text-sm font-semibold text-gold tracking-wide animate-fade-up"
                style={{ animationDelay: '0ms' }}
              >
                {settings.accreditation} · NPSN {settings.npsn} · Desa Muntai, Kabupaten Bengkalis
              </p>

              <h1
                className="font-heading font-extrabold text-white leading-[1.12] tracking-tight hero-text-shadow text-balance animate-fade-up"
                style={{ fontSize: 'clamp(1.75rem, 3.8vw, 3.35rem)', animationDelay: '70ms' }}
              >
                {settings.heroTitle}{' '}
                <span className="text-gold">{settings.heroHighlight}</span>
              </h1>

              <p
                className="text-sm sm:text-base lg:text-lg text-slate-100 leading-relaxed max-w-2xl animate-fade-up"
                style={{ animationDelay: '130ms' }}
              >
                {settings.heroSubtitle}
              </p>

              <div
                className="pt-0.5 flex flex-wrap items-center gap-2.5 sm:gap-3 animate-fade-up"
                style={{ animationDelay: '190ms' }}
              >
                <button
                  type="button"
                  onClick={() => onNavigate('spmb')}
                  className="group inline-flex items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3.5 rounded-lg bg-gold hover:bg-yellow-400 text-ocean font-heading font-bold text-xs sm:text-base whitespace-nowrap transition-[background-color,transform,box-shadow] duration-150 shadow-lg shadow-ocean/30 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-ocean cursor-pointer"
                >
                  <span>Info SPMB {settings.spmbAcademicYear}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'guru')}
                  className="inline-flex items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3.5 rounded-lg bg-white/12 hover:bg-white/22 backdrop-blur-sm text-white font-heading font-semibold text-xs sm:text-base border border-white/25 whitespace-nowrap transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-ocean cursor-pointer"
                >
                  <span>Profil Guru</span>
                </button>
              </div>
            </div>

            {/* Right Column (Above-the-Fold): Focused Frosted Glass Announcement Card */}
            {showAnnouncementBoard && latestAnnouncement && (
              <aside
                aria-label="Pengumuman Resmi Sekolah"
                className="lg:col-span-5 w-full animate-card-pop"
                style={{ animationDelay: '160ms' }}
              >
                <div className="rounded-2xl bg-[#06183D]/82 backdrop-blur-xl text-white shadow-2xl shadow-black/25 ring-1 ring-white/15 overflow-hidden">
                  <div className="px-5 sm:px-6 pt-4 sm:pt-5 pb-3.5 border-b border-white/12 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Megaphone className="w-4 h-4 text-gold shrink-0" />
                      <h2 className="font-heading font-bold text-sm sm:text-[15px] tracking-tight text-white truncate">
                        Pengumuman Resmi
                      </h2>
                    </div>
                    <span className="text-xs font-semibold text-gold whitespace-nowrap shrink-0 tabular-nums">
                      {announcements.length} Aktif
                    </span>
                  </div>

                  {/* Featured Announcement (Opens Official School Letter Modal) */}
                  <button
                    type="button"
                    onClick={() => onOpenLetter(latestAnnouncement)}
                    className="w-full text-left px-5 sm:px-6 py-4 sm:py-5 space-y-2 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold transition-colors duration-150 group cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-blue-100/90">
                      <span className="font-semibold text-gold">
                        {latestAnnouncement.letterUrgency ||
                          (latestAnnouncement.isImportant ? 'Penting' : 'Info Sekolah')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{latestAnnouncement.dateLabel}</span>
                      {latestAnnouncement.letterNumber && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-xs text-blue-100/90 tabular-nums">
                            No. {latestAnnouncement.letterNumber}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-heading font-bold text-base sm:text-lg text-white group-hover:text-gold transition-colors leading-snug">
                      {latestAnnouncement.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed line-clamp-2">
                      {latestAnnouncement.content}
                    </p>
                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                      <span className="inline-flex items-center gap-1.5 text-gold group-hover:translate-x-0.5 transition-transform duration-150">
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span>Baca Surat Resmi</span>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                      </span>
                      {latestAnnouncement.attachment && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-100/90">
                          <Paperclip className="w-3 h-3 shrink-0" />
                          <span>Lampiran tersedia</span>
                        </span>
                      )}
                    </div>
                  </button>

                  {/* Secondary Announcements on Same Unified Surface */}
                  {secondaryAnnouncements.length > 0 && (
                    <div className="border-t border-white/10 divide-y divide-white/10">
                      {secondaryAnnouncements.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onOpenLetter(item)}
                          className="w-full px-5 sm:px-6 py-3 text-left group flex items-center justify-between gap-3 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold transition-colors duration-150 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-blue-100/90 flex items-center gap-1.5">
                              <span>{item.dateLabel}</span>
                              {item.attachment && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-0.5 text-gold">
                                    <Paperclip className="w-3 h-3" />
                                    <span>Lampiran</span>
                                  </span>
                                </>
                              )}
                            </div>
                            <div className="text-xs sm:text-sm font-semibold text-white group-hover:text-gold transition-colors line-clamp-1">
                              {item.title}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-blue-100/90 group-hover:text-gold group-hover:translate-x-0.5 shrink-0 transition-[color,transform] duration-150" />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Focused Footer Link to Announcements Modal */}
                  <div className="px-5 sm:px-6 py-3.5 border-t border-white/12 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={onOpenNotifPanel}
                      className="group inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 text-xs font-semibold text-gold hover:text-yellow-300 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>Lihat Semua ({announcements.length + notificationsCount})</span>
                      <ChevronRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </button>
                  </div>
                </div>
              </aside>
            )}
          </div>
        </div>
      </div>

      {/* Floating Stats Bar — Anti-Glare Surface & Minimal Hairline Dividers */}
      <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 sm:-mt-14">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-5 lg:gap-y-0 lg:divide-x lg:divide-ocean/[0.08] bg-[#FAFBFD] rounded-2xl p-4 sm:p-5 lg:p-6 shadow-xl shadow-ocean/10 ring-1 ring-ocean/[0.05]">
          <div className="space-y-1 pr-4 lg:pr-6">
            <div className="font-heading text-3xl sm:text-4xl font-extrabold text-ocean tabular-nums">
              <AnimatedNumber value={stats.studentsCount} />
            </div>
            <div className="text-xs sm:text-sm font-semibold text-ocean">Siswa Aktif</div>
            <div className="text-xs text-slate-500">
              Sem. {settings.activeSemester || 'Ganjil'} · {settings.spmbAcademicYear}
            </div>
          </div>
          <div className="space-y-1 pl-4 lg:px-6 border-l border-ocean/[0.08] lg:border-l-0">
            <div className="font-heading text-3xl sm:text-4xl font-extrabold text-ocean tabular-nums">
              <AnimatedNumber value={stats.teachersCount} />
            </div>
            <div className="text-xs sm:text-sm font-semibold text-ocean">Guru & Staf</div>
            <div className="text-xs text-slate-500">Pendidik & Tenaga</div>
          </div>
          <div className="space-y-1 pr-4 lg:px-6 pt-4 lg:pt-0 border-t border-ocean/[0.08] lg:border-t-0">
            <div className="font-heading text-3xl sm:text-4xl font-extrabold text-ocean tabular-nums">
              <AnimatedNumber value={stats.rombelCount} />
            </div>
            <div className="text-xs sm:text-sm font-semibold text-ocean">Rombel Belajar</div>
            <div className="text-xs text-slate-500">Kelas VII – IX</div>
          </div>
          <div className="space-y-1 pl-4 lg:pl-6 pt-4 lg:pt-0 border-t border-l border-ocean/[0.08] lg:border-t-0 lg:border-l-0">
            <div className="font-heading text-3xl sm:text-4xl font-extrabold text-ocean tabular-nums">
              <AnimatedNumber
                value={stats.establishedYear}
                startFrom={Math.max(1980, stats.establishedYear - 20)}
                durationMs={680}
              />
            </div>
            <div className="text-xs sm:text-sm font-semibold text-ocean">Berdiri Sejak</div>
            <div className="text-xs text-slate-500">Desa Muntai, Bantan</div>
          </div>
        </div>
      </div>
    </section>
  );
};
