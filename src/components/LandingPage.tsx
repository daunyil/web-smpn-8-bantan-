import React, { useEffect, useMemo, useState } from 'react';
import type { LandingSectionKey, PublicBootstrapPayload } from '../types/cms';
import type { Announcement, GalleryItem, MadingArticle } from '../types/public';
import { normalizeSectionOrder } from '../lib/cmsStudio';
import { apiRequest } from '../lib/api';
import { requestBrowserNotificationPermission, showLocalBrowserNotification } from '../hooks/usePWAInstall';
import type { AppView } from './SchoolNavbar';
import { OfficialAnnouncementModal } from './OfficialAnnouncementModal';
import { HeroSection } from './landing/HeroSection';
import { PrincipalSection } from './landing/PrincipalSection';
import { VisionMissionSection } from './landing/VisionMissionSection';
import { HighlightsSection } from './landing/HighlightsSection';
import { TeachersDirectorySection } from './landing/TeachersDirectorySection';
import { GallerySection } from './landing/GallerySection';
import { MadingShowcaseSection } from './landing/MadingShowcaseSection';
import { FinanceSummarySection } from './landing/FinanceSummarySection';
import { SpmbBannerSection } from './landing/SpmbBannerSection';
import { MelayuPantunCard } from './landing/MelayuPantunCard';
import { LandingFooter } from './landing/LandingFooter';
import {
  GalleryLightboxModal,
  IosInstallGuideModal,
  MadingReaderModal,
  NotificationsCenterModal,
} from './landing/LandingModals';

interface LandingPageProps {
  data: PublicBootstrapPayload;
  onNavigate: (view: AppView, hash?: string) => void;
  openNotifRequested?: boolean;
  onNotifHandled?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  data,
  onNavigate,
  openNotifRequested = false,
  onNotifHandled,
}) => {
  const { settings, announcements, events = [], teachers, gallery, mading, financePublic, notificationsPublic, stats } = data;
  const [activeLightbox, setActiveLightbox] = useState<GalleryItem | null>(null);
  const [activeArticle, setActiveArticle] = useState<MadingArticle | null>(null);
  const [activeAnnouncement, setActiveAnnouncement] = useState<Announcement | null>(null);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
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

  useEffect(() => {
    if (!openNotifRequested) return;
    setShowNotifPanel(true);
    onNotifHandled?.();
  }, [openNotifRequested, onNotifHandled]);

  useEffect(() => {
    if (!activeLightbox && !activeArticle && !showNotifPanel && !showIOSGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setActiveLightbox(null);
      setActiveArticle(null);
      setShowNotifPanel(false);
      setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeLightbox, activeArticle, showNotifPanel, showIOSGuide]);

  const handleEnablePush = async () => {
    const perm = await requestBrowserNotificationPermission();
    try {
      await apiRequest('/api/public/push-subscribe', {
        method: 'POST',
        body: {
          deviceLabel: navigator.userAgent.includes('Mobile') ? 'Browser Seluler · Pengunjung' : 'Browser Desktop · Orang Tua/Siswa',
          segment: 'ORANG_TUA',
        },
      });
      if (perm === 'denied') {
        setPushStatus('denied');
        setPushMessage('Izin notifikasi browser diblokir. Anda tetap dapat membaca pengumuman terbaru melalui panel lonceng.');
      } else {
        setPushStatus('subscribed');
        setPushMessage('Notifikasi pengumuman resmi SMPN 8 Bantan berhasil diaktifkan.');
        showLocalBrowserNotification('Notifikasi SMPN 8 Bantan Aktif', 'Anda akan menerima pengumuman penting sekolah, jadwal PAS, dan info SPMB.');
      }
    } catch {
      setPushMessage('Gagal menyimpan langganan notifikasi. Silakan coba lagi.');
    }
  };

  const waHref = `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent("Assalamu'alaikum Admin SMPN 8 Bantan, saya ingin bertanya informasi sekolah.")}`;
  const orderedSections = normalizeSectionOrder(settings.sectionOrder);

  const visibleOrderedSections = orderedSections.filter((key) => settings.sections[key]);

  const buildSectionNode = (key: LandingSectionKey, surfaceTone: 'alt' | 'base'): React.ReactNode => {
    switch (key) {
      case 'showPrincipal':
        return <PrincipalSection settings={settings} surfaceTone={surfaceTone} />;
      case 'showVisionMission':
        return <VisionMissionSection settings={settings} surfaceTone={surfaceTone} />;
      case 'showHighlights':
        return (
          <HighlightsSection
            settings={settings}
            gallery={gallery}
            stats={stats}
            onOpenLightbox={setActiveLightbox}
            surfaceTone={surfaceTone}
          />
        );
      case 'showTeachers':
        return (
          <TeachersDirectorySection
            settings={settings}
            teachers={teachers}
            onOpenLightbox={setActiveLightbox}
            surfaceTone={surfaceTone}
          />
        );
      case 'showGallery':
        return (
          <GallerySection
            gallery={gallery}
            onOpenLightbox={setActiveLightbox}
            surfaceTone={surfaceTone}
          />
        );
      case 'showMading':
        return (
          <MadingShowcaseSection
            settings={settings}
            events={events}
            mading={mading}
            onOpenNotifPanel={() => setShowNotifPanel(true)}
            onOpenArticle={setActiveArticle}
            surfaceTone={surfaceTone}
          />
        );
      case 'showFinancePublic':
        return (
          <FinanceSummarySection
            financePublic={financePublic}
            onNavigate={onNavigate}
            surfaceTone={surfaceTone}
          />
        );
      case 'showSpmbBanner':
        return (
          <SpmbBannerSection
            settings={settings}
            waHref={waHref}
            onNavigate={onNavigate}
            surfaceTone={surfaceTone}
          />
        );
    }
  };

  return (
    <div className="bg-[#F3F6FA] text-slate-800">
      <HeroSection
        settings={settings}
        announcements={announcements}
        notificationsCount={notificationsPublic.length}
        stats={stats}
        onNavigate={onNavigate}
        onOpenLetter={openOfficialLetter}
        onOpenNotifPanel={() => setShowNotifPanel(true)}
      />

      {visibleOrderedSections.map((key, idx) => (
        <React.Fragment key={key}>
          {buildSectionNode(key, idx % 2 === 0 ? 'alt' : 'base')}
        </React.Fragment>
      ))}

      {settings.showPantunCorner !== false && (
        <MelayuPantunCard featuredPantun={settings.featuredPantun} />
      )}

      <LandingFooter settings={settings} waHref={waHref} onNavigate={onNavigate} onShowIOSGuide={() => setShowIOSGuide(true)} />

      <GalleryLightboxModal item={activeLightbox} onClose={() => setActiveLightbox(null)} />
      <MadingReaderModal article={activeArticle} onClose={() => setActiveArticle(null)} />
      <NotificationsCenterModal
        open={showNotifPanel}
        settings={settings}
        announcements={announcements}
        events={events}
        notificationsPublic={notificationsPublic}
        pushStatus={pushStatus}
        pushMessage={pushMessage}
        onEnablePush={handleEnablePush}
        onOpenLetter={openOfficialLetter}
        onClose={() => setShowNotifPanel(false)}
      />
      <IosInstallGuideModal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} />
      <OfficialAnnouncementModal
        announcement={activeAnnouncement}
        settings={settings}
        principalNip={principalNip}
        onClose={() => setActiveAnnouncement(null)}
      />
    </div>
  );
};
