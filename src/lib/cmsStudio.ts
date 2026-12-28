import type {
  Announcement,
  CmsSubTab,
  GalleryItem,
  LandingSectionKey,
  MadingArticle,
  MediaLibraryAsset,
  SchoolComplaint,
  SchoolEvent,
  SiteSettings,
  SpmbRegistration,
  StaffRole,
  Student,
  Teacher,
} from '../types';

export const DEFAULT_SECTION_ORDER: LandingSectionKey[] = [
  'showPrincipal',
  'showVisionMission',
  'showHighlights',
  'showTeachers',
  'showGallery',
  'showMading',
  'showFinancePublic',
  'showSpmbBanner',
];

export interface LandingSectionMeta {
  key: LandingSectionKey;
  label: string;
  desc: string;
  anchorId: string;
}

export const LANDING_SECTION_META: Record<LandingSectionKey, LandingSectionMeta> = {
  showPrincipal: {
    key: 'showPrincipal',
    label: 'Sambutan Kepala Sekolah',
    desc: 'Potret, kutipan inspiratif, dan pesan resmi Kepala Sekolah.',
    anchorId: 'sambutan',
  },
  showVisionMission: {
    key: 'showVisionMission',
    label: 'Visi, Misi & Nilai Inti',
    desc: 'Rumusan visi pendidikan dan daftar misi utama sekolah.',
    anchorId: 'visi-misi',
  },
  showHighlights: {
    key: 'showHighlights',
    label: 'Keunggulan & Buku Digital (SIBI)',
    desc: 'Sorotan lingkungan belajar, rombel ideal, dan Perpustakaan Digital SIBI Kemendikdasmen.',
    anchorId: 'keunggulan',
  },
  showTeachers: {
    key: 'showTeachers',
    label: 'Direktori Guru & Staf',
    desc: 'Foto majelis guru serta profil pendidik dengan filter kategori.',
    anchorId: 'guru',
  },
  showGallery: {
    key: 'showGallery',
    label: 'Galeri Kegiatan & Fasilitas',
    desc: 'Dokumentasi foto sekolah dengan tampilan pratinjau layar penuh.',
    anchorId: 'galeri',
  },
  showMading: {
    key: 'showMading',
    label: 'Mading OSIS & Agenda',
    desc: 'Jadwal agenda terdekat dan artikel siswa hasil kurasi Admin Guru.',
    anchorId: 'mading',
  },
  showFinancePublic: {
    key: 'showFinancePublic',
    label: 'Transparansi Keuangan',
    desc: 'Ringkasan pemasukan, realisasi, dan saldo kas Dana BOS tahun berjalan.',
    anchorId: 'keuangan-ringkas',
  },
  showSpmbBanner: {
    key: 'showSpmbBanner',
    label: 'Banner Ajakan SPMB',
    desc: 'Blok ajakan pendaftaran peserta didik baru menuju Portal SPMB Online.',
    anchorId: 'spmb-cta',
  },
};

export const CMS_PRESET_MEDIA_ASSETS: { label: string; url: string }[] = [
  {
    label: 'Gedung Utama',
    url: '/src/assets/images/hero_smpn8_campus_1796560908416.jpg',
  },
  {
    label: 'Ruang Kelas',
    url: '/src/assets/images/classroom_learning_1796560910012.jpg',
  },
  {
    label: 'Perpustakaan',
    url: '/src/assets/images/library_kubuku_1796560916997.jpg',
  },
  {
    label: 'Pramuka & OSIS',
    url: '/src/assets/images/scouts_activities_1796560913008.jpg',
  },
  {
    label: 'Kepala Sekolah',
    url: '/src/assets/images/kepsek_bantan_portrait_1796736253818.jpg',
  },
  {
    label: 'Majelis Guru',
    url: '/src/assets/images/majelis_guru_bantan_1796806627143.jpg',
  },
];

export const ALLOWED_CMS_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_CMS_IMAGE_BYTES = 2 * 1024 * 1024;

export function normalizeSectionOrder(input?: unknown): LandingSectionKey[] {
  const validSet = new Set<LandingSectionKey>(DEFAULT_SECTION_ORDER);
  const result: LandingSectionKey[] = [];
  if (Array.isArray(input)) {
    for (const raw of input) {
      const key = String(raw) as LandingSectionKey;
      if (validSet.has(key) && !result.includes(key)) {
        result.push(key);
      }
    }
  }
  for (const fallback of DEFAULT_SECTION_ORDER) {
    if (!result.includes(fallback)) {
      result.push(fallback);
    }
  }
  return result;
}

export function moveItemInArray<T>(items: T[], index: number, direction: 'up' | 'down'): T[] {
  const target = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || index >= items.length || target < 0 || target >= items.length) {
    return items;
  }
  const next = [...items];
  const [picked] = next.splice(index, 1);
  next.splice(target, 0, picked);
  return next;
}

export interface SiteSettingsDiffResult {
  changedFields: string[];
  summary: string;
}

export function diffSiteSettings(
  prev: SiteSettings,
  next: SiteSettings
): SiteSettingsDiffResult {
  const fields: string[] = [];
  const pushOnce = (label: string) => {
    if (!fields.includes(label)) fields.push(label);
  };

  if (
    prev.schoolName !== next.schoolName ||
    prev.npsn !== next.npsn ||
    prev.accreditation !== next.accreditation ||
    prev.establishedYear !== next.establishedYear
  ) {
    pushOnce('Identitas Sekolah');
  }
  if (
    prev.heroTitle !== next.heroTitle ||
    prev.heroHighlight !== next.heroHighlight ||
    prev.heroSubtitle !== next.heroSubtitle ||
    prev.heroImage !== next.heroImage ||
    prev.accentColor !== next.accentColor
  ) {
    pushOnce('Hero & Tampilan');
  }
  if (
    prev.spmbAcademicYear !== next.spmbAcademicYear ||
    prev.activeSemester !== next.activeSemester ||
    prev.dapodikStudentTotal !== next.dapodikStudentTotal ||
    prev.spmbScheduleText !== next.spmbScheduleText ||
    prev.spmbMode !== next.spmbMode
  ) {
    pushOnce('Pengaturan Tahunan & SPMB');
  }
  if (
    prev.principalName !== next.principalName ||
    prev.principalTitle !== next.principalTitle ||
    prev.principalQuote !== next.principalQuote ||
    prev.principalMessage !== next.principalMessage ||
    prev.principalPhoto !== next.principalPhoto
  ) {
    pushOnce('Sambutan Kepala Sekolah');
  }
  if (
    prev.teachersGroupPhoto !== next.teachersGroupPhoto ||
    (prev.teachersGroupCaption || '') !== (next.teachersGroupCaption || '')
  ) {
    pushOnce('Foto Majelis Guru');
  }
  if (
    prev.vision !== next.vision ||
    JSON.stringify(prev.missions || []) !== JSON.stringify(next.missions || [])
  ) {
    pushOnce('Visi & Misi');
  }
  if (
    prev.whatsapp !== next.whatsapp ||
    prev.email !== next.email ||
    prev.address !== next.address ||
    prev.mapsUrl !== next.mapsUrl ||
    prev.spmbPortalUrl !== next.spmbPortalUrl ||
    prev.kubukuUrl !== next.kubukuUrl
  ) {
    pushOnce('Kontak & Tautan');
  }
  if (JSON.stringify(prev.sections) !== JSON.stringify(next.sections)) {
    pushOnce('Visibilitas Seksi');
  }
  if (
    JSON.stringify(normalizeSectionOrder(prev.sectionOrder)) !==
    JSON.stringify(normalizeSectionOrder(next.sectionOrder))
  ) {
    pushOnce('Urutan Seksi');
  }

  return {
    changedFields: fields,
    summary:
      fields.length === 0
        ? 'Tidak ada perubahan konten terdeteksi'
        : `Perubahan: ${fields.join(', ')}`,
  };
}

export interface PortalHealthCheckItem {
  id: string;
  label: string;
  status: 'ok' | 'warn';
  detail: string;
  targetTab: CmsSubTab;
}

export function computePortalHealthChecks(params: {
  settings: SiteSettings;
  announcements: Announcement[];
  events: SchoolEvent[];
  gallery: GalleryItem[];
}): PortalHealthCheckItem[] {
  const { settings, announcements, events, gallery } = params;
  const activeSectionsCount = Object.values(settings.sections).filter(Boolean).length;
  const totalSections = Object.keys(settings.sections).length;
  const pinnedEvents = events.filter((e) => e.isPinned).length;
  const contactOk = Boolean(
    settings.whatsapp.trim() && settings.email.trim() && settings.address.trim()
  );
  const urlsOk = Boolean(
    settings.mapsUrl.startsWith('http') &&
      settings.spmbPortalUrl.startsWith('http') &&
      settings.kubukuUrl.startsWith('http')
  );

  return [
    {
      id: 'academic',
      label: `TA ${settings.spmbAcademicYear} · ${settings.activeSemester}`,
      status: settings.spmbAcademicYear.trim() && settings.spmbScheduleText.trim() ? 'ok' : 'warn',
      detail: `${pinnedEvents} agenda disematkan di beranda`,
      targetTab: 'rutin',
    },
    {
      id: 'announcements',
      label: `${announcements.length} Pengumuman`,
      status: announcements.length > 0 ? 'ok' : 'warn',
      detail: announcements.length > 0 ? `Utama: ${announcements[0].title}` : 'Belum ada pengumuman aktif',
      targetTab: 'pengumuman',
    },
    {
      id: 'gallery',
      label: `${gallery.length} Foto Galeri`,
      status: gallery.length >= 4 ? 'ok' : 'warn',
      detail: gallery.length >= 4 ? 'Dokumentasi lengkap di beranda' : 'Disarankan minimal 4 foto kegiatan',
      targetTab: 'galeri',
    },
    {
      id: 'sections',
      label: `${activeSectionsCount}/${totalSections} Seksi Tayang`,
      status: activeSectionsCount >= 4 ? 'ok' : 'warn',
      detail: 'Klik untuk atur urutan & visibilitas',
      targetTab: 'seksi',
    },
    {
      id: 'contact',
      label: contactOk && urlsOk ? 'Kontak & Tautan Lengkap' : 'Lengkapi Kontak / Tautan',
      status: contactOk && urlsOk ? 'ok' : 'warn',
      detail: contactOk && urlsOk ? 'WA, email, peta, SPMB & SIBI valid' : 'Periksa URL peta, SPMB, atau SIBI',
      targetTab: 'spmb',
    },
  ];
}

export function buildMediaLibraryAssets(params: {
  settings: SiteSettings;
  gallery: GalleryItem[];
  teachers: Teacher[];
  mading?: MadingArticle[];
}): MediaLibraryAsset[] {
  const { settings, gallery, teachers, mading = [] } = params;
  const map = new Map<string, MediaLibraryAsset>();

  const register = (
    url: string | undefined,
    label: string,
    category: MediaLibraryAsset['category'],
    usage?: string,
    isPreset = false
  ) => {
    const clean = (url || '').trim();
    if (!clean) return;
    const existing = map.get(clean);
    if (existing) {
      if (usage && !existing.usages.includes(usage)) {
        existing.usages.push(usage);
      }
      if (isPreset) existing.isPreset = true;
      return;
    }
    map.set(clean, {
      id: `media-${map.size + 1}`,
      url: clean,
      label: label || 'Gambar Portal',
      category,
      usages: usage ? [usage] : [],
      isPreset,
    });
  };

  for (const preset of CMS_PRESET_MEDIA_ASSETS) {
    register(preset.url, preset.label, 'Aset Resmi', undefined, true);
  }
  register(settings.heroImage, 'Banner Hero Utama', 'Hero & Identitas', 'Hero Beranda');
  register(settings.principalPhoto, settings.principalName || 'Foto Kepala Sekolah', 'Hero & Identitas', 'Sambutan Kepsek');
  register(settings.teachersGroupPhoto, 'Foto Majelis Guru', 'Guru & Staf', 'Header Direktori Guru');

  for (const g of gallery) {
    register(g.photo, g.title, 'Galeri', `Galeri: ${g.title}`);
  }
  for (const t of teachers) {
    if (t.photo) {
      register(t.photo, t.name, 'Guru & Staf', `Guru: ${t.name}`);
    }
  }
  for (const m of mading) {
    if (m.photo) {
      register(m.photo, m.title, 'Mading OSIS', `Mading: ${m.title}`);
    }
  }

  return Array.from(map.values());
}

export type QuickSearchGroup = 'Navigasi' | 'CMS Studio' | 'Aksi Cepat' | 'Data';

export interface AdminQuickSearchItem {
  id: string;
  group: QuickSearchGroup;
  title: string;
  subtitle: string;
  keywords: string;
  action:
    | { type: 'tab'; tab: string; cmsTab?: CmsSubTab }
    | { type: 'cms_preview' }
    | { type: 'public_home' };
}

export function searchAdminQuickItems(params: {
  query: string;
  roles: StaffRole[];
  announcements: Announcement[];
  events: SchoolEvent[];
  teachers: Teacher[];
  students: Student[];
  spmbRegistrations: SpmbRegistration[];
  complaints: SchoolComplaint[];
  limit?: number;
}): AdminQuickSearchItem[] {
  const {
    query,
    roles,
    announcements,
    events,
    teachers,
    students,
    spmbRegistrations,
    complaints,
    limit = 24,
  } = params;

  const can = (allowed: StaffRole[]) =>
    roles.includes('SUPER_ADMIN') || allowed.some((r) => roles.includes(r));
  const isOsisOnly = roles.length === 1 && roles[0] === 'OSIS';

  const staticItems: AdminQuickSearchItem[] = [];

  if (!isOsisOnly) {
    staticItems.push({
      id: 'nav-overview',
      group: 'Navigasi',
      title: 'Ringkasan Eksekutif',
      subtitle: 'Statistik utama, grafik BOS, dan audit log',
      keywords: 'dashboard home kpi ringkasan audit',
      action: { type: 'tab', tab: 'overview' },
    });
  }

  if (can(['SUPER_ADMIN', 'KEPALA_SEKOLAH'])) {
    const cmsShortcuts: { key: CmsSubTab; title: string; subtitle: string; kw: string }[] = [
      { key: 'rutin', title: 'CMS: Update Rutin & Event', subtitle: 'Tahun ajaran, semester, jadwal & agenda', kw: 'tahun ajaran semester agenda event jadwal rutin' },
      { key: 'hero', title: 'CMS: Hero & Identitas Sekolah', subtitle: 'Judul utama, banner hero, NPSN, akreditasi', kw: 'hero banner logo judul identitas warna' },
      { key: 'sambutan', title: 'CMS: Sambutan & Visi-Misi', subtitle: 'Profil Kepala Sekolah, majelis guru & misi', kw: 'sambutan kepsek visi misi majelis guru' },
      { key: 'pengumuman', title: 'CMS: Pengumuman & Surat Resmi', subtitle: 'Terbitkan, edit, urutkan & lampiran PDF', kw: 'pengumuman surat edaran lampiran pdf' },
      { key: 'galeri', title: 'CMS: Galeri & Pustaka Media', subtitle: 'Edit foto galeri & kelola aset terpusat', kw: 'galeri foto gambar media pustaka' },
      { key: 'seksi', title: 'CMS: Tata Letak & Urutan Seksi', subtitle: 'Naik/turunkan urutan & tampil/sembunyi blok', kw: 'seksi layout urutan susunan beranda' },
      { key: 'spmb', title: 'CMS: SPMB & Kontak Sekolah', subtitle: 'Mode SPMB, Disdik, SIBI, WA & Peta', kw: 'spmb kontak whatsapp email maps sibi buku digital' },
      { key: 'riwayat', title: 'CMS: Riwayat Versi (Undo/Restore)', subtitle: 'Lihat snapshot & pulihkan pengaturan lama', kw: 'riwayat versi undo restore backup rollback' },
    ];
    for (const s of cmsShortcuts) {
      staticItems.push({
        id: `cms-${s.key}`,
        group: 'CMS Studio',
        title: s.title,
        subtitle: s.subtitle,
        keywords: s.kw,
        action: { type: 'tab', tab: 'cms', cmsTab: s.key },
      });
    }
    staticItems.push({
      id: 'act-preview',
      group: 'Aksi Cepat',
      title: 'Pratinjau Portal (Desktop / Mobile)',
      subtitle: 'Tinjau hasil draf CMS langsung sebelum tayang',
      keywords: 'preview pratinjau desktop mobile live',
      action: { type: 'cms_preview' },
    });
    staticItems.push({
      id: 'nav-teachers',
      group: 'Navigasi',
      title: 'Direktori Guru & Staf',
      subtitle: `${teachers.length} profil pendidik & impor Excel`,
      keywords: 'guru staf nip direktori pendidik impor excel',
      action: { type: 'tab', tab: 'teachers' },
    });
  }

  if (can(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU'])) {
    staticItems.push({
      id: 'nav-spmb',
      group: 'Navigasi',
      title: 'Verifikasi SPMB',
      subtitle: `${spmbRegistrations.length} pendaftar · Ekspor Dapodik Excel`,
      keywords: 'spmb ppdb verifikasi dapodik excel pendaftar',
      action: { type: 'tab', tab: 'spmb' },
    });
    staticItems.push({
      id: 'nav-push',
      group: 'Navigasi',
      title: 'Notifikasi Push',
      subtitle: 'Kirim siaran pengumuman ke perangkat warga sekolah',
      keywords: 'push notifikasi siaran broadcast',
      action: { type: 'tab', tab: 'push' },
    });
  }

  if (can(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'GURU_BK'])) {
    staticItems.push({
      id: 'nav-complaints',
      group: 'Navigasi',
      title: 'Pengaduan & Aspirasi',
      subtitle: `${complaints.length} tiket laporan masyarakat`,
      keywords: 'pengaduan aspirasi tiket laporan',
      action: { type: 'tab', tab: 'complaints' },
    });
    staticItems.push({
      id: 'nav-discipline',
      group: 'Navigasi',
      title: 'Poin Pelanggaran & BK',
      subtitle: 'Catatan kedisiplinan, pembinaan & impor Excel',
      keywords: 'pelanggaran poin bk disiplin pembinaan impor excel',
      action: { type: 'tab', tab: 'discipline' },
    });
    staticItems.push({
      id: 'nav-siakad',
      group: 'Navigasi',
      title: 'SIAKAD Siswa, Nilai & Jadwal',
      subtitle: `${students.length} siswa tercatat · Impor Excel massal`,
      keywords: 'siakad siswa nilai jadwal presensi impor excel',
      action: { type: 'tab', tab: 'siakad' },
    });
  }

  if (can(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'OSIS'])) {
    staticItems.push({
      id: 'nav-mading',
      group: 'Navigasi',
      title: 'Mading OSIS & Kurasi Guru',
      subtitle: 'Draf artikel siswa & persetujuan tayang',
      keywords: 'mading osis berita artikel kurasi',
      action: { type: 'tab', tab: 'mading' },
    });
  }

  if (can(['SUPER_ADMIN', 'BENDAHARA', 'KEPALA_SEKOLAH'])) {
    staticItems.push({
      id: 'nav-finance',
      group: 'Navigasi',
      title: 'Laporan Keuangan BOS & Kas',
      subtitle: 'Pembukuan internal & impor Excel transaksi',
      keywords: 'keuangan bos kas transaksi bendahara impor excel',
      action: { type: 'tab', tab: 'finance' },
    });
  }

  if (can(['SUPER_ADMIN'])) {
    staticItems.push({
      id: 'nav-users',
      group: 'Navigasi',
      title: 'Pengguna & RBAC',
      subtitle: 'Kelola akun staf, guru, bendahara & OSIS',
      keywords: 'pengguna user akun rbac role akses password',
      action: { type: 'tab', tab: 'users' },
    });
  }

  staticItems.push({
    id: 'act-public',
    group: 'Aksi Cepat',
    title: 'Buka Portal Publik',
    subtitle: 'Lihat tampilan situs resmi bagi masyarakat',
    keywords: 'portal publik website beranda keluar',
    action: { type: 'public_home' },
  });

  const q = query.trim().toLowerCase();
  if (!q) {
    return staticItems.slice(0, limit);
  }

  const dataItems: AdminQuickSearchItem[] = [];

  if (can(['SUPER_ADMIN', 'KEPALA_SEKOLAH'])) {
    for (const a of announcements) {
      dataItems.push({
        id: `data-ann-${a.id}`,
        group: 'Data',
        title: a.title,
        subtitle: `Pengumuman · ${a.dateLabel}`,
        keywords: `${a.title} ${a.letterNumber || ''} ${a.content}`,
        action: { type: 'tab', tab: 'cms', cmsTab: 'pengumuman' },
      });
    }
    for (const ev of events) {
      dataItems.push({
        id: `data-ev-${ev.id}`,
        group: 'Data',
        title: ev.title,
        subtitle: `Agenda ${ev.category} · ${ev.startDate}`,
        keywords: `${ev.title} ${ev.category} ${ev.location}`,
        action: { type: 'tab', tab: 'cms', cmsTab: 'rutin' },
      });
    }
    for (const t of teachers) {
      dataItems.push({
        id: `data-tch-${t.id}`,
        group: 'Data',
        title: t.name,
        subtitle: `Guru/Staf · ${t.role}`,
        keywords: `${t.name} ${t.role} ${t.subject} ${t.nip}`,
        action: { type: 'tab', tab: 'teachers' },
      });
    }
  }

  if (can(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'GURU_BK'])) {
    for (const s of students) {
      dataItems.push({
        id: `data-stu-${s.id}`,
        group: 'Data',
        title: s.name,
        subtitle: `Siswa Kelas ${s.classroomName} · NISN ${s.nisn}`,
        keywords: `${s.name} ${s.nisn} ${s.classroomName} ${s.parentName}`,
        action: { type: 'tab', tab: 'siakad' },
      });
    }
    for (const c of complaints) {
      dataItems.push({
        id: `data-cmp-${c.id}`,
        group: 'Data',
        title: `${c.ticketCode} — ${c.subject}`,
        subtitle: `Pengaduan · ${c.status}`,
        keywords: `${c.ticketCode} ${c.subject} ${c.category}`,
        action: { type: 'tab', tab: 'complaints' },
      });
    }
  }

  if (can(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU'])) {
    for (const r of spmbRegistrations) {
      dataItems.push({
        id: `data-spmb-${r.id}`,
        group: 'Data',
        title: r.studentName,
        subtitle: `SPMB ${r.registrationNumber} · ${r.status}`,
        keywords: `${r.studentName} ${r.registrationNumber} ${r.nisn} ${r.originSchool}`,
        action: { type: 'tab', tab: 'spmb' },
      });
    }
  }

  return [...staticItems, ...dataItems]
    .filter((item) => {
      const hay = `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase();
      return hay.includes(q);
    })
    .slice(0, limit);
}
