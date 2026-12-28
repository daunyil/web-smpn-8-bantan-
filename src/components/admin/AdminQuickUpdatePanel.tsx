import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Calendar,
  CalendarPlus,
  CopyPlus,
  Edit3,
  Megaphone,
  MoreHorizontal,
  Pin,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AcademicSemester,
  Announcement,
  SchoolEvent,
  SchoolEventCategory,
  SiteSettings,
  SpmbMode,
} from '../../types';
import { apiRequest, ApiError } from '../../lib/api';
import {
  advanceAcademicYear,
  formatEventDateParts,
  shiftIsoDateByYears,
  shiftScheduleYears,
} from '../../lib/schoolLogic';

interface AdminQuickUpdatePanelProps {
  token: string;
  draft: SiteSettings;
  setDraft: React.Dispatch<React.SetStateAction<SiteSettings>>;
  settings: SiteSettings;
  isDirty: boolean;
  saving: boolean;
  onSaveSettings: (e?: React.FormEvent) => Promise<void>;
  announcements: Announcement[];
  events: SchoolEvent[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isErr?: boolean) => void;
  onJumpToAnnouncements: () => void;
}

const EVENT_CATEGORIES: SchoolEventCategory[] = [
  'Akademik',
  'SPMB',
  'Kesiswaan',
  'Hari Besar',
  'Rapat',
];

interface EventTemplateSpec {
  label: string;
  category: SchoolEventCategory;
  isAnnual: boolean;
  isPinned: boolean;
  build: (academicYear: string, semester: AcademicSemester) => {
    title: string;
    location: string;
    description: string;
  };
}

const QUICK_EVENT_TEMPLATES: EventTemplateSpec[] = [
  {
    label: 'Ujian PAS / Sumatif',
    category: 'Akademik',
    isAnnual: true,
    isPinned: true,
    build: (ay, sem) => ({
      title: `Penilaian Akhir Semester (PAS) ${sem} ${ay}`,
      location: 'Ruang Kelas VII – IX SMPN 8 Bantan',
      description: `Pelaksanaan ujian sumatif akhir semester ${sem.toLowerCase()} seluruh mata pelajaran. Siswa hadir pukul 07:15 WIB membawa kartu ujian.`,
    }),
  },
  {
    label: 'Pembagian Rapor',
    category: 'Akademik',
    isAnnual: true,
    isPinned: true,
    build: (ay, sem) => ({
      title: `Pembagian Rapor Semester ${sem} ${ay}`,
      location: 'Ruang Kelas Masing-Masing (Wali Kelas)',
      description:
        'Pengambilan rapor hasil belajar oleh orang tua/wali murid sekaligus konsultasi perkembangan siswa bersama wali kelas.',
    }),
  },
  {
    label: 'Pembukaan SPMB',
    category: 'SPMB',
    isAnnual: true,
    isPinned: true,
    build: (ay) => ({
      title: `Pra-Pendaftaran SPMB Tahun Ajaran ${ay}`,
      location: 'Portal SPMB Online & Sekretariat SMPN 8 Bantan',
      description:
        'Penerimaan peserta didik baru lulusan SD/MI di Desa Muntai dan Kecamatan Bantan. Siapkan KK, Akta Kelahiran, dan SKL/Rapor.',
    }),
  },
  {
    label: 'MPLS Siswa Baru',
    category: 'Kesiswaan',
    isAnnual: true,
    isPinned: false,
    build: (ay) => ({
      title: `Masa Pengenalan Lingkungan Sekolah (MPLS) ${ay}`,
      location: 'Halaman & Aula SMPN 8 Bantan',
      description:
        'Pengenalan lingkungan sekolah, tata tertib, Perpustakaan Digital (SIBI), dan ekstrakurikuler untuk siswa baru kelas VII.',
    }),
  },
  {
    label: 'Rapat Wali Murid',
    category: 'Rapat',
    isAnnual: false,
    isPinned: true,
    build: (ay, sem) => ({
      title: `Rapat Komite & Sosialisasi Program Semester ${sem} ${ay}`,
      location: 'Aula SMPN 8 Bantan, Desa Muntai',
      description:
        'Pertemuan koordinasi Kepala Sekolah, wali kelas, dan orang tua murid terkait agenda akademik dan transparansi program sekolah.',
    }),
  },
  {
    label: 'Hari Besar / Lomba',
    category: 'Hari Besar',
    isAnnual: true,
    isPinned: false,
    build: () => ({
      title: 'Peringatan Hari Besar Nasional & Pentas Budaya Melayu',
      location: 'Lapangan Utama SMPN 8 Bantan',
      description:
        'Upacara bersama dilanjutkan kegiatan lomba antarkelas dan penampilan seni budaya Melayu pesisir oleh OSIS.',
    }),
  },
];

export const AdminQuickUpdatePanel: React.FC<AdminQuickUpdatePanelProps> = ({
  token,
  draft,
  setDraft,
  settings,
  isDirty,
  saving,
  onSaveSettings,
  announcements,
  events,
  onRefresh,
  onNotify,
  onJumpToAnnouncements,
}) => {
  const [catFilter, setCatFilter] = useState<'ALL' | SchoolEventCategory>('ALL');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [confirmRollover, setConfirmRollover] = useState(false);
  const [rolloverBusy, setRolloverBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingEvent, setEditingEvent] = useState<SchoolEvent | null>(null);
  const [menuState, setMenuState] = useState<{
    eventId: string;
    top: number;
    left: number;
    openUp: boolean;
  } | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuState) return;
    const closeMenu = () => {
      setMenuState(null);
      setConfirmDeleteId(null);
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (menuRef.current && target && menuRef.current.contains(target)) return;
      if (
        target instanceof Element &&
        target.closest(`[data-event-menu-trigger="${menuState.eventId}"]`)
      ) {
        return;
      }
      closeMenu();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu();
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', closeMenu, true);
    window.addEventListener('resize', closeMenu);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', closeMenu, true);
      window.removeEventListener('resize', closeMenu);
    };
  }, [menuState]);

  const toggleEventMenu = (eventId: string, triggerEl: HTMLButtonElement) => {
    if (menuState?.eventId === eventId) {
      setMenuState(null);
      setConfirmDeleteId(null);
      return;
    }
    const rect = triggerEl.getBoundingClientRect();
    const menuWidth = 236;
    const estimatedHeight = 200;
    const openUp = window.innerHeight - rect.bottom < estimatedHeight && rect.top > estimatedHeight;
    const left = Math.max(12, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12));
    const top = openUp ? rect.top - 6 : rect.bottom + 6;
    setConfirmDeleteId(null);
    setMenuState({ eventId, top, left, openUp });
  };

  // New event form state
  const todayIso = new Date().toISOString().slice(0, 10);
  const [evTitle, setEvTitle] = useState('');
  const [evCategory, setEvCategory] = useState<SchoolEventCategory>('Akademik');
  const [evStart, setEvStart] = useState(todayIso);
  const [evEnd, setEvEnd] = useState('');
  const [evLocation, setEvLocation] = useState('SMPN 8 Bantan, Desa Muntai');
  const [evDesc, setEvDesc] = useState('');
  const [evPinned, setEvPinned] = useState(true);
  const [evAnnual, setEvAnnual] = useState(true);

  const nextAcademicYear = useMemo(
    () => advanceAcademicYear(draft.spmbAcademicYear, 1),
    [draft.spmbAcademicYear]
  );

  const rolloverPlan = useMemo(() => {
    const parseStartYear = (ay: string): number => {
      const m = ay.match(/(\d{4})/);
      return m ? Number(m[1]) : 0;
    };
    const countPending = (sourceAy: string, targetAy: string): number => {
      const rawDelta = parseStartYear(targetAy) - parseStartYear(sourceAy);
      const delta = rawDelta >= 1 && rawDelta <= 10 ? rawDelta : 1;
      const sources = events.filter((ev) => ev.isAnnual && ev.academicYear === sourceAy);
      return sources.filter((src) => {
        const shiftedTitle = shiftScheduleYears(src.title, delta);
        const shiftedStart = shiftIsoDateByYears(src.startDate, delta);
        return !events.some(
          (ev) =>
            ev.academicYear === targetAy &&
            ev.startDate === shiftedStart &&
            ev.title === shiftedTitle
        );
      }).length;
    };

    const annualYears = Array.from(
      new Set(events.filter((ev) => ev.isAnnual && ev.academicYear).map((ev) => ev.academicYear))
    ).sort((a, b) => parseStartYear(b) - parseStartYear(a));

    if (annualYears.length === 0) return null;

    const activeAy = settings.spmbAcademicYear || draft.spmbAcademicYear;
    const activeStart = parseStartYear(activeAy);

    // 1) If admin already bumped Tahun Ajaran, offer to copy uncopied annual events from previous TA into activeAy
    const prevYear = annualYears.find((ay) => parseStartYear(ay) < activeStart);
    if (prevYear) {
      const pending = countPending(prevYear, activeAy);
      if (pending > 0) {
        return { sourceAy: prevYear, targetAy: activeAy, pendingCount: pending };
      }
    }

    // 2) Otherwise offer to copy annual events from activeAy into next TA
    const nextAy = advanceAcademicYear(activeAy, 1);
    const pendingNext = countPending(activeAy, nextAy);
    if (pendingNext > 0) {
      return { sourceAy: activeAy, targetAy: nextAy, pendingCount: pendingNext };
    }

    // 3) Fallback to latest academic year with annual events -> +1 year
    const latestAy = annualYears[0];
    const latestNext = advanceAcademicYear(latestAy, 1);
    const pendingLatest = countPending(latestAy, latestNext);
    return pendingLatest > 0
      ? { sourceAy: latestAy, targetAy: latestNext, pendingCount: pendingLatest }
      : null;
  }, [events, settings.spmbAcademicYear, draft.spmbAcademicYear]);

  const filteredEvents = useMemo(
    () => (catFilter === 'ALL' ? events : events.filter((ev) => ev.category === catFilter)),
    [events, catFilter]
  );

  const handlePrepareNextAcademicYear = () => {
    const nextYear = advanceAcademicYear(draft.spmbAcademicYear, 1);
    const shiftedSchedule = shiftScheduleYears(draft.spmbScheduleText, 1);
    setDraft((prev) => ({
      ...prev,
      spmbAcademicYear: nextYear,
      activeSemester: 'Ganjil',
      spmbScheduleText: shiftedSchedule,
    }));
    onNotify(
      `Draf dinaikkan ke Tahun Ajaran ${nextYear} (Semester Ganjil) & tahun jadwal SPMB diperbarui. Klik "Simpan Pengaturan Tahunan" untuk menayangkan.`
    );
  };

  const handleApplyTemplate = (tpl: EventTemplateSpec) => {
    const built = tpl.build(draft.spmbAcademicYear, draft.activeSemester || 'Ganjil');
    setEvTitle(built.title);
    setEvCategory(tpl.category);
    setEvLocation(built.location);
    setEvDesc(built.description);
    setEvAnnual(tpl.isAnnual);
    setEvPinned(tpl.isPinned);
    setShowCreateForm(true);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/events', {
        method: 'POST',
        token,
        body: {
          title: evTitle,
          category: evCategory,
          startDate: evStart,
          endDate: evEnd || undefined,
          location: evLocation,
          description: evDesc,
          isPinned: evPinned,
          isAnnual: evAnnual,
          academicYear: draft.spmbAcademicYear,
        },
      });
      setEvTitle('');
      setEvEnd('');
      setEvDesc('');
      setShowCreateForm(false);
      await onRefresh();
      onNotify('Agenda & event sekolah berhasil ditambahkan dan tampil di halaman publik.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menambah agenda sekolah.', true);
    }
  };

  const handleSaveEditEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;
    try {
      await apiRequest(`/api/admin/events/${editingEvent.id}`, {
        method: 'PUT',
        token,
        body: {
          title: editingEvent.title,
          category: editingEvent.category,
          startDate: editingEvent.startDate,
          endDate: editingEvent.endDate ?? '',
          location: editingEvent.location,
          description: editingEvent.description,
          isPinned: editingEvent.isPinned,
          isAnnual: editingEvent.isAnnual,
          academicYear: editingEvent.academicYear,
        },
      });
      setEditingEvent(null);
      await onRefresh();
      onNotify('Agenda sekolah berhasil diperbarui.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal memperbarui agenda sekolah.', true);
    }
  };

  const handleTogglePinEvent = async (ev: SchoolEvent) => {
    try {
      await apiRequest(`/api/admin/events/${ev.id}`, {
        method: 'PUT',
        token,
        body: { isPinned: !ev.isPinned },
      });
      await onRefresh();
      onNotify(
        ev.isPinned
          ? `Agenda "${ev.title}" dilepas dari sorotan beranda.`
          : `Agenda "${ev.title}" disematkan ke sorotan beranda.`
      );
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal mengubah status sematan.', true);
    }
  };

  const handleDuplicateNextYear = async (ev: SchoolEvent) => {
    const targetAy = advanceAcademicYear(ev.academicYear || draft.spmbAcademicYear, 1);
    try {
      await apiRequest('/api/admin/events', {
        method: 'POST',
        token,
        body: {
          title: shiftScheduleYears(ev.title, 1),
          category: ev.category,
          startDate: shiftIsoDateByYears(ev.startDate, 1),
          endDate: ev.endDate ? shiftIsoDateByYears(ev.endDate, 1) : undefined,
          location: ev.location,
          description: shiftScheduleYears(ev.description, 1),
          isPinned: ev.isPinned,
          isAnnual: true,
          academicYear: targetAy,
        },
      });
      await onRefresh();
      onNotify(`Event disalin ke Tahun Ajaran ${targetAy} dengan tanggal otomatis +1 tahun.`);
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menyalin agenda ke tahun berikutnya.', true);
    }
  };

  const handlePromoteEventToAnnouncement = async (ev: SchoolEvent) => {
    const parts = formatEventDateParts(ev.startDate, ev.endDate);
    try {
      await apiRequest('/api/admin/announcements', {
        method: 'POST',
        token,
        body: {
          title: ev.title,
          content: ev.description || `Bertempat di ${ev.location}.`,
          dateLabel: parts.rangeLabel,
          isImportant: true,
        },
      });
      await onRefresh();
      onNotify(`Event "${ev.title}" berhasil diterbitkan ke Papan Pengumuman Utama di Hero.`);
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menerbitkan event ke pengumuman.', true);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    try {
      await apiRequest(`/api/admin/events/${id}`, { method: 'DELETE', token });
      setConfirmDeleteId(null);
      await onRefresh();
      onNotify('Agenda sekolah dihapus.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menghapus agenda sekolah.', true);
    }
  };

  const handleBulkRolloverAnnualEvents = async () => {
    if (!rolloverPlan) return;
    setRolloverBusy(true);
    try {
      const res = await apiRequest<{ addedCount: number; targetAcademicYear: string }>(
        '/api/admin/events/rollover',
        {
          method: 'POST',
          token,
          body: {
            sourceAcademicYear: rolloverPlan.sourceAy,
            targetAcademicYear: rolloverPlan.targetAy,
          },
        }
      );
      setConfirmRollover(false);
      await onRefresh();
      if (res.addedCount === 0) {
        onNotify(`Semua agenda tahunan untuk ${res.targetAcademicYear} sudah tersedia.`);
      } else {
        onNotify(
          `${res.addedCount} agenda tahunan berhasil disalin otomatis ke Tahun Ajaran ${res.targetAcademicYear}.`
        );
      }
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menyalin agenda tahunan.', true);
    } finally {
      setRolloverBusy(false);
    }
  };

  const handlePinAnnouncement = async (ann: Announcement) => {
    try {
      await apiRequest(`/api/admin/announcements/${ann.id}/pin`, {
        method: 'POST',
        token,
      });
      await onRefresh();
      onNotify(`"${ann.title}" dijadikan Pengumuman Utama di bagian atas Hero.`);
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menyematkan pengumuman.', true);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. PEMBARUAN TAHUNAN & SEMESTER AKTIF */}
      <form
        onSubmit={onSaveSettings}
        className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-ocean/[0.06] pb-4">
          <div>
            <h3 className="font-heading font-bold text-base text-ocean">
              Pembaruan Tahunan & Semester Aktif
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ubah Tahun Ajaran, Semester, jumlah siswa Dapodik, dan jadwal SPMB dari satu tempat. Perubahan otomatis tersinkron ke Hero, Statistik, dan Portal SPMB.
            </p>
          </div>
          <button
            type="button"
            onClick={handlePrepareNextAcademicYear}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-bantan text-bantan hover:bg-blue-50 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-center"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <span>Siapkan TA {nextAcademicYear} (+1 Thn)</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="quick-academic-year" className="block text-xs font-semibold text-ocean mb-1">
              Tahun Ajaran Aktif
            </label>
            <input
              id="quick-academic-year"
              type="text"
              value={draft.spmbAcademicYear}
              onChange={(e) => setDraft({ ...draft, spmbAcademicYear: e.target.value })}
              placeholder="2026/2027"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-ocean mb-1">Semester Berjalan</span>
            <div
              role="group"
              aria-label="Pilih semester berjalan"
              className="grid grid-cols-2 gap-1 p-1 bg-[#E9EFF6] rounded-lg"
            >
              {(['Ganjil', 'Genap'] as const).map((sem) => {
                const active = (draft.activeSemester || 'Ganjil') === sem;
                return (
                  <button
                    key={sem}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDraft({ ...draft, activeSemester: sem })}
                    className={`py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FAFBFD] text-ocean shadow-xs'
                        : 'text-slate-600 hover:text-ocean'
                    }`}
                  >
                    {sem}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="quick-dapodik-total" className="block text-xs font-semibold text-ocean mb-1">
              Total Siswa Aktif (Dapodik)
            </label>
            <input
              id="quick-dapodik-total"
              type="number"
              min={0}
              value={draft.dapodikStudentTotal}
              onChange={(e) =>
                setDraft({ ...draft, dapodikStudentTotal: Number(e.target.value) || 0 })
              }
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
            />
          </div>

          <div>
            <label htmlFor="quick-spmb-mode" className="block text-xs font-semibold text-ocean mb-1">
              Mode Portal SPMB
            </label>
            <select
              id="quick-spmb-mode"
              value={draft.spmbMode}
              onChange={(e) => setDraft({ ...draft, spmbMode: e.target.value as SpmbMode })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
            >
              <option value="DUAL">Dual-Mode (Disdik + Mandiri)</option>
              <option value="INTEGRASI_DAERAH">Portal Disdik Saja</option>
              <option value="MANDIRI">Pra-Pendaftaran Mandiri Saja</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="quick-spmb-schedule" className="block text-xs font-semibold text-ocean mb-1">
              Jadwal Singkat SPMB ({draft.spmbAcademicYear})
            </label>
            <input
              id="quick-spmb-schedule"
              type="text"
              value={draft.spmbScheduleText}
              onChange={(e) => setDraft({ ...draft, spmbScheduleText: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-ocean/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.sections.showAnnouncementBar}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    sections: { ...draft.sections, showAnnouncementBar: e.target.checked },
                  })
                }
                className="w-4 h-4 accent-[#165BD8]"
              />
              <span>Tampilkan Papan Pengumuman Hero</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.sections.showSpmbBanner}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    sections: { ...draft.sections, showSpmbBanner: e.target.checked },
                  })
                }
                className="w-4 h-4 accent-[#165BD8]"
              />
              <span>Tampilkan Banner SPMB Beranda</span>
            </label>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isDirty && (
              <button
                type="button"
                onClick={() => setDraft(settings)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 hover:border-ocean text-ocean text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Batalkan</span>
              </button>
            )}
            <button
              type="submit"
              disabled={saving || !isDirty}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-bantan hover:bg-ocean disabled:opacity-50 text-white font-heading font-bold text-xs sm:text-sm whitespace-nowrap cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan Tahunan'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* 2. PENGELOLA AGENDA & EVENT SEKOLAH */}
      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-ocean/[0.06] space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h3 className="font-heading font-bold text-base text-ocean">
                Agenda & Event Sekolah ({events.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Event yang disematkan tampil langsung di halaman utama. Gunakan template cepat atau menu <strong className="text-ocean">⋯ → Duplikat +1 Tahun</strong> untuk agenda rutin tahunan.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <select
                aria-label="Filter kategori event"
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value as 'ALL' | SchoolEventCategory)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:border-bantan"
              >
                <option value="ALL">Semua Kategori ({events.length})</option>
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              {rolloverPlan &&
                (confirmRollover ? (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-50 border border-bantan/30 text-xs">
                    <span className="text-ocean font-medium">
                      Salin {rolloverPlan.pendingCount} agenda dari {rolloverPlan.sourceAy} ke {rolloverPlan.targetAy}?
                    </span>
                    <button
                      type="button"
                      disabled={rolloverBusy}
                      onClick={handleBulkRolloverAnnualEvents}
                      className="px-2.5 py-1 rounded bg-bantan text-white font-bold cursor-pointer disabled:opacity-50"
                    >
                      {rolloverBusy ? '...' : 'Ya, Salin'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRollover(false)}
                      className="px-2 py-1 rounded border border-slate-300 bg-white text-slate-600 font-semibold cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmRollover(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 hover:border-ocean text-ocean text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <CopyPlus className="w-3.5 h-3.5" />
                    <span>Salin Agenda → {rolloverPlan.targetAy}</span>
                  </button>
                ))}

              <button
                type="button"
                onClick={() => setShowCreateForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-bantan hover:bg-ocean text-white font-heading font-bold text-xs whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{showCreateForm ? 'Tutup Form' : 'Tambah Event'}</span>
              </button>
            </div>
          </div>

          {/* Template Cepat 1-Klik */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-semibold text-slate-500 mr-1">
              Template cepat:
            </span>
            {QUICK_EVENT_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => handleApplyTemplate(tpl)}
                className="px-2.5 py-1.5 rounded-md bg-[#E9EFF6]/70 hover:bg-blue-50 hover:text-bantan text-xs font-medium text-slate-700 whitespace-nowrap transition-colors cursor-pointer"
              >
                + {tpl.label}
              </button>
            ))}
          </div>
        </div>

        {/* Inline Form Tambah Event */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateEvent}
            className="p-5 sm:p-6 bg-[#F3F6FA] border-b border-ocean/[0.06] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-heading font-bold text-sm text-ocean">
                Tambah Agenda / Event Sekolah Baru
              </h4>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                aria-label="Tutup form tambah event"
                className="p-1 rounded-md text-slate-500 hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="ev-new-title" className="block text-xs font-semibold text-ocean mb-1">
                  Judul Event / Agenda *
                </label>
                <input
                  id="ev-new-title"
                  type="text"
                  required
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="Contoh: Penilaian Akhir Semester Ganjil 2026/2027"
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:border-bantan"
                />
              </div>

              <div>
                <label htmlFor="ev-new-cat" className="block text-xs font-semibold text-ocean mb-1">
                  Kategori
                </label>
                <select
                  id="ev-new-cat"
                  value={evCategory}
                  onChange={(e) => setEvCategory(e.target.value as SchoolEventCategory)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:border-bantan"
                >
                  {EVENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ev-new-loc" className="block text-xs font-semibold text-ocean mb-1">
                  Lokasi Kegiatan
                </label>
                <input
                  id="ev-new-loc"
                  type="text"
                  value={evLocation}
                  onChange={(e) => setEvLocation(e.target.value)}
                  placeholder="Aula / Lapangan Sekolah"
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:border-bantan"
                />
              </div>

              <div>
                <label htmlFor="ev-new-start" className="block text-xs font-semibold text-ocean mb-1">
                  Tanggal Mulai *
                </label>
                <input
                  id="ev-new-start"
                  type="date"
                  required
                  value={evStart}
                  onChange={(e) => setEvStart(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                />
              </div>

              <div>
                <label htmlFor="ev-new-end" className="block text-xs font-semibold text-ocean mb-1">
                  Tanggal Selesai (Opsional)
                </label>
                <input
                  id="ev-new-end"
                  type="date"
                  value={evEnd}
                  min={evStart}
                  onChange={(e) => setEvEnd(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="ev-new-desc" className="block text-xs font-semibold text-ocean mb-1">
                  Keterangan Singkat
                </label>
                <input
                  id="ev-new-desc"
                  type="text"
                  value={evDesc}
                  onChange={(e) => setEvDesc(e.target.value)}
                  placeholder="Catatan waktu hadir, syarat, atau info penting untuk orang tua..."
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:border-bantan"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={evPinned}
                    onChange={(e) => setEvPinned(e.target.checked)}
                    className="w-4 h-4 accent-[#165BD8]"
                  />
                  <span>Sematkan di Agenda Beranda</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={evAnnual}
                    onChange={(e) => setEvAnnual(e.target.checked)}
                    className="w-4 h-4 accent-[#165BD8]"
                  />
                  <span>Agenda Rutin Tahunan (bisa disalin tiap tahun ajaran)</span>
                </label>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-bantan hover:bg-ocean text-white font-heading font-bold text-xs cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Simpan Agenda</span>
              </button>
            </div>
          </form>
        )}

        {/* Kartu Ringkas Khusus HP (< md) */}
        <div className="md:hidden divide-y divide-ocean/[0.06]">
          {filteredEvents.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-sm">
              Belum ada agenda sekolah pada kategori ini. Pilih template cepat di atas untuk membuat event pertama.
            </div>
          ) : (
            filteredEvents.map((ev) => {
              const dateParts = formatEventDateParts(ev.startDate, ev.endDate);
              return (
                <article key={ev.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] font-bold text-ocean tabular-nums">
                        {dateParts.rangeLabel}
                        <span className="font-sans font-semibold text-bantan">
                          {' · '}
                          {ev.category}
                        </span>
                      </div>
                      <h4 className="font-semibold text-sm text-ocean leading-snug mt-0.5">
                        {ev.title}
                      </h4>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500 shrink-0 tabular-nums">
                      TA {ev.academicYear}
                    </span>
                  </div>

                  <div className="text-xs text-slate-500">
                    {ev.location} · {ev.isAnnual ? 'Rutin Tahunan' : 'Insidental'}
                    {ev.isPinned ? ' · Beranda' : ''}
                  </div>

                  {ev.description && (
                    <p className="text-xs text-slate-600 line-clamp-2">{ev.description}</p>
                  )}

                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingEvent(ev)}
                      className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-[#FAFBFD] text-ocean text-xs font-semibold cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTogglePinEvent(ev)}
                      className={`min-h-[40px] inline-flex items-center justify-center gap-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                        ev.isPinned
                          ? 'border-bantan bg-blue-50 text-bantan'
                          : 'border-slate-300 bg-[#FAFBFD] text-ocean'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                      <span>{ev.isPinned ? 'Lepas' : 'Pin'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateNextYear(ev)}
                      className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-[#FAFBFD] text-ocean text-xs font-semibold cursor-pointer"
                    >
                      <CopyPlus className="w-3.5 h-3.5" />
                      <span>Salin</span>
                    </button>
                    {confirmDeleteId === ev.id ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev.id)}
                        className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-lg bg-crimson text-white text-xs font-bold cursor-pointer"
                      >
                        <span>Yakin?</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(ev.id)}
                        aria-label={`Hapus agenda ${ev.title}`}
                        className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-[#FAFBFD] text-crimson text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Tabel Daftar Event (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-[#E9EFF6]/70 border-b border-ocean/[0.06] text-slate-600">
                <th className="py-2.5 px-4 whitespace-nowrap">Tanggal</th>
                <th className="py-2.5 px-4">Agenda & Lokasi</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Siklus</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ocean/[0.06]">
              {filteredEvents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500 text-sm">
                    Belum ada agenda sekolah pada kategori ini. Pilih template cepat di atas untuk membuat event pertama.
                  </td>
                </tr>
              ) : (
                filteredEvents.map((ev) => {
                  const dateParts = formatEventDateParts(ev.startDate, ev.endDate);
                  return (
                    <tr key={ev.id} className="hover:bg-[#F3F6FA]/70 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap align-top">
                        <div className="font-mono text-xs font-bold text-ocean tabular-nums">
                          {dateParts.rangeLabel}
                        </div>
                        <div className="text-[11px] text-bantan font-semibold mt-0.5">
                          {ev.category}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="font-semibold text-ocean leading-snug">{ev.title}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{ev.location}</div>
                        {ev.description && (
                          <div className="text-xs text-slate-600 mt-1 line-clamp-2">
                            {ev.description}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap align-top text-xs">
                        <div className="font-mono text-slate-700 tabular-nums">
                          TA {ev.academicYear}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {ev.isAnnual ? 'Rutin Tahunan' : 'Insidental'}
                          {ev.isPinned ? ' · Beranda' : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap align-top">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingEvent(ev)}
                            aria-label={`Edit agenda ${ev.title}`}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-[#FAFBFD] hover:border-bantan hover:text-bantan text-xs font-semibold text-ocean cursor-pointer transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            data-event-menu-trigger={ev.id}
                            aria-haspopup="menu"
                            aria-expanded={menuState?.eventId === ev.id}
                            aria-label={`Aksi lainnya untuk ${ev.title}`}
                            onClick={(e) => toggleEventMenu(ev.id, e.currentTarget)}
                            className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                              menuState?.eventId === ev.id
                                ? 'bg-[#E9EFF6] text-ocean'
                                : 'text-slate-500 hover:bg-[#E9EFF6] hover:text-ocean'
                            }`}
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. PENGUMUMAN UTAMA HERO — PIN & URUTKAN CEPAT */}
      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ocean/[0.06] pb-3">
          <div>
            <h3 className="font-heading font-bold text-base text-ocean">
              Urutan Papan Pengumuman Resmi di Hero ({announcements.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Pengumuman urutan #1 tampil paling menonjol di sisi kanan atas halaman depan. Klik <strong className="text-ocean">Jadikan Utama</strong> untuk menaikkan pengumuman lain secara instan.
            </p>
          </div>
          <button
            type="button"
            onClick={onJumpToAnnouncements}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-bantan hover:text-ocean whitespace-nowrap cursor-pointer"
          >
            <span>Kelola Pengumuman & Galeri</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="divide-y divide-ocean/[0.06]">
          {announcements.length === 0 ? (
            <p className="py-4 text-xs text-slate-500">
              Belum ada pengumuman aktif. Tambahkan melalui menu Pengumuman & Galeri atau terbitkan langsung dari daftar event di atas.
            </p>
          ) : (
            announcements.map((ann, idx) => (
              <div
                key={ann.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs text-slate-500">
                    <span className="font-semibold text-bantan">
                      {idx === 0 ? 'Utama di Hero' : `Urutan #${idx + 1}`}
                    </span>
                    {' · '}
                    <span>{ann.dateLabel}</span>
                  </div>
                  <div className="text-sm font-semibold text-ocean mt-0.5">{ann.title}</div>
                </div>

                {idx > 0 && (
                  <button
                    type="button"
                    onClick={() => handlePinAnnouncement(ann)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 hover:border-bantan hover:text-bantan text-xs font-semibold text-ocean whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
                  >
                    <Pin className="w-3.5 h-3.5" />
                    <span>Jadikan Utama</span>
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Modal Edit Agenda */}
      {editingEvent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Edit agenda ${editingEvent.title}`}
          onClick={() => setEditingEvent(null)}
          className="fixed inset-0 z-50 bg-ocean/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveEditEvent}
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full rounded-2xl bg-[#FAFBFD] ring-1 ring-ocean/[0.08] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-ocean/[0.06] pb-3">
              <h3 className="font-heading font-bold text-base text-ocean">
                Edit Agenda & Event Sekolah
              </h3>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                aria-label="Tutup modal edit agenda"
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="edit-ev-title" className="block text-xs font-semibold text-ocean mb-1">
                  Judul Event / Agenda *
                </label>
                <input
                  id="edit-ev-title"
                  type="text"
                  required
                  value={editingEvent.title}
                  onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label htmlFor="edit-ev-cat" className="block text-xs font-semibold text-ocean mb-1">
                  Kategori
                </label>
                <select
                  id="edit-ev-cat"
                  value={editingEvent.category}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      category: e.target.value as SchoolEventCategory,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {EVENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="edit-ev-ay" className="block text-xs font-semibold text-ocean mb-1">
                  Tahun Ajaran
                </label>
                <input
                  id="edit-ev-ay"
                  type="text"
                  value={editingEvent.academicYear}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, academicYear: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="edit-ev-start" className="block text-xs font-semibold text-ocean mb-1">
                  Tanggal Mulai *
                </label>
                <input
                  id="edit-ev-start"
                  type="date"
                  required
                  value={editingEvent.startDate}
                  onChange={(e) => setEditingEvent({ ...editingEvent, startDate: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="edit-ev-end" className="block text-xs font-semibold text-ocean mb-1">
                  Tanggal Selesai
                </label>
                <input
                  id="edit-ev-end"
                  type="date"
                  value={editingEvent.endDate || ''}
                  min={editingEvent.startDate}
                  onChange={(e) => setEditingEvent({ ...editingEvent, endDate: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="edit-ev-loc" className="block text-xs font-semibold text-ocean mb-1">
                  Lokasi
                </label>
                <input
                  id="edit-ev-loc"
                  type="text"
                  value={editingEvent.location}
                  onChange={(e) => setEditingEvent({ ...editingEvent, location: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="edit-ev-desc" className="block text-xs font-semibold text-ocean mb-1">
                  Keterangan
                </label>
                <textarea
                  id="edit-ev-desc"
                  rows={3}
                  value={editingEvent.description}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-ocean">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingEvent.isPinned}
                  onChange={(e) => setEditingEvent({ ...editingEvent, isPinned: e.target.checked })}
                  className="w-4 h-4 accent-[#165BD8]"
                />
                <span>Sematkan di Beranda</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingEvent.isAnnual}
                  onChange={(e) => setEditingEvent({ ...editingEvent, isAnnual: e.target.checked })}
                  className="w-4 h-4 accent-[#165BD8]"
                />
                <span>Agenda Tahunan</span>
              </label>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-bantan hover:bg-ocean text-white text-xs font-bold cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Portal Overflow Dropdown Menu for Agenda Row Actions */}
      {menuState &&
        typeof document !== 'undefined' &&
        (() => {
          const targetEv = events.find((e) => e.id === menuState.eventId);
          if (!targetEv) return null;
          return createPortal(
            <div
              ref={menuRef}
              role="menu"
              aria-label={`Menu aksi agenda ${targetEv.title}`}
              style={{
                position: 'fixed',
                left: menuState.left,
                top: menuState.top,
                transform: menuState.openUp ? 'translateY(-100%)' : undefined,
                width: 236,
              }}
              className="z-[90] rounded-xl bg-[#FAFBFD] shadow-xl shadow-ocean/15 ring-1 ring-ocean/[0.08] py-1.5 text-xs"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuState(null);
                  handleTogglePinEvent(targetEv);
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 text-left text-ocean hover:bg-[#E9EFF6] font-medium cursor-pointer"
              >
                <Pin className={`w-3.5 h-3.5 shrink-0 ${targetEv.isPinned ? 'text-bantan' : 'text-slate-400'}`} />
                <span>{targetEv.isPinned ? 'Lepas Sematan Beranda' : 'Sematkan ke Beranda'}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuState(null);
                  handleDuplicateNextYear(targetEv);
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 text-left text-ocean hover:bg-[#E9EFF6] font-medium cursor-pointer"
              >
                <CopyPlus className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                <span>Duplikat +1 Tahun</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuState(null);
                  handlePromoteEventToAnnouncement(targetEv);
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 text-left text-ocean hover:bg-[#E9EFF6] font-medium cursor-pointer"
              >
                <Megaphone className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                <span>Terbitkan ke Pengumuman Hero</span>
              </button>

              <div className="my-1 border-t border-ocean/[0.08]" />

              {confirmDeleteId === targetEv.id ? (
                <div className="px-3 py-1.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-crimson">Hapus agenda?</span>
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuState(null);
                        handleDeleteEvent(targetEv.id);
                      }}
                      className="px-2 py-1 rounded-md bg-crimson text-white text-[11px] font-bold cursor-pointer"
                    >
                      Ya
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1 rounded-md border border-slate-300 text-slate-600 text-[11px] font-semibold cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setConfirmDeleteId(targetEv.id)}
                  className="w-full px-3 py-2 flex items-center gap-2.5 text-left text-crimson hover:bg-red-50/80 font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Hapus Agenda</span>
                </button>
              )}
            </div>,
            document.body
          );
        })()}
    </div>
  );
};
