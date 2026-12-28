import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Eye,
  History,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  Megaphone,
  RotateCcw,
  Save,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  Announcement,
  Classroom,
  CmsRevision,
  CmsSubTab,
  GalleryItem,
  MadingArticle,
  PublicBootstrapPayload,
  PublicFinanceSummary,
  PushNotificationRecord,
  SchoolEvent,
  SiteSettings,
  Teacher,
} from '../../../types';
import { apiRequest, ApiError } from '../../../lib/api';
import {
  buildMediaLibraryAssets,
  computePortalHealthChecks,
  diffSiteSettings,
} from '../../../lib/cmsStudio';
import { AdminQuickUpdatePanel } from '../AdminQuickUpdatePanel';
import { CmsHeroAndIdentityTab } from './CmsHeroAndIdentityTab';
import { CmsPrincipalAndVisionTab } from './CmsPrincipalAndVisionTab';
import { CmsAnnouncementsTab } from './CmsAnnouncementsTab';
import { CmsGalleryAndMediaTab } from './CmsGalleryAndMediaTab';
import { CmsSectionLayoutTab } from './CmsSectionLayoutTab';
import { CmsSpmbContactTab } from './CmsSpmbContactTab';
import { CmsRevisionsTab } from './CmsRevisionsTab';
import { CmsLivePreviewModal } from './CmsLivePreviewModal';

const DRAFT_STORAGE_PREFIX = 'smpn8_cms_draft_v1_';

interface StoredCmsDraft {
  savedAt: string;
  settings: SiteSettings;
}

interface CmsWorkspaceProps {
  token: string;
  userId: string;
  settings: SiteSettings;
  announcements: Announcement[];
  events: SchoolEvent[];
  gallery: GalleryItem[];
  teachers: Teacher[];
  mading?: MadingArticle[];
  classrooms?: Classroom[];
  financeSummary: PublicFinanceSummary;
  pushNotifications?: PushNotificationRecord[];
  studentsCount: number;
  cmsRevisions: CmsRevision[];
  requestedSubTab?: { tab: CmsSubTab; seq: number } | null;
  previewSignal?: number;
  openTemplateSignal?: number;
  onDirtyChange?: (dirty: boolean) => void;
  onRefresh: () => Promise<void>;
}

export const CmsWorkspace: React.FC<CmsWorkspaceProps> = ({
  token,
  userId,
  settings,
  announcements,
  events,
  gallery,
  teachers,
  mading = [],
  classrooms = [],
  financeSummary,
  pushNotifications = [],
  studentsCount,
  cmsRevisions,
  requestedSubTab,
  previewSignal,
  openTemplateSignal,
  onDirtyChange,
  onRefresh,
}) => {
  const draftStorageKey = `${DRAFT_STORAGE_PREFIX}${userId || 'staff'}`;
  const [cmsTab, setCmsTab] = useState<CmsSubTab>('rutin');
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [recoverableDraft, setRecoverableDraft] = useState<StoredCmsDraft | null>(null);
  const [autosaveTimeLabel, setAutosaveTimeLabel] = useState('');

  // Respond to navigation commands from Ctrl+K Command Palette
  useEffect(() => {
    if (requestedSubTab) {
      setCmsTab(requestedSubTab.tab);
    }
  }, [requestedSubTab]);

  useEffect(() => {
    if (previewSignal && previewSignal > 0) {
      setShowLivePreview(true);
    }
  }, [previewSignal]);

  // Sync draft when server settings refresh (only when not editing or after save)
  const isDirty = useMemo(
    () => diffSiteSettings(settings, draft).changedFields.length > 0,
    [settings, draft]
  );

  const settingsDiff = useMemo(
    () => diffSiteSettings(settings, draft),
    [settings, draft]
  );

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  // Detect local autosaved draft on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(draftStorageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as StoredCmsDraft;
      if (parsed?.settings && diffSiteSettings(settings, parsed.settings).changedFields.length > 0) {
        setRecoverableDraft(parsed);
      } else {
        window.localStorage.removeItem(draftStorageKey);
      }
    } catch {
      // Ignore malformed localStorage entries
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftStorageKey]);

  // Debounced localStorage autosave while dirty
  useEffect(() => {
    if (!isDirty) return;
    const timer = window.setTimeout(() => {
      try {
        const now = new Date();
        const payload: StoredCmsDraft = {
          savedAt: now.toISOString(),
          settings: draft,
        };
        window.localStorage.setItem(draftStorageKey, JSON.stringify(payload));
        setAutosaveTimeLabel(
          now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
        );
      } catch {
        // Ignore quota errors (e.g., very large base64 images)
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [draft, isDirty, draftStorageKey]);

  const notify = useCallback((msg: string, isErr = false) => {
    if (isErr) {
      setErrorMsg(msg);
      setStatusMsg('');
    } else {
      setStatusMsg(msg);
      setErrorMsg('');
    }
  }, []);

  const clearLocalDraft = useCallback(() => {
    try {
      window.localStorage.removeItem(draftStorageKey);
    } catch {
      // ignore
    }
    setAutosaveTimeLabel('');
    setRecoverableDraft(null);
  }, [draftStorageKey]);

  const handleSaveSettings = useCallback(
    async (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (saving) return;
      setSaving(true);
      try {
        await apiRequest('/api/admin/settings', { method: 'PUT', token, body: draft });
        clearLocalDraft();
        await onRefresh();
        notify('Perubahan CMS disimpan, dicadangkan ke Riwayat Versi, dan langsung tayang.');
      } catch (err) {
        notify(err instanceof ApiError ? err.message : 'Gagal menyimpan pengaturan CMS.', true);
      } finally {
        setSaving(false);
      }
    },
    [saving, token, draft, clearLocalDraft, onRefresh, notify]
  );

  // Ctrl+S / Cmd+S keyboard shortcut to save dirty CMS changes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (isDirty && !saving) {
          void handleSaveSettings();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDirty, saving, handleSaveSettings]);

  const handleDiscardChanges = () => {
    setDraft(settings);
    clearLocalDraft();
    notify('Perubahan draf dibatalkan. Formulir dikembalikan ke versi yang sedang tayang.');
  };

  const handleRestoreRevision = async (revision: CmsRevision) => {
    setRestoringId(revision.id);
    try {
      await apiRequest(`/api/admin/cms/revisions/${revision.id}/restore`, {
        method: 'POST',
        token,
      });
      clearLocalDraft();
      await onRefresh();
      notify(`Versi "${revision.summary}" berhasil dipulihkan. Kondisi sebelumnya telah dicadangkan otomatis.`);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal memulihkan versi CMS.', true);
    } finally {
      setRestoringId(null);
    }
  };

  const mediaLibrary = useMemo(
    () => buildMediaLibraryAssets({ settings: draft, gallery, teachers, mading }),
    [draft, gallery, teachers, mading]
  );

  const healthChecks = useMemo(
    () => computePortalHealthChecks({ settings: draft, announcements, events, gallery }),
    [draft, announcements, events, gallery]
  );

  const principalPublicNip = useMemo(
    () =>
      teachers.find(
        (t) =>
          t.showNipPublic &&
          Boolean(t.nip) &&
          (t.role.toLowerCase().includes('kepala sekolah') ||
            t.name.trim().toLowerCase() === draft.principalName.trim().toLowerCase())
      )?.nip || undefined,
    [teachers, draft.principalName]
  );

  const previewPayload: PublicBootstrapPayload = useMemo(
    () => ({
      settings: draft,
      announcements,
      events,
      teachers: teachers.map((t) => ({ ...t, nip: t.showNipPublic ? t.nip : '' })),
      gallery,
      mading: mading.filter((m) => m.status === 'PUBLISHED'),
      classrooms,
      financePublic: financeSummary,
      notificationsPublic: pushNotifications.slice(0, 6),
      stats: {
        studentsCount: Math.max(studentsCount, draft.dapodikStudentTotal || 0),
        teachersCount: teachers.length,
        rombelCount: classrooms.length || 6,
        establishedYear: draft.establishedYear,
      },
    }),
    [draft, announcements, events, teachers, gallery, mading, classrooms, financeSummary, pushNotifications, studentsCount]
  );

  const navItems: {
    id: CmsSubTab;
    label: string;
    shortDesc: string;
    icon: React.ReactNode;
    meta?: string;
  }[] = [
    {
      id: 'rutin',
      label: 'Update Rutin',
      shortDesc: 'TA, semester & agenda',
      icon: <CalendarClock className="w-4 h-4" />,
      meta: `${events.length}`,
    },
    {
      id: 'hero',
      label: 'Hero & Identitas',
      shortDesc: 'Judul, banner, NPSN',
      icon: <Sparkles className="w-4 h-4" />,
    },
    {
      id: 'sambutan',
      label: 'Sambutan & Visi',
      shortDesc: 'Kepsek, visi & misi',
      icon: <UserCheck className="w-4 h-4" />,
    },
    {
      id: 'pengumuman',
      label: 'Pengumuman',
      shortDesc: 'Surat resmi & PDF',
      icon: <Megaphone className="w-4 h-4" />,
      meta: `${announcements.length}`,
    },
    {
      id: 'galeri',
      label: 'Galeri & Media',
      shortDesc: 'Foto & pustaka aset',
      icon: <ImageIcon className="w-4 h-4" />,
      meta: `${gallery.length}`,
    },
    {
      id: 'seksi',
      label: 'Urutan Seksi',
      shortDesc: 'Tampil & tata letak',
      icon: <Layers className="w-4 h-4" />,
    },
    {
      id: 'spmb',
      label: 'SPMB & Kontak',
      shortDesc: 'Disdik, SIBI, WA',
      icon: <Link2 className="w-4 h-4" />,
    },
    {
      id: 'riwayat',
      label: 'Riwayat Versi',
      shortDesc: 'Undo & pulihkan',
      icon: <History className="w-4 h-4" />,
      meta: cmsRevisions.length > 0 ? `${cmsRevisions.length}` : undefined,
    },
  ];

  return (
    <div className={`space-y-5 ${isDirty ? 'pb-24' : 'pb-6'}`}>
      {/* Header Studio CMS */}
      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-base sm:text-lg text-ocean">
              Studio CMS &amp; Tata Kelola Portal
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Kelola konten beranda, urutan seksi, surat resmi, dan riwayat versi dari satu ruang kerja terstruktur.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowLivePreview(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-bantan text-bantan hover:bg-blue-50 text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Pratinjau Portal</span>
            </button>
            <button
              type="button"
              disabled={!isDirty || saving}
              onClick={() => void handleSaveSettings()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-bantan hover:bg-ocean disabled:opacity-45 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{saving ? 'Menyimpan...' : 'Simpan (Ctrl+S)'}</span>
            </button>
          </div>
        </div>

        {/* Portal Health Strip (single clean hairline row) */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-3 border-t border-slate-100 text-xs">
          {healthChecks.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCmsTab(item.targetTab)}
              title={item.detail}
              className="inline-flex items-center gap-1.5 text-slate-700 hover:text-bantan cursor-pointer transition-colors"
            >
              {item.status === 'ok' ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-leaf shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              )}
              <span className="font-semibold">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Feedback Banner */}
      {(statusMsg || errorMsg) && (
        <div
          role={errorMsg ? 'alert' : 'status'}
          className={`rounded-xl px-4 py-3 text-xs sm:text-sm flex items-start justify-between gap-3 border ${
            errorMsg
              ? 'bg-red-50 border-red-200 text-crimson'
              : 'bg-emerald-50 border-emerald-200 text-leaf'
          }`}
        >
          <span>{errorMsg || statusMsg}</span>
          <button
            type="button"
            onClick={() => {
              setErrorMsg('');
              setStatusMsg('');
            }}
            aria-label="Tutup pemberitahuan"
            className="text-current opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Recoverable Local Draft Banner */}
      {recoverableDraft && !isDirty && (
        <div className="rounded-xl bg-amber-500/[0.10] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-amber-900">
            <span className="font-bold">Draf Lokal Terdeteksi:</span> Ada perubahan yang belum sempat disimpan ke server pada{' '}
            <span className="font-mono">
              {new Date(recoverableDraft.savedAt).toLocaleString('id-ID', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
            .
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setDraft(recoverableDraft.settings);
                setRecoverableDraft(null);
                notify('Draf lokal berhasil dipulihkan ke formulir. Tinjau lalu klik Simpan Perubahan.');
              }}
              className="px-3 py-1.5 rounded-lg bg-ocean text-white text-xs font-bold cursor-pointer"
            >
              Pulihkan Draf
            </button>
            <button
              type="button"
              onClick={clearLocalDraft}
              className="px-3 py-1.5 rounded-lg border border-amber-300 text-amber-900 text-xs font-semibold cursor-pointer"
            >
              Abaikan
            </button>
          </div>
        </div>
      )}

      {/* Compact Two-Pane CMS Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[228px_minmax(0,1fr)] gap-5 items-start">
        {/* Compact Left Sub-Nav (Desktop) / Horizontal Scroll Strip (Mobile) */}
        <aside
          aria-label="Menu Studio CMS"
          className="min-w-0 w-full rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-2 lg:sticky lg:top-22"
        >
          <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible max-w-full">
            {navItems.map((item) => {
              const active = cmsTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCmsTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-left transition-colors shrink-0 lg:w-full cursor-pointer ${
                    active
                      ? 'bg-ocean text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-ocean'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className={active ? 'text-blue-200' : 'text-slate-400'}>
                      {item.icon}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-bold whitespace-nowrap">
                        {item.label}
                      </span>
                      <span
                        className={`hidden lg:block text-[11px] truncate ${
                          active ? 'text-blue-200' : 'text-slate-500'
                        }`}
                      >
                        {item.shortDesc}
                      </span>
                    </span>
                  </span>
                  {item.meta && (
                    <span
                      className={`font-mono text-[11px] tabular-nums shrink-0 ${
                        active ? 'text-blue-200' : 'text-slate-400'
                      }`}
                    >
                      {item.meta}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Editor Pane */}
        <div className="min-w-0">
          {cmsTab === 'rutin' && (
            <AdminQuickUpdatePanel
              token={token}
              draft={draft}
              setDraft={setDraft}
              settings={settings}
              isDirty={isDirty}
              saving={saving}
              onSaveSettings={handleSaveSettings}
              announcements={announcements}
              events={events}
              onRefresh={onRefresh}
              onNotify={notify}
              onJumpToAnnouncements={() => setCmsTab('pengumuman')}
            />
          )}

          {cmsTab === 'hero' && (
            <CmsHeroAndIdentityTab
              draft={draft}
              setDraft={setDraft}
              mediaLibrary={mediaLibrary}
              onSaveSettings={handleSaveSettings}
              onError={(msg) => msg && notify(msg, true)}
              onOpenFullPreview={() => setShowLivePreview(true)}
            />
          )}

          {cmsTab === 'sambutan' && (
            <CmsPrincipalAndVisionTab
              draft={draft}
              setDraft={setDraft}
              mediaLibrary={mediaLibrary}
              onError={(msg) => msg && notify(msg, true)}
            />
          )}

          {cmsTab === 'pengumuman' && (
            <CmsAnnouncementsTab
              token={token}
              draft={draft}
              announcements={announcements}
              principalPublicNip={principalPublicNip}
              openTemplateSignal={openTemplateSignal}
              onRefresh={onRefresh}
              onNotify={notify}
            />
          )}

          {cmsTab === 'galeri' && (
            <CmsGalleryAndMediaTab
              token={token}
              gallery={gallery}
              mediaLibrary={mediaLibrary}
              onRefresh={onRefresh}
              onNotify={notify}
            />
          )}

          {cmsTab === 'seksi' && (
            <CmsSectionLayoutTab
              draft={draft}
              setDraft={setDraft}
              onOpenFullPreview={() => setShowLivePreview(true)}
            />
          )}

          {cmsTab === 'spmb' && (
            <CmsSpmbContactTab
              draft={draft}
              setDraft={setDraft}
              onSaveSettings={handleSaveSettings}
            />
          )}

          {cmsTab === 'riwayat' && (
            <CmsRevisionsTab
              revisions={cmsRevisions}
              currentSettings={settings}
              restoringId={restoringId}
              onRestore={handleRestoreRevision}
            />
          )}
        </div>
      </div>

      {/* Sticky Bottom Save Bar (appears whenever unsaved CMS edits exist) */}
      {isDirty && (
        <div
          role="region"
          aria-label="Bilah Simpan Perubahan CMS"
          className="fixed bottom-4 inset-x-4 lg:left-[272px] lg:right-6 z-40 rounded-2xl bg-ocean text-white border border-white/15 shadow-2xl px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <div className="text-xs font-heading font-bold truncate">
              Ada Perubahan Belum Disimpan ({settingsDiff.changedFields.length} bagian)
            </div>
            <div className="text-[11px] text-blue-200 truncate">
              {settingsDiff.changedFields.join(' · ')}
              {autosaveTimeLabel ? ` · Draf lokal tersimpan ${autosaveTimeLabel}` : ''}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDiscardChanges}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Batalkan</span>
            </button>
            <button
              type="button"
              onClick={() => setShowLivePreview(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Pratinjau</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSaveSettings()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-bantan hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan (Ctrl+S)'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Full Live Preview Modal (Desktop / Mobile 390px) */}
      <CmsLivePreviewModal
        open={showLivePreview}
        payload={previewPayload}
        isDirty={isDirty}
        onClose={() => setShowLivePreview(false)}
      />
    </div>
  );
};
