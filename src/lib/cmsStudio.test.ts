import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SECTION_ORDER,
  buildMediaLibraryAssets,
  computePortalHealthChecks,
  diffSiteSettings,
  moveItemInArray,
  normalizeSectionOrder,
  searchAdminQuickItems,
} from './cmsStudio';
import type { SiteSettings, Teacher, GalleryItem, Announcement, SchoolEvent } from '../types';

function makeSettings(overrides: Partial<SiteSettings> = {}): SiteSettings {
  return {
    schoolName: 'SMP Negeri 8 Bantan',
    npsn: '10400001',
    accreditation: 'B',
    establishedYear: 2012,
    dapodikStudentTotal: 150,
    heroTitle: 'Sekolah',
    heroHighlight: 'Unggul',
    heroSubtitle: 'Subtitle',
    heroImage: '/src/assets/images/hero_smpn8_campus_1796560908416.jpg',
    principalName: 'Budi Santoso, S.Pd',
    principalTitle: 'Kepala Sekolah',
    principalQuote: 'Belajar sepanjang hayat',
    principalMessage: 'Selamat datang',
    principalPhoto: '/src/assets/images/kepsek_bantan_portrait_1796736253818.jpg',
    teachersGroupPhoto: '/src/assets/images/majelis_guru_bantan_1796806627143.jpg',
    vision: 'Visi',
    missions: [{ title: 'Misi 1', description: 'Desk 1' }],
    whatsapp: '628123456789',
    email: 'info@smpn8bantan.sch.id',
    address: 'Jl. Pendidikan, Bantan',
    mapsUrl: 'https://maps.google.com/?q=bantan',
    spmbPortalUrl: 'https://spmb.bengkaliskab.go.id',
    kubukuUrl: 'https://buku.kemendikdasmen.go.id/katalog',
    spmbMode: 'DUAL',
    spmbAcademicYear: '2026/2027',
    activeSemester: 'Ganjil',
    spmbScheduleText: 'Juni 2026',
    accentColor: '#165BD8',
    sections: {
      showAnnouncementBar: true,
      showPrincipal: true,
      showVisionMission: true,
      showHighlights: true,
      showTeachers: true,
      showGallery: true,
      showMading: true,
      showFinancePublic: true,
      showSpmbBanner: true,
    },
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    ...overrides,
  };
}

test('normalizeSectionOrder deduplicates, strips unknown keys, and appends missing defaults', () => {
  const res = normalizeSectionOrder(['showGallery', 'showGallery', 'invalidKey', 'showPrincipal']);
  assert.equal(res[0], 'showGallery');
  assert.equal(res[1], 'showPrincipal');
  assert.equal(res.length, DEFAULT_SECTION_ORDER.length);
  assert.equal(new Set(res).size, DEFAULT_SECTION_ORDER.length);
  assert.deepEqual(normalizeSectionOrder(undefined), DEFAULT_SECTION_ORDER);
});

test('moveItemInArray moves elements safely without mutating input', () => {
  const src = ['a', 'b', 'c'];
  assert.deepEqual(moveItemInArray(src, 1, 'up'), ['b', 'a', 'c']);
  assert.deepEqual(moveItemInArray(src, 0, 'down'), ['b', 'a', 'c']);
  assert.equal(moveItemInArray(src, 0, 'up'), src);
  assert.equal(moveItemInArray(src, 2, 'down'), src);
  assert.deepEqual(src, ['a', 'b', 'c']);
});

test('diffSiteSettings detects hero, section order, and identity changes accurately', () => {
  const prev = makeSettings();
  assert.equal(diffSiteSettings(prev, makeSettings()).changedFields.length, 0);

  const next = makeSettings({
    heroTitle: 'Portal Baru',
    sectionOrder: moveItemInArray(DEFAULT_SECTION_ORDER, 4, 'up'),
  });
  const diff = diffSiteSettings(prev, next);
  assert.ok(diff.changedFields.includes('Hero & Tampilan'));
  assert.ok(diff.changedFields.includes('Urutan Seksi'));
  assert.ok(diff.summary.includes('Perubahan:'));
});

test('computePortalHealthChecks flags missing gallery/contact correctly', () => {
  const checks = computePortalHealthChecks({
    settings: makeSettings({ mapsUrl: '' }),
    announcements: [],
    events: [] as SchoolEvent[],
    gallery: [{ id: 'g1', title: 'A', description: '', category: 'Kegiatan', photo: 'https://x.com/a.jpg', createdAt: '' }],
  });
  assert.equal(checks.find((c) => c.id === 'announcements')?.status, 'warn');
  assert.equal(checks.find((c) => c.id === 'gallery')?.status, 'warn');
  assert.equal(checks.find((c) => c.id === 'contact')?.status, 'warn');
  assert.equal(checks.find((c) => c.id === 'sections')?.status, 'ok');
});

test('buildMediaLibraryAssets deduplicates shared URLs and merges usage tags', () => {
  const sharedUrl = '/src/assets/images/hero_smpn8_campus_1796560908416.jpg';
  const assets = buildMediaLibraryAssets({
    settings: makeSettings({ heroImage: sharedUrl }),
    gallery: [{ id: 'g1', title: 'Gedung Pagi', description: '', category: 'Fasilitas', photo: sharedUrl, createdAt: '' } as GalleryItem],
    teachers: [{ id: 't1', name: 'Guru A', role: 'Guru', subject: 'MTK', badge: '', category: 'mapel', nip: '', showNipPublic: false, education: 'S1', photo: sharedUrl } as Teacher],
  });
  const heroAsset = assets.find((a) => a.url === sharedUrl);
  assert.ok(heroAsset);
  assert.ok(heroAsset!.usages.includes('Hero Beranda'));
  assert.ok(heroAsset!.usages.includes('Galeri: Gedung Pagi'));
  assert.ok(heroAsset!.usages.includes('Guru: Guru A'));
});

test('searchAdminQuickItems strictly enforces RBAC filtering across roles', () => {
  const announcements: Announcement[] = [
    { id: 'a1', title: 'Edaran Ujian', content: 'Jadwal', dateLabel: '1 Jan', isImportant: true, createdAt: '' },
  ];
  const teachers: Teacher[] = [
    { id: 't1', name: 'Rahmat Guru', role: 'Guru', subject: 'IPA', badge: '', category: 'mapel', nip: '123', showNipPublic: true, education: 'S1' },
  ];
  const osisResults = searchAdminQuickItems({
    query: '',
    roles: ['OSIS'],
    announcements,
    events: [],
    teachers,
    students: [],
    spmbRegistrations: [],
    complaints: [],
  });
  assert.ok(osisResults.every((r) => r.group !== 'CMS Studio'));
  assert.ok(!osisResults.some((r) => r.id === 'nav-finance'));
  assert.ok(!osisResults.some((r) => r.id === 'nav-users'));

  const adminResults = searchAdminQuickItems({
    query: 'edaran',
    roles: ['SUPER_ADMIN'],
    announcements,
    events: [],
    teachers,
    students: [],
    spmbRegistrations: [],
    complaints: [],
  });
  assert.ok(adminResults.some((r) => r.id === 'data-ann-a1'));
});
