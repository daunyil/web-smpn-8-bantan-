import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Bell,
  BellRing,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Maximize2,
  Megaphone,
  MessageCircle,
  Paperclip,
  Phone,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  Announcement,
  GalleryItem,
  LandingSectionKey,
  MadingArticle,
  PublicBootstrapPayload,
  TeacherCategory,
} from '../types';
import { formatEventDateParts, formatRupiah } from '../lib/schoolLogic';
import { normalizeSectionOrder } from '../lib/cmsStudio';
import { apiRequest } from '../lib/api';
import {
  requestBrowserNotificationPermission,
  showLocalBrowserNotification,
  usePWAInstall,
} from '../hooks/usePWAInstall';
import type { AppView } from './SchoolNavbar';
import { OfficialAnnouncementModal } from './OfficialAnnouncementModal';

interface LandingPageProps {
  data: PublicBootstrapPayload;
  onNavigate: (view: AppView, hash?: string) => void;
  openNotifRequested?: boolean;
  onNotifHandled?: () => void;
}

function getInitials(name: string): string {
  const clean = name.replace(/,.*$/, '').replace(/\b(M|S|H|Drs|Hj)\./g, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'GR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function formatNoBreakClass(text: string): string {
  // Prevent Roman-numeral class codes like "IX-A" or "VII-B" from splitting across lines
  return text.replace(/\b(VII|VIII|IX)-([A-Z])\b/g, '$1\u2011$2');
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function useInViewOnce<T extends Element>(threshold = 0.1) {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -24px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, visible };
}

const AnimatedNumber: React.FC<{
  value: number;
  startFrom?: number;
  durationMs?: number;
  formatter?: (val: number) => string;
}> = ({ value, startFrom = 0, durationMs = 760, formatter }) => {
  const { ref, visible } = useInViewOnce<HTMLSpanElement>(0.15);
  const [display, setDisplay] = useState<number>(value);

  useEffect(() => {
    if (!visible || prefersReducedMotion()) {
      setDisplay(value);
      return;
    }
    let rafId = 0;
    const from = Math.min(startFrom, value);
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(from + (value - from) * eased);
      setDisplay(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    setDisplay(from);
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [visible, value, startFrom, durationMs]);

  return (
    <span ref={ref} className="tabular-nums">
      {formatter ? formatter(display) : display}
    </span>
  );
};

const AnimatedSignature: React.FC = () => {
  const { ref, visible } = useInViewOnce<SVGSVGElement>(0.25);

  return (
    <svg
      ref={ref}
      viewBox="0 0 180 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="w-36 h-12 text-ocean shrink-0"
    >
      <path
        d="M12 40C24 14 32 10 30 38C29 44 42 18 52 16C58 15 48 39 58 38C70 37 78 24 88 26C95 27 89 37 100 36C116 35 138 28 166 24"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={100}
        className={`signature-path ${visible ? 'signature-path-drawn' : ''}`}
      />
      <path
        d="M22 46C60 41 110 38 154 39"
        stroke="#EAB308"
        strokeWidth="1.8"
        strokeLinecap="round"
        pathLength={100}
        className={`signature-path ${visible ? 'signature-underline-drawn' : ''}`}
      />
    </svg>
  );
};

const RevealSection: React.FC<{
  id?: string;
  className?: string;
  children: React.ReactNode;
}> = ({ id, className = '', children }) => {
  const { ref, visible } = useInViewOnce<HTMLElement>(0.06);

  return (
    <section
      ref={ref}
      id={id}
      className={`${className} transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0 ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3.5'
      }`}
    >
      {children}
    </section>
  );
};

const StaggerGrid: React.FC<{
  className?: string;
  staggerMs?: number;
  children: React.ReactNode;
}> = ({ className = '', staggerMs = 70, children }) => {
  const { ref, visible } = useInViewOnce<HTMLDivElement>(0.08);
  const items = React.Children.toArray(children);

  return (
    <div ref={ref} className={className}>
      {items.map((child, idx) => (
        <div
          key={idx}
          style={{ transitionDelay: visible ? `${idx * staggerMs}ms` : '0ms' }}
          className={`h-full transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0 ${
            visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          {child}
        </div>
      ))}
    </div>
  );
};

export const LandingPage: React.FC<LandingPageProps> = ({
  data,
  onNavigate,
  openNotifRequested = false,
  onNotifHandled,
}) => {
  const {
    settings,
    announcements,
    events = [],
    teachers,
    gallery,
    mading,
    financePublic,
    notificationsPublic,
    stats,
  } = data;

  const [teacherFilter, setTeacherFilter] = useState<'semua' | TeacherCategory>('semua');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [showAllTeachers, setShowAllTeachers] = useState(false);

  const [activeLightbox, setActiveLightbox] = useState<GalleryItem | null>(null);
  const [activeArticle, setActiveArticle] = useState<MadingArticle | null>(null);
  const [activeAnnouncement, setActiveAnnouncement] = useState<Announcement | null>(null);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [pushStatus, setPushStatus] = useState<'idle' | 'subscribed' | 'denied'>('idle');
  const [pushMessage, setPushMessage] = useState('');

  const principalNip = useMemo(
    () =>
      teachers.find(
        (t) =>
          Boolean(t.nip) &&
          (t.role.toLowerCase().includes('kepala sekolah') ||
            t.name.trim().toLowerCase() === settings.principalName.trim().toLowerCase())
      )?.nip || undefined,
    [teachers, settings.principalName]
  );

  const openOfficialLetter = (ann: Announcement) => {
    setShowNotifPanel(false);
    setActiveAnnouncement(ann);
  };

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showBackTop, setShowBackTop] = useState(false);

  useEffect(() => {
    if (openNotifRequested) {
      setShowNotifPanel(true);
      onNotifHandled?.();
    }
  }, [openNotifRequested, onNotifHandled]);

  useEffect(() => {
    const onScroll = () => setShowBackTop(window.scrollY > 520);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!activeLightbox && !activeArticle && !showNotifPanel && !showIOSGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveLightbox(null);
        setActiveArticle(null);
        setShowNotifPanel(false);
        setShowIOSGuide(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeLightbox, activeArticle, showNotifPanel, showIOSGuide]);

  const filteredTeachers = useMemo(() => {
    return teachers.filter((t) => {
      const catMatch = teacherFilter === 'semua' || t.category === teacherFilter;
      const q = teacherSearch.trim().toLowerCase();
      const searchMatch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.role.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [teachers, teacherFilter, teacherSearch]);

  const waliCount = useMemo(
    () => teachers.filter((t) => t.category === 'wali').length,
    [teachers]
  );

  const visibleTeachers = useMemo(() => {
    if (teacherFilter !== 'semua' || teacherSearch.trim() || showAllTeachers) {
      return filteredTeachers;
    }
    return filteredTeachers.slice(0, 6);
  }, [filteredTeachers, teacherFilter, teacherSearch, showAllTeachers]);

  const handleEnablePush = async () => {
    const perm = await requestBrowserNotificationPermission();
    try {
      await apiRequest('/api/public/push-subscribe', {
        method: 'POST',
        body: {
          deviceLabel: navigator.userAgent.includes('Mobile')
            ? 'Browser Seluler · Pengunjung'
            : 'Browser Desktop · Orang Tua/Siswa',
          segment: 'ORANG_TUA',
        },
      });
      if (perm === 'denied') {
        setPushStatus('denied');
        setPushMessage(
          'Izin notifikasi browser diblokir. Anda tetap dapat membaca pengumuman terbaru melalui panel lonceng.'
        );
      } else {
        setPushStatus('subscribed');
        setPushMessage('Notifikasi pengumuman resmi SMPN 8 Bantan berhasil diaktifkan.');
        showLocalBrowserNotification(
          'Notifikasi SMPN 8 Bantan Aktif',
          'Anda akan menerima pengumuman penting sekolah, jadwal PAS, dan info SPMB.'
        );
      }
    } catch {
      setPushMessage('Gagal menyimpan langganan notifikasi. Silakan coba lagi.');
    }
  };

  const waHref = `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(
    'Assalamu\'alaikum Admin SMPN 8 Bantan, saya ingin bertanya informasi sekolah.'
  )}`;

  const latestAnnouncement = announcements[0];
  const secondaryAnnouncements = announcements.slice(1, 3);
  const showAnnouncementBoard = settings.sections.showAnnouncementBar && Boolean(latestAnnouncement);
  const orderedSections = normalizeSectionOrder(settings.sectionOrder);

  return (
    <div className="bg-white text-slate-800">
      {/* =========================================================
          1. HERO SECTION FULL-BLEED + PAPAN PENGUMUMAN ABOVE-THE-FOLD
      ========================================================== */}
      <section id="beranda" className="relative pb-10">
        <div className="relative min-h-[76vh] lg:min-h-[78vh] flex items-center pt-20 sm:pt-28 pb-22 sm:pb-28 overflow-hidden bg-ocean">
          <img
            src={settings.heroImage}
            alt="Lingkungan Gedung SMPN 8 Bantan, Desa Muntai"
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
                    className="group inline-flex items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3.5 rounded-lg bg-gold hover:bg-yellow-400 text-ocean font-heading font-bold text-xs sm:text-base whitespace-nowrap transition-[background-color,transform,box-shadow] duration-150 shadow-lg shadow-ocean/30 active:scale-[0.98] cursor-pointer"
                  >
                    <span>Info SPMB {settings.spmbAcademicYear}</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('home', 'guru')}
                    className="inline-flex items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3.5 rounded-lg bg-white/12 hover:bg-white/22 backdrop-blur-sm text-white font-heading font-semibold text-xs sm:text-base border border-white/25 whitespace-nowrap transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] cursor-pointer"
                  >
                    <span>Profil & Direktori Guru</span>
                  </button>
                </div>
              </div>

              {/* Right Column (Above-the-Fold on Desktop & Mobile): Papan Pengumuman Resmi (Unified Frosted Glass) */}
              {showAnnouncementBoard && latestAnnouncement && (
                <aside
                  aria-label="Pengumuman Resmi Sekolah"
                  className="lg:col-span-5 w-full animate-card-pop"
                  style={{ animationDelay: '160ms' }}
                >
                  <div className="rounded-2xl bg-[#06183D]/78 backdrop-blur-xl text-white shadow-2xl shadow-black/25 border border-white/16 overflow-hidden">
                    {/* Unified Subtle Header Row */}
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
                      onClick={() => openOfficialLetter(latestAnnouncement)}
                      className="w-full text-left px-5 sm:px-6 py-4 sm:py-5 space-y-2 hover:bg-white/[0.06] transition-colors duration-150 group cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-blue-200/85">
                        <span className="font-semibold text-gold">
                          {latestAnnouncement.letterUrgency ||
                            (latestAnnouncement.isImportant ? 'Penting' : 'Info Sekolah')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{latestAnnouncement.dateLabel}</span>
                        {latestAnnouncement.letterNumber && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[11px] text-blue-200/80 tabular-nums">
                              No. {latestAnnouncement.letterNumber}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="font-heading font-bold text-base sm:text-lg text-white group-hover:text-gold transition-colors leading-snug">
                        {latestAnnouncement.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed line-clamp-2">
                        {latestAnnouncement.content}
                      </p>
                      <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                        <span className="inline-flex items-center gap-1.5 text-gold group-hover:translate-x-0.5 transition-transform duration-150">
                          <FileText className="w-3.5 h-3.5 shrink-0" />
                          <span>Baca Surat Resmi</span>
                          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                        </span>
                        {latestAnnouncement.attachment && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-200/90">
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
                            onClick={() => openOfficialLetter(item)}
                            className="w-full px-5 sm:px-6 py-3 text-left group flex items-center justify-between gap-3 hover:bg-white/[0.06] transition-colors duration-150 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] font-medium text-blue-200/75 flex items-center gap-1.5">
                                <span>{item.dateLabel}</span>
                                {item.attachment && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-0.5 text-gold/90">
                                      <Paperclip className="w-3 h-3" />
                                      <span>Lampiran</span>
                                    </span>
                                  </>
                                )}
                              </div>
                              <div className="text-xs sm:text-sm font-semibold text-white/95 group-hover:text-gold transition-colors line-clamp-1">
                                {item.title}
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-blue-200/70 group-hover:text-gold group-hover:translate-x-0.5 shrink-0 transition-[color,transform] duration-150" />
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Clean Minimal Footer Controls */}
                    <div className="px-5 sm:px-6 py-3.5 border-t border-white/12 flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={handleEnablePush}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98] cursor-pointer ${
                          pushStatus === 'subscribed'
                            ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
                            : 'bg-white/10 hover:bg-white/18 text-white border border-white/16'
                        }`}
                      >
                        <BellRing className="w-3.5 h-3.5 text-gold" />
                        <span>
                          {pushStatus === 'subscribed' ? 'Notifikasi Aktif' : 'Aktifkan Notifikasi'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowNotifPanel(true)}
                        className="group inline-flex items-center gap-1.5 text-xs font-semibold text-gold hover:text-yellow-300 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
                      >
                        <Bell className="w-3.5 h-3.5" />
                        <span>Lihat Semua ({announcements.length + notificationsPublic.length})</span>
                        <ChevronRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                      </button>
                    </div>

                    {pushMessage && (
                      <p
                        role="status"
                        className="px-5 sm:px-6 py-2.5 bg-emerald-500/15 border-t border-emerald-400/25 text-xs text-emerald-100 font-medium"
                      >
                        {pushMessage}
                      </p>
                    )}
                  </div>
                </aside>
              )}
            </div>
          </div>
        </div>

        {/* Floating Stats Bar — Architectural Hairline Dividers & Smooth Count-Up */}
        <div className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-14 sm:-mt-16">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-6 lg:gap-y-0 lg:divide-x lg:divide-slate-200/80 bg-white rounded-2xl p-6 sm:p-7 shadow-xl shadow-ocean/10 border border-slate-200/80">
            <div className="space-y-1 pr-4 lg:pr-6">
              <div className="font-heading text-3xl sm:text-4xl font-extrabold text-ocean tabular-nums">
                <AnimatedNumber value={stats.studentsCount} />
              </div>
              <div className="text-xs sm:text-sm font-semibold text-ocean">Siswa Aktif</div>
              <div className="text-[11px] text-slate-500">
                Sem. {settings.activeSemester || 'Ganjil'} · {settings.spmbAcademicYear}
              </div>
            </div>
            <div className="space-y-1 pl-4 lg:px-6 border-l border-slate-200/80 lg:border-l-0">
              <div className="font-heading text-3xl sm:text-4xl font-extrabold text-ocean tabular-nums">
                <AnimatedNumber value={stats.teachersCount} />
              </div>
              <div className="text-xs sm:text-sm font-semibold text-ocean">Guru & Staf</div>
              <div className="text-[11px] text-slate-500">Pendidik & Tenaga</div>
            </div>
            <div className="space-y-1 pr-4 lg:px-6 pt-4 lg:pt-0 border-t border-slate-200/80 lg:border-t-0">
              <div className="font-heading text-3xl sm:text-4xl font-extrabold text-ocean tabular-nums">
                <AnimatedNumber value={stats.rombelCount} />
              </div>
              <div className="text-xs sm:text-sm font-semibold text-ocean">Rombel Belajar</div>
              <div className="text-[11px] text-slate-500">Kelas VII – IX</div>
            </div>
            <div className="space-y-1 pl-4 lg:pl-6 pt-4 lg:pt-0 border-t border-l border-slate-200/80 lg:border-t-0 lg:border-l-0">
              <div className="font-heading text-3xl sm:text-4xl font-extrabold text-ocean tabular-nums">
                <AnimatedNumber
                  value={stats.establishedYear}
                  startFrom={Math.max(1980, stats.establishedYear - 20)}
                  durationMs={680}
                />
              </div>
              <div className="text-xs sm:text-sm font-semibold text-ocean">Berdiri Sejak</div>
              <div className="text-[11px] text-slate-500">Desa Muntai, Bantan</div>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic Ordered Body Sections (Controlled from CMS Tata Letak & Seksi) */}
      {orderedSections.map((sectionKey: LandingSectionKey) => {
        if (sectionKey === 'showPrincipal') {
          return (
            <React.Fragment key={sectionKey}>
      {settings.sections.showPrincipal && (
        <RevealSection id="sambutan" className="py-16 sm:py-22 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-stretch">
              <div className="lg:col-span-5">
                <div className="group relative rounded-2xl overflow-hidden border border-slate-200 aspect-[4/5] lg:h-full bg-slate-100">
                  <img
                    src={settings.principalPhoto}
                    alt={`Potret ${settings.principalName}, ${settings.principalTitle}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-[50%_22%] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ocean/95 via-ocean/55 to-transparent p-6 pt-16 text-white">
                    <div className="font-heading font-bold text-xl">{settings.principalName}</div>
                    <div className="text-xs sm:text-sm text-gold font-medium mt-0.5">
                      {settings.principalTitle}
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
                <p className="text-sm font-bold text-bantan">Sambutan Kepala Sekolah</p>
                <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-ocean leading-tight">
                  Menyiapkan Generasi Pesisir Bantan yang Tangguh & Berakhlak Mulia
                </h2>

                <blockquote className="font-editorial italic text-xl sm:text-2xl text-ocean leading-relaxed py-4 border-y border-slate-200">
                  “{settings.principalQuote}”
                </blockquote>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {settings.principalMessage}
                </p>

                <div className="pt-4 flex items-center gap-5 border-t border-slate-200">
                  <AnimatedSignature />
                  <div>
                    <div className="font-heading font-bold text-sm text-ocean">
                      {settings.principalName}
                    </div>
                    <div className="text-xs text-slate-500">Desa Muntai, Kecamatan Bantan</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </RevealSection>
      )}

            </React.Fragment>
          );
        }
        if (sectionKey === 'showVisionMission') {
          return (
            <React.Fragment key={sectionKey}>
      {settings.sections.showVisionMission && (
        <RevealSection id="visi-misi" className="py-16 sm:py-22 pattern-bantan border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              <div className="lg:col-span-5 space-y-5">
                <p className="text-sm font-bold text-bantan">Arah & Jati Diri Sekolah</p>
                <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-ocean leading-tight">
                  Visi & Nilai Inti {settings.schoolName}
                </h2>
                <div className="rounded-2xl bg-ocean text-white p-7 sm:p-8 shadow-lg shadow-ocean/10">
                  <div className="text-xs font-bold text-gold mb-3">Visi Sekolah</div>
                  <p className="font-editorial italic text-xl sm:text-2xl leading-relaxed text-white">
                    “{settings.vision}”
                  </p>
                </div>
              </div>

              <StaggerGrid className="lg:col-span-7 grid sm:grid-cols-2 gap-5" staggerMs={75}>
                {settings.missions.map((mission, idx) => (
                  <div
                    key={mission.title}
                    className="h-full rounded-2xl bg-white p-6 border border-slate-200 space-y-2.5 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-bantan/40 hover:shadow-md"
                  >
                    <div className="font-mono text-xs font-semibold text-bantan tabular-nums">
                      0{idx + 1}.
                    </div>
                    <h3 className="font-heading font-bold text-lg text-ocean">{mission.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{mission.description}</p>
                  </div>
                ))}
              </StaggerGrid>
            </div>
          </div>
        </RevealSection>
      )}

            </React.Fragment>
          );
        }
        if (sectionKey === 'showHighlights') {
          return (
            <React.Fragment key={sectionKey}>
      {settings.sections.showHighlights && (
        <RevealSection id="profil" className="py-16 sm:py-22 bg-white border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-10">
              <div className="max-w-2xl space-y-2">
                <p className="text-sm font-bold text-bantan">Profil & Keunggulan</p>
                <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-ocean leading-tight">
                  Ruang Tumbuh yang Nyaman, Asri & Melek Digital
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 max-w-sm">
                Kombinasi pendampingan kelas personal, perpustakaan digital Kubuku, dan pembinaan karakter pesisir Bantan.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Left Featured Campus Showcase Card */}
              <button
                type="button"
                onClick={() => gallery[0] && setActiveLightbox(gallery[0])}
                className="lg:col-span-6 group relative rounded-2xl overflow-hidden min-h-[320px] lg:min-h-[420px] text-left border border-slate-200 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer"
              >
                <img
                  src={gallery[0]?.photo || settings.heroImage}
                  alt="Gedung dan halaman asri SMPN 8 Bantan"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ocean/95 via-ocean/45 to-ocean/10" />
                <div className="relative z-10 h-full p-7 sm:p-8 flex flex-col justify-end text-white">
                  <span className="text-xs font-bold text-gold mb-2">
                    Lingkungan Sekolah · Desa Muntai
                  </span>
                  <h3 className="font-heading text-2xl sm:text-3xl font-extrabold leading-snug">
                    Gedung & Halaman Sekolah Asri
                  </h3>
                  <p className="text-sm text-slate-100 mt-2 max-w-lg leading-relaxed">
                    Lingkungan belajar yang tenang, bersih, dan tertata di Kecamatan Bantan mendukung fokus belajar serta kenyamanan siswa setiap pagi.
                  </p>
                </div>
              </button>

              {/* Right Structured Institutional Pillars (Eliminates Photo Repetition with Gallery) */}
              <StaggerGrid className="lg:col-span-6 grid grid-cols-1 gap-4" staggerMs={80}>
                <div className="h-full rounded-2xl bg-slate-50/80 border border-slate-200 p-6 flex flex-col justify-between gap-3 transition-[transform,border-color,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-white hover:border-bantan/40 hover:shadow-md">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="font-mono text-xs font-semibold text-bantan tabular-nums">
                      01 · {stats.rombelCount} Rombel Aktif
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                      ±{Math.max(15, Math.round(stats.studentsCount / Math.max(1, stats.rombelCount)))} Siswa / Kelas
                    </span>
                  </div>
                  <div>
                    <h3 className="font-heading text-lg sm:text-xl font-bold text-ocean">
                      Rasio Kelas Ideal & Pendampingan Personal
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      Jumlah siswa per rombel terjaga ideal sehingga wali kelas dan guru mata pelajaran dapat memantau perkembangan akademik serta karakter tiap anak secara dekat.
                    </p>
                  </div>
                </div>

                <div className="h-full rounded-2xl bg-slate-50/80 border border-slate-200 p-6 flex flex-col justify-between gap-3 transition-[transform,border-color,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-white hover:border-bantan/40 hover:shadow-md">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="font-mono text-xs font-semibold text-bantan">
                      02 · Literasi Digital
                    </span>
                    <span className="text-xs font-medium text-slate-500">E-Book Resmi</span>
                  </div>
                  <div>
                    <h3 className="font-heading text-lg sm:text-xl font-bold text-ocean">
                      Perpustakaan Digital Sekolah (Kubuku)
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      Akses ratusan buku pelajaran dan bacaan literasi secara gratis langsung dari perangkat siswa maupun orang tua melalui aplikasi resmi Kubuku.
                    </p>
                  </div>
                  <a
                    href={settings.kubukuUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1.5 text-xs font-bold text-bantan hover:text-ocean transition-colors w-fit"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Buka Aplikasi Kubuku</span>
                    <ExternalLink className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                </div>

                <div className="h-full rounded-2xl bg-slate-50/80 border border-slate-200 p-6 flex flex-col justify-between gap-3 transition-[transform,border-color,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-white hover:border-bantan/40 hover:shadow-md">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="font-mono text-xs font-semibold text-bantan">
                      03 · Pengembangan Diri
                    </span>
                    <span className="text-xs font-medium text-slate-500">Ekstrakurikuler Aktif</span>
                  </div>
                  <div>
                    <h3 className="font-heading text-lg sm:text-xl font-bold text-ocean">
                      OSIS, Pramuka & Seni Budaya Melayu
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      Wadah melatih kepemimpinan, kemandirian, jurnalisme mading siswa terkurasi guru, olahraga, serta pelestarian seni budaya Melayu Kabupaten Bengkalis.
                    </p>
                  </div>
                </div>
              </StaggerGrid>
            </div>
          </div>
        </RevealSection>
      )}

            </React.Fragment>
          );
        }
        if (sectionKey === 'showTeachers') {
          return (
            <React.Fragment key={sectionKey}>
      {settings.sections.showTeachers && (
        <RevealSection id="guru" className="py-16 sm:py-22 bg-slate-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Section Header */}
            <div className="max-w-2xl space-y-2 mb-8 sm:mb-10">
              <p className="text-sm font-bold text-bantan">Pendidik & Tenaga Kependidikan</p>
              <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-ocean leading-tight">
                Majelis Guru & Staf ({teachers.length} Orang)
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Tenaga pendidik berdedikasi yang mendampingi capaian akademik, pembinaan karakter, serta layanan pendidikan SMPN 8 Bantan.
              </p>
            </div>

            {/* Wide Editorial Panoramic Banner: Foto Bersama Majelis Guru */}
            {(() => {
              const groupPhoto =
                settings.teachersGroupPhoto ||
                '/src/assets/images/majelis_guru_bantan_1796806627143.jpg';
              const groupCaption =
                settings.teachersGroupCaption ||
                'Majelis Guru & Tenaga Kependidikan SMPN 8 Bantan';
              return (
                <button
                  type="button"
                  onClick={() =>
                    setActiveLightbox({
                      id: 'majelis-guru-banner',
                      title: groupCaption,
                      description: `${teachers.length} pendidik & staf profesional · ${waliCount} wali kelas aktif mendampingi siswa kelas VII, VIII, dan IX di SMPN 8 Bantan, Desa Muntai.`,
                      category: 'Majelis Guru',
                      photo: groupPhoto,
                      createdAt: '',
                    })
                  }
                  className="group relative block w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-ocean text-left shadow-sm mb-8 sm:mb-10 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-bantan"
                >
                  <div className="aspect-[4/3] sm:aspect-[21/9] lg:max-h-[430px] w-full overflow-hidden">
                    <img
                      src={groupPhoto}
                      alt={groupCaption}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-[center_22%] sm:object-[center_26%] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-ocean/95 via-ocean/35 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-3 text-white">
                    <div className="space-y-0.5 sm:space-y-1 max-w-2xl">
                      <p className="text-[11px] sm:text-xs font-bold text-gold">
                        Keluarga Besar Pendidik · Desa Muntai
                      </p>
                      <h3 className="font-heading text-base sm:text-2xl font-extrabold leading-snug">
                        {groupCaption}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-200 tabular-nums">
                        {teachers.length} Pendidik & Staf · {waliCount} Wali Kelas Aktif
                        <span className="hidden sm:inline"> · Pendampingan Akademik & Karakter</span>
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 group-hover:text-gold transition-colors shrink-0">
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Perbesar Foto</span>
                    </span>
                  </div>
                </button>
              );
            })()}

            {/* Search & Category Filter Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
              <p className="text-xs sm:text-sm text-slate-600 tabular-nums">
                Menampilkan{' '}
                <strong className="font-semibold text-ocean">{visibleTeachers.length}</strong> dari{' '}
                <strong className="font-semibold text-ocean">{filteredTeachers.length}</strong>{' '}
                pendidik & tenaga kependidikan
              </p>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    aria-label="Cari nama guru atau mata pelajaran"
                    value={teacherSearch}
                    onChange={(e) => setTeacherSearch(e.target.value)}
                    placeholder="Cari nama atau mapel..."
                    className="w-full sm:w-56 pl-10 pr-4 py-2 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:border-bantan transition-colors"
                  />
                </div>

                <div
                  role="tablist"
                  aria-label="Filter kategori guru"
                  className="grid grid-cols-4 sm:inline-flex items-center gap-1 p-1 bg-slate-200/80 rounded-lg"
                >
                  {(
                    [
                      ['semua', 'Semua'],
                      ['mapel', 'Guru Mapel'],
                      ['wali', 'Wali Kelas'],
                      ['staf', 'Staf'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      role="tab"
                      aria-selected={teacherFilter === val}
                      onClick={() => {
                        setTeacherFilter(val);
                        setShowAllTeachers(false);
                      }}
                      className={`px-2 sm:px-3 py-1.5 rounded-md text-[11px] sm:text-xs font-semibold whitespace-nowrap text-center transition-[background-color,color,box-shadow] duration-150 cursor-pointer ${
                        teacherFilter === val
                          ? 'bg-white text-ocean shadow-xs'
                          : 'text-slate-600 hover:text-ocean'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 2-Column Editorial Directory List */}
            {visibleTeachers.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-600">
                Tidak ada guru atau staf yang cocok dengan kata kunci "{teacherSearch}".
              </div>
            ) : (
              <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 [&>*:last-child]:border-b-0 md:[&>*:nth-last-child(2):nth-child(odd)]:border-b-0">
                  {visibleTeachers.map((teacher, idx) => {
                    const roleDuplicatesBadge =
                      teacher.role.trim().toLowerCase() === teacher.badge.trim().toLowerCase();
                    return (
                      <article
                        key={teacher.id}
                        style={{ animationDelay: `${Math.min(idx, 7) * 35}ms` }}
                        className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 md:odd:border-r md:odd:border-slate-200/80 flex items-start gap-4 hover:bg-slate-50/80 transition-colors duration-150 animate-fade-up"
                      >
                        {teacher.photo ? (
                          <img
                            src={teacher.photo}
                            alt={teacher.name}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-xl object-cover object-top border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-slate-100 text-ocean border border-slate-200/90 flex items-center justify-center font-heading font-bold text-sm tracking-tight shrink-0">
                            {getInitials(teacher.name)}
                          </div>
                        )}

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="font-heading font-bold text-[15px] sm:text-base text-ocean leading-snug">
                              {teacher.name}
                            </h3>
                            <span className="text-xs font-semibold text-bantan whitespace-nowrap shrink-0 pt-0.5">
                              {teacher.badge}
                            </span>
                          </div>
                          {!roleDuplicatesBadge && (
                            <p className="text-xs sm:text-sm text-slate-600 leading-snug">
                              {formatNoBreakClass(teacher.role)}
                            </p>
                          )}
                          <p className="text-xs text-slate-500 leading-snug">
                            {teacher.subject} · {teacher.education}
                          </p>
                          {teacher.showNipPublic && teacher.nip && (
                            <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                              NIP {teacher.nip}
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            {teacherFilter === 'semua' && !teacherSearch.trim() && filteredTeachers.length > 6 && (
              <div className="mt-7 text-center">
                <button
                  type="button"
                  onClick={() => setShowAllTeachers((prev) => !prev)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white border border-slate-300 hover:border-ocean text-ocean text-sm font-semibold transition-[border-color,background-color,transform] duration-150 active:scale-[0.98] cursor-pointer"
                >
                  <span>
                    {showAllTeachers
                      ? 'Tampilkan Lebih Ringkas'
                      : `Lihat Seluruh ${filteredTeachers.length} Profil Guru & Staf`}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${showAllTeachers ? 'rotate-180' : ''}`}
                  />
                </button>
              </div>
            )}
          </div>
        </RevealSection>
      )}

            </React.Fragment>
          );
        }
        if (sectionKey === 'showGallery') {
          return (
            <React.Fragment key={sectionKey}>
      {settings.sections.showGallery && (
        <RevealSection id="galeri" className="py-16 sm:py-22 bg-white border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="space-y-2">
                <p className="text-sm font-bold text-bantan">Dokumentasi Sekolah</p>
                <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-ocean">
                  Galeri Kegiatan & Fasilitas
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-500">
                Pilih foto untuk membuka tampilan layar penuh
              </p>
            </div>

            <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" staggerMs={70}>
              {gallery.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveLightbox(item)}
                  className="group relative w-full aspect-[4/3] rounded-xl overflow-hidden text-left border border-slate-200 bg-slate-100 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lg cursor-pointer"
                >
                  <img
                    src={item.photo}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ocean/92 via-ocean/30 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <div className="text-[11px] font-semibold text-gold">{item.category}</div>
                    <h3 className="font-heading font-bold text-sm leading-snug mt-0.5">
                      {item.title}
                    </h3>
                  </div>
                </button>
              ))}
            </StaggerGrid>
          </div>
        </RevealSection>
      )}

            </React.Fragment>
          );
        }
        if (sectionKey === 'showMading') {
          return (
            <React.Fragment key={sectionKey}>
      {settings.sections.showMading && (
        <RevealSection id="mading" className="py-16 sm:py-22 bg-slate-50 border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="space-y-2">
                <p className="text-sm font-bold text-bantan">Kabar Sekolah & Karya Siswa</p>
                <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-ocean">
                  Mading Digital OSIS & Berita Terbaru
                </h2>
              </div>
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-leaf">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Dikelola OSIS · Melalui Gate Kurasi Admin Guru</span>
              </div>
            </div>

            {/* Agenda & Event Sekolah Terdekat (Tersinkron Langsung dari CMS Update Rutin) */}
            {events.length > 0 && (
              <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs mb-10">
                <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Calendar className="w-4 h-4 text-bantan shrink-0" />
                    <h3 className="font-heading font-bold text-sm sm:text-base text-ocean">
                      Agenda & Event Sekolah · TA {settings.spmbAcademicYear}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNotifPanel(true)}
                    className="group inline-flex items-center gap-1 text-xs font-bold text-bantan hover:text-ocean whitespace-nowrap cursor-pointer"
                  >
                    <span>Lihat Semua Agenda ({events.length})</span>
                    <ChevronRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200/80">
                  {events.slice(0, 3).map((ev) => {
                    const parts = formatEventDateParts(ev.startDate, ev.endDate);
                    return (
                      <div
                        key={ev.id}
                        className="p-5 sm:p-6 flex items-start gap-4 hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="w-14 rounded-xl bg-slate-50 border border-slate-200 py-2 text-center shrink-0">
                          <div className="font-mono text-lg font-extrabold text-ocean leading-none tabular-nums">
                            {parts.day}
                          </div>
                          <div className="text-[11px] font-bold text-bantan mt-1">
                            {parts.month}
                          </div>
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="text-xs text-slate-500">
                            <span className="font-semibold text-bantan">{ev.category}</span>
                            {' · '}
                            <span className="tabular-nums">{parts.rangeLabel}</span>
                          </div>
                          <h4 className="font-heading font-bold text-sm sm:text-[15px] text-ocean leading-snug">
                            {ev.title}
                          </h4>
                          <p className="text-xs text-slate-500 line-clamp-1">{ev.location}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <StaggerGrid className="grid md:grid-cols-3 gap-6" staggerMs={85}>
              {mading.map((article) => (
                <article
                  key={article.id}
                  className="group h-full rounded-xl bg-white border border-slate-200 overflow-hidden flex flex-col hover:-translate-y-1 hover:border-bantan/50 hover:shadow-lg transition-[transform,border-color,box-shadow] duration-250"
                >
                  <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                    <img
                      src={article.photo}
                      alt={article.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="text-xs font-medium text-slate-500 mb-2">
                      <span className="font-semibold text-bantan">{article.category}</span>
                      {' · '}
                      <span>{article.authorStudentName}</span>
                      {' · '}
                      <span>
                        {new Date(article.approvedAt || article.createdAt).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <h3 className="font-heading font-bold text-lg text-ocean leading-snug group-hover:text-bantan transition-colors">
                      {article.title}
                    </h3>
                    <p className="text-sm text-slate-600 mt-2.5 line-clamp-3 flex-1">
                      {article.excerpt}
                    </p>
                    <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-xs text-leaf font-medium">
                        Terverifikasi {article.approvedByName || 'Admin Guru'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveArticle(article)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-bantan hover:text-ocean cursor-pointer"
                      >
                        <span>Baca Artikel</span>
                        <ChevronRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </StaggerGrid>
          </div>
        </RevealSection>
      )}

            </React.Fragment>
          );
        }
        if (sectionKey === 'showFinancePublic') {
          return (
            <React.Fragment key={sectionKey}>
      {settings.sections.showFinancePublic && (
        <RevealSection className="py-14 sm:py-18 bg-white border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="max-w-xl space-y-2.5">
                <p className="text-sm font-bold text-bantan">
                  Transparansi Anggaran {financePublic.fiscalYear}
                </p>
                <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-ocean">
                  Laporan Keuangan Sekolah Terbuka & Akuntabel
                </h2>
                <p className="text-sm sm:text-base text-slate-600">
                  Masyarakat dan komite sekolah dapat memantau realisasi Dana BOS dan kas sekolah per triwulan secara transparan.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 shrink-0">
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <div className="text-xs text-slate-500 font-medium">Total Pemasukan</div>
                  <div className="font-mono font-bold text-base sm:text-lg text-leaf mt-1 tabular-nums">
                    <AnimatedNumber
                      value={financePublic.totalIncome}
                      durationMs={850}
                      formatter={formatRupiah}
                    />
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                  <div className="text-xs text-slate-500 font-medium">Total Realisasi</div>
                  <div className="font-mono font-bold text-base sm:text-lg text-ocean mt-1 tabular-nums">
                    <AnimatedNumber
                      value={financePublic.totalExpense}
                      durationMs={850}
                      formatter={formatRupiah}
                    />
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-slate-500 font-medium">Saldo Berjalan</div>
                    <div className="font-mono font-bold text-base sm:text-lg text-bantan mt-1 tabular-nums">
                      <AnimatedNumber
                        value={financePublic.currentBalance}
                        durationMs={850}
                        formatter={formatRupiah}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('keuangan')}
                    className="group mt-2 inline-flex items-center gap-1 text-xs font-bold text-ocean hover:text-bantan cursor-pointer"
                  >
                    <span>Lihat Grafik Lengkap</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </RevealSection>
      )}

            </React.Fragment>
          );
        }
        if (sectionKey === 'showSpmbBanner') {
          return (
            <React.Fragment key={sectionKey}>
      {settings.sections.showSpmbBanner && (
        <RevealSection id="spmb-cta" className="pb-16 pt-2 sm:pb-20 sm:pt-4 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl bg-ocean p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8 text-white shadow-xl shadow-ocean/15">
              <div className="max-w-2xl space-y-3">
                <p className="text-xs sm:text-sm font-bold text-gold">
                  SPMB Tahun Ajaran {settings.spmbAcademicYear}
                </p>
                <h2 className="font-heading text-2xl sm:text-4xl font-extrabold leading-tight">
                  Mari Bergabung Bersama Keluarga Besar {settings.schoolName}
                </h2>
                <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
                  {settings.spmbScheduleText}. Daftar melalui formulir pra-pendaftaran mandiri sekolah atau tautan portal Disdik Kabupaten Bengkalis.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('spmb')}
                  className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-gold hover:bg-yellow-400 text-ocean font-heading font-bold text-sm whitespace-nowrap transition-[background-color,transform] duration-150 active:scale-[0.98] cursor-pointer"
                >
                  <span>Buka Portal SPMB</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" />
                </button>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-heading font-semibold text-sm border border-white/25 whitespace-nowrap transition-[background-color,transform] duration-150 active:scale-[0.98]"
                >
                  <MessageCircle className="w-4 h-4 text-gold" />
                  <span>Tanya via WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </RevealSection>
      )}

            </React.Fragment>
          );
        }
        return null;
      })}

      {/* =========================================================
          10. FOOTER DEEP OCEAN NAVY
      ========================================================== */}
      <footer className="bg-ocean text-white pt-16 pb-10 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-12 gap-10 pb-12 border-b border-white/15">
            <div className="md:col-span-5 space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-xl bg-white p-1 flex items-center justify-center shrink-0">
                  <img
                    src="/assets/aistudio/image_1eeadee5.png"
                    alt="Logo SMPN 8 Bantan"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </span>
                <div>
                  <div className="font-heading font-extrabold text-lg">{settings.schoolName}</div>
                  <div className="text-xs text-blue-200">
                    NPSN {settings.npsn} · {settings.accreditation}
                  </div>
                </div>
              </div>
              <p className="text-sm text-blue-100/85 leading-relaxed max-w-md">
                Sekolah Menengah Pertama Negeri di Desa Muntai, Kecamatan Bantan, Kabupaten Bengkalis, Provinsi Riau.
              </p>

              {/* In-App PWA Install Prompt */}
              {!isInstalled && (isInstallable || isIOS) && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => (isInstallable ? install() : setShowIOSGuide(true))}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold border border-white/20 cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-gold" />
                    <span>{isIOS ? 'Pasang Aplikasi di iPhone/iPad' : 'Pasang Aplikasi Sekolah (PWA)'}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="font-heading font-bold text-white text-sm">Layanan Sekolah</h3>
              <ul className="space-y-2.5 text-sm text-blue-100/85">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('spmb')}
                    className="hover:text-gold transition-colors cursor-pointer"
                  >
                    SPMB Online {settings.spmbAcademicYear}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('cek-siswa')}
                    className="hover:text-gold transition-colors cursor-pointer"
                  >
                    Portal Wali Murid (Cek Nilai Anak)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('pengaduan')}
                    className="hover:text-gold transition-colors cursor-pointer"
                  >
                    Pengaduan Wali & Siswa
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('keuangan')}
                    className="hover:text-gold transition-colors cursor-pointer"
                  >
                    Transparansi Keuangan BOS
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    className="hover:text-gold transition-colors cursor-pointer"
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
                      className="inline-flex items-center gap-1 text-xs font-semibold text-gold hover:underline"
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
                    className="hover:text-gold transition-colors tabular-nums"
                  >
                    {settings.whatsapp.replace(/^62/, '0')} (Telepon / WhatsApp)
                  </a>
                </li>
                <li className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-gold shrink-0" />
                  <a href={`mailto:${settings.email}`} className="hover:text-gold transition-colors">
                    {settings.email}
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-blue-100/80">
            <div>© 2026 {settings.schoolName}, Kabupaten Bengkalis. Seluruh hak cipta dilindungi.</div>
            <div>Portal Informasi Resmi Pendidikan · Desa Muntai, Riau</div>
          </div>
        </div>
      </footer>

      {/* Back-to-Top Button (Smooth opacity + translate transition stacked above WhatsApp) */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        title="Kembali ke atas"
        aria-label="Kembali ke atas"
        aria-hidden={!showBackTop}
        tabIndex={showBackTop ? 0 : -1}
        className={`fixed bottom-19 sm:bottom-20 right-4 sm:right-5 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-ocean/90 hover:bg-ocean text-white flex items-center justify-center shadow-lg border border-white/20 transition-[opacity,transform] duration-200 hover:scale-105 cursor-pointer no-print ${
          showBackTop ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-3 pointer-events-none'
        }`}
      >
        <ArrowUp className="w-4 h-4" />
      </button>

      {/* Floating WhatsApp Button (Compact circular action) */}
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        title="Hubungi SMPN 8 Bantan via WhatsApp"
        aria-label="Hubungi SMPN 8 Bantan via WhatsApp"
        className="fixed bottom-4 sm:bottom-5 right-4 sm:right-5 z-30 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-leaf hover:bg-emerald-800 text-white flex items-center justify-center shadow-lg transition-transform duration-150 hover:scale-105 active:scale-95 no-print"
      >
        <MessageCircle className="w-5 h-5" />
      </a>

      {/* =========================================================
          MODALS: LIGHTBOX, ARTICLE READER, NOTIF HISTORY, iOS PWA
      ========================================================== */}
      {activeLightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeLightbox.title}
          onClick={() => setActiveLightbox(null)}
          className="fixed inset-0 z-50 bg-ocean/90 backdrop-blur-sm flex items-center justify-center p-4 animate-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl animate-modal-in"
          >
            <button
              type="button"
              onClick={() => setActiveLightbox(null)}
              aria-label="Tutup pratinjau galeri"
              className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-ocean/85 hover:bg-ocean text-white flex items-center justify-center cursor-pointer transition-transform duration-150 hover:scale-105"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="bg-slate-900 max-h-[68vh] flex items-center justify-center overflow-hidden">
              <img
                src={activeLightbox.photo}
                alt={activeLightbox.title}
                referrerPolicy="no-referrer"
                className="w-full max-h-[68vh] object-cover"
              />
            </div>
            <div className="p-6 bg-white">
              <div className="text-xs font-semibold text-bantan">{activeLightbox.category}</div>
              <h3 className="font-heading font-bold text-lg text-ocean mt-0.5">
                {activeLightbox.title}
              </h3>
              <p className="text-sm text-slate-600 mt-1">{activeLightbox.description}</p>
            </div>
          </div>
        </div>
      )}

      {activeArticle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeArticle.title}
          onClick={() => setActiveArticle(null)}
          className="fixed inset-0 z-50 bg-ocean/85 backdrop-blur-sm flex items-center justify-center p-4 animate-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl animate-modal-in"
          >
            <button
              type="button"
              onClick={() => setActiveArticle(null)}
              aria-label="Tutup artikel mading"
              className="sticky top-4 float-right mr-4 z-10 w-10 h-10 rounded-full bg-ocean/85 hover:bg-ocean text-white flex items-center justify-center cursor-pointer transition-transform duration-150 hover:scale-105"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="aspect-[16/9] bg-slate-900 -mt-10">
              <img
                src={activeArticle.photo}
                alt={activeArticle.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-8 space-y-4">
              <div className="text-xs font-semibold text-slate-500">
                <span className="text-bantan">{activeArticle.category}</span>
                {' · '}
                <span>
                  Penulis: {activeArticle.authorStudentName} ({activeArticle.authorClass})
                </span>
              </div>
              <h3 className="font-heading text-2xl font-extrabold text-ocean leading-snug">
                {activeArticle.title}
              </h3>
              <div className="space-y-3 text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
                {activeArticle.body}
              </div>
              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-leaf">
                  <CheckCircle2 className="w-4 h-4" />
                  Terverifikasi Admin Guru ({activeArticle.approvedByName || 'Pembina OSIS'})
                </span>
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="px-5 py-2 rounded-lg bg-ocean text-white text-xs sm:text-sm font-semibold hover:bg-bantan transition-colors cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showNotifPanel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Riwayat Pengumuman Push Sekolah"
          onClick={() => setShowNotifPanel(false)}
          className="fixed inset-0 z-50 bg-ocean/80 backdrop-blur-sm flex items-center justify-center p-4 animate-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full max-h-[85vh] overflow-y-auto bg-white rounded-2xl shadow-2xl p-6 space-y-4 animate-modal-in"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-heading font-bold text-lg text-ocean">
                  Pusat Pengumuman, Agenda & Notifikasi
                </h3>
                <p className="text-xs text-slate-500">
                  Informasi resmi & jadwal kegiatan SMPN 8 Bantan ({settings.spmbAcademicYear})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNotifPanel(false)}
                aria-label="Tutup panel pengumuman"
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-5">
              {announcements.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-ocean">
                    Pengumuman Resmi Sekolah (Klik untuk buka surat resmi)
                  </div>
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                    {announcements.map((ann) => (
                      <button
                        key={ann.id}
                        type="button"
                        onClick={() => openOfficialLetter(ann)}
                        className="w-full text-left p-4 bg-white hover:bg-slate-50 transition-colors space-y-1.5 group cursor-pointer"
                      >
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                          <span className="font-semibold text-bantan">
                            {ann.letterUrgency || (ann.isImportant ? 'Penting' : 'Informasi')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{ann.dateLabel}</span>
                          {ann.letterNumber && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-[11px] tabular-nums">
                                {ann.letterNumber}
                              </span>
                            </>
                          )}
                        </div>
                        <h4 className="font-heading font-bold text-sm text-ocean group-hover:text-bantan transition-colors">
                          {ann.title}
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                          {ann.content}
                        </p>
                        <div className="pt-0.5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                          <span className="inline-flex items-center gap-1 text-bantan">
                            <FileText className="w-3.5 h-3.5" />
                            <span>Buka Surat Resmi</span>
                            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                          </span>
                          {ann.attachment && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-leaf">
                              <Paperclip className="w-3 h-3" />
                              <span>{ann.attachment.fileName}</span>
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {events.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-ocean">
                    Agenda & Kalender Event Sekolah ({events.length})
                  </div>
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                    {events.map((ev) => {
                      const parts = formatEventDateParts(ev.startDate, ev.endDate);
                      return (
                        <div key={ev.id} className="p-4 bg-white space-y-1">
                          <div className="text-xs text-slate-500 tabular-nums">
                            <span className="font-semibold text-bantan">{ev.category}</span>
                            {' · '}
                            <span>{parts.rangeLabel}</span>
                          </div>
                          <h4 className="font-heading font-bold text-sm text-ocean">{ev.title}</h4>
                          <p className="text-xs text-slate-500">{ev.location}</p>
                          {ev.description && (
                            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                              {ev.description}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {notificationsPublic.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-ocean">Riwayat Siaran Notifikasi Push</div>
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                    {notificationsPublic.map((notif) => (
                      <div key={notif.id} className="p-4 bg-slate-50/60 space-y-1">
                        <div className="text-xs text-slate-500">
                          <span className="font-semibold text-bantan">{notif.segment}</span>
                          {' · '}
                          <span>
                            {new Date(notif.sentAt).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                        <h4 className="font-heading font-bold text-sm text-ocean">{notif.title}</h4>
                        <p className="text-xs sm:text-sm text-slate-600">{notif.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Panduan Pasang Aplikasi di iOS"
          onClick={() => setShowIOSGuide(false)}
          className="fixed inset-0 z-50 bg-ocean/80 flex items-center justify-center p-4 animate-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-sm w-full bg-white rounded-2xl p-6 space-y-3 shadow-2xl animate-modal-in"
          >
            <h3 className="font-heading font-bold text-lg text-ocean">
              Pasang di iPhone / iPad
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              1. Ketuk tombol <strong>Bagikan (Share)</strong> pada bilah Safari.
              <br />
              2. Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 rounded-lg bg-ocean text-white text-sm font-semibold cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
      <OfficialAnnouncementModal
        announcement={activeAnnouncement}
        settings={settings}
        principalNip={principalNip}
        onClose={() => setActiveAnnouncement(null)}
      />
    </div>
  );
};
