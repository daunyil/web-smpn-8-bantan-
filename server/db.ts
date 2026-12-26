import fs from 'node:fs';
import path from 'node:path';
import type {
  Announcement,
  AttendanceRecord,
  AuditLog,
  Classroom,
  CmsRevision,
  FinanceTransaction,
  GalleryItem,
  GradeRecord,
  MadingArticle,
  PushNotificationRecord,
  PushSubscriptionRecord,
  ScheduleItem,
  SchoolComplaint,
  SchoolEvent,
  SiteSettings,
  SpmbRegistration,
  StaffRole,
  Student,
  StudentViolation,
  Teacher,
  ViolationType,
} from '../src/types';
import { DEFAULT_SECTION_ORDER } from '../src/lib/cmsStudio';

export interface StaffUserRecord {
  id: string;
  username: string;
  displayName: string;
  roles: StaffRole[];
  passwordHash: string; // empty string only for unclaimed initial super admin
  active: boolean;
  createdAt: string;
}

export interface DatabaseSchema {
  adminClaimed: boolean;
  settings: SiteSettings;
  announcements: Announcement[];
  events: SchoolEvent[];
  teachers: Teacher[];
  gallery: GalleryItem[];
  mading: MadingArticle[];
  spmbRegistrations: SpmbRegistration[];
  classrooms: Classroom[];
  students: Student[];
  schedules: ScheduleItem[];
  attendance: AttendanceRecord[];
  grades: GradeRecord[];
  violationTypes: ViolationType[];
  studentViolations: StudentViolation[];
  financeTransactions: FinanceTransaction[];
  auditLogs: AuditLog[];
  pushNotifications: PushNotificationRecord[];
  pushSubscriptions: PushSubscriptionRecord[];
  staffUsers: StaffUserRecord[];
  complaints: SchoolComplaint[];
  cmsRevisions: CmsRevision[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'smpn8_bantan_db.json');

const HERO_IMG = '/src/assets/images/hero_smpn8_campus_1796560908416.jpg';
const LEGACY_KEPSEK_IMG = '/src/assets/images/kepsek_portrait_1796560923917.jpg';
const KEPSEK_IMG = '/src/assets/images/kepsek_bantan_portrait_1796736253818.jpg';
const CLASS_IMG = '/src/assets/images/classroom_learning_1796560910012.jpg';
const LIB_IMG = '/src/assets/images/library_kubuku_1796560916997.jpg';
const SCOUT_IMG = '/src/assets/images/scouts_activities_1796560913008.jpg';
const MAJELIS_GURU_IMG = '/src/assets/images/majelis_guru_bantan_1796806627143.jpg';
const DEFAULT_MAJELIS_GURU_CAPTION = 'Majelis Guru & Tenaga Kependidikan SMPN 8 Bantan';

function createDefaultComplaints(): SchoolComplaint[] {
  return [
    {
      id: 'cmp-seed-2',
      ticketCode: 'ADU-2026-002',
      category: 'Akademik',
      reporterName: 'Ibu Suryani (Wali Kelas IX-A)',
      reporterRole: 'Orang Tua / Wali',
      reporterContact: '081268401122',
      isAnonymous: false,
      subject: 'Usulan Jadwal Tambahan Bimbingan Matematika Kelas IX',
      message:
        'Mohon pertimbangan Bapak/Ibu Guru agar diadakan sesi latihan soal tambahan Matematika menjelang ujian akhir untuk siswa kelas IX.',
      status: 'BARU',
      adminResponse: '',
      createdAt: '2026-12-03T07:30:00Z',
      updatedAt: '2026-12-03T07:30:00Z',
    },
    {
      id: 'cmp-seed-1',
      ticketCode: 'ADU-2026-001',
      category: 'Sarana & Prasarana',
      reporterName: 'Pelapor Anonim',
      reporterRole: 'Orang Tua / Wali',
      isAnonymous: true,
      subject: 'Perbaikan Keran Air Wudhu Musholla Sekolah',
      message:
        'Dua keran air di tempat wudhu musholla sekolah menetes cukup deras saat jam istirahat. Mohon dicek agar air bersih tetap hemat.',
      status: 'SELESAI',
      adminResponse:
        'Terima kasih atas laporannya. Petugas sarana prasarana sekolah telah mengganti 2 keran air wudhu yang bocor pada 2 Desember 2026 dan saluran kini berfungsi normal.',
      respondedBy: 'Operator & Super Admin SMPN 8 Bantan',
      respondedAt: '2026-12-02T10:15:00Z',
      createdAt: '2026-12-01T08:45:00Z',
      updatedAt: '2026-12-02T10:15:00Z',
    },
  ];
}

function createDefaultSchoolEvents(academicYear = '2026/2027'): SchoolEvent[] {
  return [
    {
      id: 'evt-pas-ganjil',
      title: `Penilaian Akhir Semester (PAS) Ganjil ${academicYear}`,
      category: 'Akademik',
      startDate: '2026-12-08',
      endDate: '2026-12-14',
      location: 'Ruang Kelas VII – IX SMPN 8 Bantan',
      description: 'Ujian sumatif akhir semester ganjil seluruh mata pelajaran. Siswa hadir pukul 07:15 WIB membawa kartu ujian.',
      isPinned: true,
      isAnnual: true,
      academicYear,
      createdAt: '2026-11-15T08:00:00Z',
    },
    {
      id: 'evt-rapor-ganjil',
      title: `Pembagian Rapor Semester Ganjil ${academicYear}`,
      category: 'Akademik',
      startDate: '2026-12-19',
      location: 'Ruang Kelas Masing-Masing (Wali Kelas)',
      description: 'Pengambilan rapor oleh orang tua/wali murid sekaligus konsultasi perkembangan belajar dan kedisiplinan siswa.',
      isPinned: true,
      isAnnual: true,
      academicYear,
      createdAt: '2026-11-20T08:00:00Z',
    },
    {
      id: 'evt-spmb-gel1',
      title: `Pra-Pendaftaran SPMB Gelombang I Tahun Ajaran ${academicYear}`,
      category: 'SPMB',
      startDate: '2026-06-01',
      endDate: '2026-06-25',
      location: 'Portal SPMB Online & Sekretariat SMPN 8 Bantan',
      description: 'Penerimaan berkas calon peserta didik baru lulusan SD/MI di Desa Muntai dan Kecamatan Bantan.',
      isPinned: true,
      isAnnual: true,
      academicYear,
      createdAt: '2026-05-10T08:00:00Z',
    },
    {
      id: 'evt-mpls',
      title: `Masa Pengenalan Lingkungan Sekolah (MPLS) ${academicYear}`,
      category: 'Kesiswaan',
      startDate: '2026-07-13',
      endDate: '2026-07-15',
      location: 'Halaman & Aula SMPN 8 Bantan',
      description: 'Pengenalan budaya belajar, tata tertib, perpustakaan digital Kubuku, dan ekstrakurikuler untuk siswa baru kelas VII.',
      isPinned: false,
      isAnnual: true,
      academicYear,
      createdAt: '2026-06-20T08:00:00Z',
    },
    {
      id: 'evt-hut-ri',
      title: 'Upacara HUT RI & Pentas Seni Budaya Melayu Pesisir',
      category: 'Hari Besar',
      startDate: '2026-08-17',
      location: 'Lapangan Utama SMPN 8 Bantan, Desa Muntai',
      description: 'Upacara bendera kemerdekaan dilanjutkan perlombaan antar kelas dan penampilan seni budaya Melayu oleh siswa OSIS.',
      isPinned: false,
      isAnnual: true,
      academicYear,
      createdAt: '2026-07-28T08:00:00Z',
    },
  ];
}

function createInitialSeed(): DatabaseSchema {
  const classrooms: Classroom[] = [
    {
      id: 'cls-7a',
      name: 'VII-A',
      gradeLevel: 'VII',
      homeroomTeacherId: 'tch-7',
      homeroomTeacherName: 'Rina Marlina, S.Pd.I',
      academicYear: '2026/2027',
    },
    {
      id: 'cls-7b',
      name: 'VII-B',
      gradeLevel: 'VII',
      homeroomTeacherId: 'tch-9',
      homeroomTeacherName: 'Syahrial, S.Pd',
      academicYear: '2026/2027',
    },
    {
      id: 'cls-8a',
      name: 'VIII-A',
      gradeLevel: 'VIII',
      homeroomTeacherId: 'tch-5',
      homeroomTeacherName: 'Dewi Sartika, S.Pd',
      academicYear: '2026/2027',
    },
    {
      id: 'cls-9a',
      name: 'IX-A',
      gradeLevel: 'IX',
      homeroomTeacherId: 'tch-1',
      homeroomTeacherName: 'Siti Rahmah, S.Pd',
      academicYear: '2026/2027',
    },
  ];

  const teachers: Teacher[] = [
    {
      id: 'tch-0',
      name: 'M. Tabri, M.Pd',
      role: 'Kepala Sekolah',
      subject: 'Manajemen Pendidikan',
      badge: 'Kepala Sekolah',
      category: 'staf',
      nip: '197405121999031004',
      showNipPublic: true,
      education: 'S2 Pendidikan',
    },
    {
      id: 'tch-1',
      name: 'Siti Rahmah, S.Pd',
      role: 'Guru Bahasa Indonesia · Wali Kelas IX-A',
      subject: 'Bahasa Indonesia',
      badge: 'Wali Kelas',
      category: 'wali',
      nip: '198203142008012011',
      showNipPublic: true,
      education: 'S1 Pendidikan Bahasa Indonesia',
    },
    {
      id: 'tch-2',
      name: 'Ahmad Fauzi, S.Pd',
      role: 'Guru Matematika · Wakil Bidang Kurikulum',
      subject: 'Matematika',
      badge: 'Guru Mapel',
      category: 'mapel',
      nip: '198508212010011009',
      showNipPublic: true,
      education: 'S1 Pendidikan Matematika',
    },
    {
      id: 'tch-3',
      name: 'Nurul Hidayah, S.Pd',
      role: 'Guru IPA · Pembina OSIS & Gate Mading',
      subject: 'Ilmu Pengetahuan Alam',
      badge: 'Pembina OSIS',
      category: 'staf',
      nip: '198911032014022003',
      showNipPublic: false,
      education: 'S1 Pendidikan IPA',
    },
    {
      id: 'tch-4',
      name: 'Hendra Gunawan, S.Pd',
      role: 'Guru PJOK · Pembina Pramuka',
      subject: 'PJOK',
      badge: 'Pembina',
      category: 'staf',
      nip: '198704192012121002',
      showNipPublic: false,
      education: 'S1 Pendidikan Jasmani',
    },
    {
      id: 'tch-5',
      name: 'Dewi Sartika, S.Pd',
      role: 'Guru Bahasa Inggris · Wali Kelas VIII-A',
      subject: 'Bahasa Inggris',
      badge: 'Wali Kelas',
      category: 'wali',
      nip: '199002282015032005',
      showNipPublic: true,
      education: 'S1 Pendidikan Bahasa Inggris',
    },
    {
      id: 'tch-6',
      name: 'Rizky Pratama, S.Kom',
      role: 'Guru Informatika · Operator Dapodik',
      subject: 'Informatika',
      badge: 'Guru Mapel',
      category: 'mapel',
      nip: '199306102019031007',
      showNipPublic: false,
      education: 'S1 Ilmu Komputer',
    },
    {
      id: 'tch-7',
      name: 'Rina Marlina, S.Pd.I',
      role: 'Guru PAI & Budi Pekerti · Wali Kelas VII-A',
      subject: 'Pendidikan Agama Islam',
      badge: 'Wali Kelas',
      category: 'wali',
      nip: '198610152011012008',
      showNipPublic: true,
      education: 'S1 Pendidikan Agama Islam',
    },
    {
      id: 'tch-8',
      name: 'Budi Santoso, S.E',
      role: 'Bendahara BOS & Kepala Tata Usaha',
      subject: 'Administrasi & Keuangan',
      badge: 'Tata Usaha',
      category: 'staf',
      nip: '198109042009021001',
      showNipPublic: false,
      education: 'S1 Ekonomi Manajemen',
    },
    {
      id: 'tch-9',
      name: 'Syahrial, S.Pd',
      role: 'Guru IPS & Budaya Melayu · Wali Kelas VII-B',
      subject: 'Ilmu Pengetahuan Sosial',
      badge: 'Wali Kelas',
      category: 'wali',
      nip: '198807122014031006',
      showNipPublic: true,
      education: 'S1 Pendidikan IPS',
    },
    {
      id: 'tch-10',
      name: 'Lestari Wulandari, S.Pd',
      role: 'Guru Bimbingan Konseling (BK) & Kesiswaan',
      subject: 'Bimbingan Konseling',
      badge: 'Guru Mapel',
      category: 'mapel',
      nip: '199201192018022004',
      showNipPublic: false,
      education: 'S1 Bimbingan Konseling',
    },
    {
      id: 'tch-11',
      name: 'Zulkifli, S.Pd',
      role: 'Guru PPKn & Seni Budaya Melayu Riau',
      subject: 'PPKn & Seni Budaya',
      badge: 'Guru Mapel',
      category: 'mapel',
      nip: '198412272010011012',
      showNipPublic: true,
      education: 'S1 Pendidikan Kewarganegaraan',
    },
  ];

  const students: Student[] = [
    {
      id: 'stu-1',
      nisn: '0118001001',
      name: 'Muhammad Alif Pratama',
      birthDate: '2012-04-15',
      gender: 'L',
      classroomId: 'cls-9a',
      classroomName: 'IX-A',
      parentName: 'Bapak Hasanuddin',
      parentPhone: '081276112201',
    },
    {
      id: 'stu-2',
      nisn: '0118001002',
      name: 'Siti Aisyah Ramadhani',
      birthDate: '2012-08-21',
      gender: 'P',
      classroomId: 'cls-9a',
      classroomName: 'IX-A',
      parentName: 'Ibu Rohana',
      parentPhone: '081276112202',
    },
    {
      id: 'stu-3',
      nisn: '0118001003',
      name: 'Fajar Ramadhan',
      birthDate: '2012-01-11',
      gender: 'L',
      classroomId: 'cls-9a',
      classroomName: 'IX-A',
      parentName: 'Bapak Suryadi',
      parentPhone: '081276112203',
    },
    {
      id: 'stu-4',
      nisn: '0118001004',
      name: 'Putri Melati Sari',
      birthDate: '2012-09-03',
      gender: 'P',
      classroomId: 'cls-9a',
      classroomName: 'IX-A',
      parentName: 'Ibu Mariam',
      parentPhone: '081276112204',
    },
    {
      id: 'stu-5',
      nisn: '0128002001',
      name: 'Nur Aisyah Putri',
      birthDate: '2013-07-22',
      gender: 'P',
      classroomId: 'cls-8a',
      classroomName: 'VIII-A',
      parentName: 'Bapak Ismail',
      parentPhone: '081276112205',
    },
    {
      id: 'stu-6',
      nisn: '0128002002',
      name: 'Rafi Akbar Saputra',
      birthDate: '2013-03-19',
      gender: 'L',
      classroomId: 'cls-8a',
      classroomName: 'VIII-A',
      parentName: 'Bapak Darwis',
      parentPhone: '081276112206',
    },
    {
      id: 'stu-7',
      nisn: '0128002003',
      name: 'Intan Permata',
      birthDate: '2013-11-08',
      gender: 'P',
      classroomId: 'cls-8a',
      classroomName: 'VIII-A',
      parentName: 'Ibu Khadijah',
      parentPhone: '081276112207',
    },
    {
      id: 'stu-8',
      nisn: '0128002004',
      name: 'Dimas Kurniawan',
      birthDate: '2013-05-27',
      gender: 'L',
      classroomId: 'cls-8a',
      classroomName: 'VIII-A',
      parentName: 'Bapak Herman',
      parentPhone: '081276112208',
    },
    {
      id: 'stu-9',
      nisn: '0138003001',
      name: 'Zahra Nabila',
      birthDate: '2014-02-14',
      gender: 'P',
      classroomId: 'cls-7a',
      classroomName: 'VII-A',
      parentName: 'Ibu Halimah',
      parentPhone: '081276112209',
    },
    {
      id: 'stu-10',
      nisn: '0138003002',
      name: 'Ilham Syahputra',
      birthDate: '2014-06-30',
      gender: 'L',
      classroomId: 'cls-7a',
      classroomName: 'VII-A',
      parentName: 'Bapak Ruslan',
      parentPhone: '081276112210',
    },
    {
      id: 'stu-11',
      nisn: '0138003003',
      name: 'Nadia Azzahra',
      birthDate: '2014-10-12',
      gender: 'P',
      classroomId: 'cls-7b',
      classroomName: 'VII-B',
      parentName: 'Ibu Fatimah',
      parentPhone: '081276112211',
    },
    {
      id: 'stu-12',
      nisn: '0138003004',
      name: 'Bagas Prakoso',
      birthDate: '2014-04-05',
      gender: 'L',
      classroomId: 'cls-7b',
      classroomName: 'VII-B',
      parentName: 'Bapak Wahyu',
      parentPhone: '081276112212',
    },
  ];

  const schedules: ScheduleItem[] = [
    { id: 'sch-1', classroomId: 'cls-9a', day: 'Senin', timeSlot: '07:30 - 09:00', subject: 'Matematika', teacherName: 'Ahmad Fauzi, S.Pd' },
    { id: 'sch-2', classroomId: 'cls-9a', day: 'Senin', timeSlot: '09:15 - 10:45', subject: 'Bahasa Indonesia', teacherName: 'Siti Rahmah, S.Pd' },
    { id: 'sch-3', classroomId: 'cls-9a', day: 'Selasa', timeSlot: '07:30 - 09:00', subject: 'Ilmu Pengetahuan Alam', teacherName: 'Nurul Hidayah, S.Pd' },
    { id: 'sch-4', classroomId: 'cls-9a', day: 'Selasa', timeSlot: '09:15 - 10:45', subject: 'Bahasa Inggris', teacherName: 'Dewi Sartika, S.Pd' },
    { id: 'sch-5', classroomId: 'cls-9a', day: 'Rabu', timeSlot: '07:30 - 09:00', subject: 'Informatika', teacherName: 'Rizky Pratama, S.Kom' },
    { id: 'sch-6', classroomId: 'cls-9a', day: 'Kamis', timeSlot: '07:30 - 09:00', subject: 'Pendidikan Agama Islam', teacherName: 'Rina Marlina, S.Pd.I' },
    { id: 'sch-7', classroomId: 'cls-9a', day: 'Jumat', timeSlot: '07:30 - 09:00', subject: 'PJOK', teacherName: 'Hendra Gunawan, S.Pd' },
    { id: 'sch-8', classroomId: 'cls-9a', day: 'Sabtu', timeSlot: '07:30 - 09:30', subject: 'Seni Budaya Melayu & Pramuka', teacherName: 'Zulkifli, S.Pd' },
    { id: 'sch-9', classroomId: 'cls-8a', day: 'Senin', timeSlot: '07:30 - 09:00', subject: 'Bahasa Inggris', teacherName: 'Dewi Sartika, S.Pd' },
    { id: 'sch-10', classroomId: 'cls-8a', day: 'Selasa', timeSlot: '07:30 - 09:00', subject: 'Matematika', teacherName: 'Ahmad Fauzi, S.Pd' },
    { id: 'sch-11', classroomId: 'cls-8a', day: 'Rabu', timeSlot: '07:30 - 09:00', subject: 'Ilmu Pengetahuan Alam', teacherName: 'Nurul Hidayah, S.Pd' },
    { id: 'sch-12', classroomId: 'cls-7a', day: 'Senin', timeSlot: '07:30 - 09:00', subject: 'Pendidikan Agama Islam', teacherName: 'Rina Marlina, S.Pd.I' },
    { id: 'sch-13', classroomId: 'cls-7a', day: 'Selasa', timeSlot: '07:30 - 09:00', subject: 'Ilmu Pengetahuan Sosial', teacherName: 'Syahrial, S.Pd' },
    { id: 'sch-14', classroomId: 'cls-7b', day: 'Senin', timeSlot: '07:30 - 09:00', subject: 'Ilmu Pengetahuan Sosial', teacherName: 'Syahrial, S.Pd' },
  ];

  const attendance: AttendanceRecord[] = [
    { id: 'att-1', studentId: 'stu-1', classroomId: 'cls-9a', date: '2026-12-01', status: 'HADIR', recordedBy: 'Siti Rahmah, S.Pd' },
    { id: 'att-2', studentId: 'stu-1', classroomId: 'cls-9a', date: '2026-12-02', status: 'HADIR', recordedBy: 'Siti Rahmah, S.Pd' },
    { id: 'att-3', studentId: 'stu-1', classroomId: 'cls-9a', date: '2026-12-03', status: 'HADIR', recordedBy: 'Siti Rahmah, S.Pd' },
    { id: 'att-4', studentId: 'stu-1', classroomId: 'cls-9a', date: '2026-12-04', status: 'IZIN', note: 'Acara keluarga di Bengkalis', recordedBy: 'Siti Rahmah, S.Pd' },
    { id: 'att-5', studentId: 'stu-1', classroomId: 'cls-9a', date: '2026-12-05', status: 'HADIR', recordedBy: 'Siti Rahmah, S.Pd' },
    { id: 'att-6', studentId: 'stu-2', classroomId: 'cls-9a', date: '2026-12-05', status: 'HADIR', recordedBy: 'Siti Rahmah, S.Pd' },
    { id: 'att-7', studentId: 'stu-3', classroomId: 'cls-9a', date: '2026-12-05', status: 'SAKIT', note: 'Demam ringan', recordedBy: 'Siti Rahmah, S.Pd' },
    { id: 'att-8', studentId: 'stu-4', classroomId: 'cls-9a', date: '2026-12-05', status: 'HADIR', recordedBy: 'Siti Rahmah, S.Pd' },
    { id: 'att-9', studentId: 'stu-5', classroomId: 'cls-8a', date: '2026-12-05', status: 'HADIR', recordedBy: 'Dewi Sartika, S.Pd' },
    { id: 'att-10', studentId: 'stu-6', classroomId: 'cls-8a', date: '2026-12-05', status: 'HADIR', recordedBy: 'Dewi Sartika, S.Pd' },
    { id: 'att-11', studentId: 'stu-7', classroomId: 'cls-8a', date: '2026-12-05', status: 'HADIR', recordedBy: 'Dewi Sartika, S.Pd' },
    { id: 'att-12', studentId: 'stu-8', classroomId: 'cls-8a', date: '2026-12-05', status: 'ALFA', note: 'Belum ada keterangan', recordedBy: 'Dewi Sartika, S.Pd' },
    { id: 'att-13', studentId: 'stu-9', classroomId: 'cls-7a', date: '2026-12-05', status: 'HADIR', recordedBy: 'Rina Marlina, S.Pd.I' },
    { id: 'att-14', studentId: 'stu-10', classroomId: 'cls-7a', date: '2026-12-05', status: 'HADIR', recordedBy: 'Rina Marlina, S.Pd.I' },
    { id: 'att-15', studentId: 'stu-11', classroomId: 'cls-7b', date: '2026-12-05', status: 'HADIR', recordedBy: 'Syahrial, S.Pd' },
    { id: 'att-16', studentId: 'stu-12', classroomId: 'cls-7b', date: '2026-12-05', status: 'HADIR', recordedBy: 'Syahrial, S.Pd' },
  ];

  const grades: GradeRecord[] = [
    { id: 'grd-1', studentId: 'stu-1', subject: 'Matematika', semester: 'Ganjil 2026/2027', formative: 84, summative: 88, finalScore: 86, predicate: 'B', updatedAt: '2026-12-04' },
    { id: 'grd-2', studentId: 'stu-1', subject: 'Bahasa Indonesia', semester: 'Ganjil 2026/2027', formative: 90, summative: 92, finalScore: 91, predicate: 'A', updatedAt: '2026-12-04' },
    { id: 'grd-3', studentId: 'stu-1', subject: 'Ilmu Pengetahuan Alam', semester: 'Ganjil 2026/2027', formative: 82, summative: 86, finalScore: 84, predicate: 'B', updatedAt: '2026-12-04' },
    { id: 'grd-4', studentId: 'stu-1', subject: 'Bahasa Inggris', semester: 'Ganjil 2026/2027', formative: 88, summative: 90, finalScore: 89, predicate: 'A', updatedAt: '2026-12-04' },
    { id: 'grd-5', studentId: 'stu-1', subject: 'Informatika', semester: 'Ganjil 2026/2027', formative: 92, summative: 94, finalScore: 93, predicate: 'A', updatedAt: '2026-12-04' },
    { id: 'grd-6', studentId: 'stu-1', subject: 'Pendidikan Agama Islam', semester: 'Ganjil 2026/2027', formative: 89, summative: 91, finalScore: 90, predicate: 'A', updatedAt: '2026-12-04' },
    { id: 'grd-7', studentId: 'stu-5', subject: 'Matematika', semester: 'Ganjil 2026/2027', formative: 86, summative: 89, finalScore: 88, predicate: 'A', updatedAt: '2026-12-04' },
    { id: 'grd-8', studentId: 'stu-5', subject: 'Bahasa Inggris', semester: 'Ganjil 2026/2027', formative: 91, summative: 93, finalScore: 92, predicate: 'A', updatedAt: '2026-12-04' },
    { id: 'grd-9', studentId: 'stu-5', subject: 'Ilmu Pengetahuan Alam', semester: 'Ganjil 2026/2027', formative: 85, summative: 87, finalScore: 86, predicate: 'B', updatedAt: '2026-12-04' },
  ];

  const violationTypes: ViolationType[] = [
    { id: 'vt-1', code: 'TT-01', label: 'Terlambat hadir apel pagi > 15 menit', severity: 'RINGAN', points: 5 },
    { id: 'vt-2', code: 'TT-02', label: 'Atribut seragam / dasi / topi tidak lengkap', severity: 'RINGAN', points: 5 },
    { id: 'vt-3', code: 'TT-03', label: 'Tidak membawa buku tugas / melalaikan piket', severity: 'RINGAN', points: 10 },
    { id: 'vt-4', code: 'TT-04', label: 'Meninggalkan jam pelajaran tanpa izin guru', severity: 'SEDANG', points: 20 },
    { id: 'vt-5', code: 'TT-05', label: 'Menggunakan ponsel saat KBM tanpa instruksi', severity: 'SEDANG', points: 15 },
    { id: 'vt-6', code: 'TT-06', label: 'Perkelahian atau perundungan di lingkungan sekolah', severity: 'BERAT', points: 50 },
    { id: 'vt-7', code: 'TT-07', label: 'Merusak fasilitas inventaris sekolah dengan sengaja', severity: 'BERAT', points: 35 },
  ];

  const studentViolations: StudentViolation[] = [
    {
      id: 'sv-1',
      studentId: 'stu-1',
      studentName: 'Muhammad Alif Pratama',
      classroomName: 'IX-A',
      violationTypeId: 'vt-1',
      violationLabel: 'Terlambat hadir apel pagi > 15 menit',
      severity: 'RINGAN',
      points: 5,
      date: '2026-11-18',
      chronology: 'Hadir pukul 07:35 WIB karena hujan deras di jalan Parit Tengah.',
      followUpAction: 'Teguran lisan edukatif oleh guru piket dan komitmen datang lebih awal.',
      recordedBy: 'Lestari Wulandari, S.Pd',
      createdAt: '2026-11-18T08:00:00Z',
    },
    {
      id: 'sv-2',
      studentId: 'stu-8',
      studentName: 'Dimas Kurniawan',
      classroomName: 'VIII-A',
      violationTypeId: 'vt-4',
      violationLabel: 'Meninggalkan jam pelajaran tanpa izin guru',
      severity: 'SEDANG',
      points: 20,
      date: '2026-11-26',
      chronology: 'Berada di kantin saat jam pelajaran keempat berlangsung.',
      followUpAction: 'Bimbingan konseling individu bersama Wali Kelas VIII-A.',
      recordedBy: 'Lestari Wulandari, S.Pd',
      createdAt: '2026-11-26T11:30:00Z',
    },
    {
      id: 'sv-3',
      studentId: 'stu-8',
      studentName: 'Dimas Kurniawan',
      classroomName: 'VIII-A',
      violationTypeId: 'vt-2',
      violationLabel: 'Atribut seragam / dasi / topi tidak lengkap',
      severity: 'RINGAN',
      points: 5,
      date: '2026-12-02',
      chronology: 'Tidak mengenakan dasi biru saat upacara hari Senin.',
      followUpAction: 'Pengingat lisan dan surat pemberitahuan pembinaan wali kelas (25 poin).',
      recordedBy: 'Dewi Sartika, S.Pd',
      createdAt: '2026-12-02T07:50:00Z',
    },
  ];

  const mading: MadingArticle[] = [
    {
      id: 'mad-1',
      title: 'Regu Pramuka SMPN 8 Bantan Raih Penghargaan di Perkemahan Kecamatan',
      category: 'Prestasi',
      excerpt: 'Kekompakan dan disiplin siswa membuahkan hasil membanggakan dalam ajang perkemahan tingkat Kecamatan Bantan tahun ini.',
      body: 'Regu Pramuka penggalang putra dan putri SMPN 8 Bantan berhasil menorehkan prestasi membanggakan dalam ajang Perkemahan Tingkat Kecamatan Bantan tahun 2026.\n\nBerkat latihan rutin yang didampingi oleh pembina Pramuka Bapak Hendra Gunawan, S.Pd, para siswa tampil unggul pada cabang lomba pionering, sandi morse, dan pentas seni budaya Melayu.\n\nKepala Sekolah Bapak M. Tabri, M.Pd menyampaikan apresiasi setinggi-tingginya kepada seluruh siswa serta dukungan orang tua yang senantiasa memotivasi pengembangan karakter di luar kelas.',
      authorStudentName: 'Siti Aisyah Ramadhani',
      authorClass: 'IX-A (Redaksi OSIS)',
      submittedByUserId: 'usr-osis',
      photo: SCOUT_IMG,
      status: 'PUBLISHED',
      approvedByName: 'Nurul Hidayah, S.Pd',
      approvedAt: '2026-12-02T10:15:00Z',
      createdAt: '2026-12-02T08:00:00Z',
      updatedAt: '2026-12-02T10:15:00Z',
      reviews: [
        {
          id: 'rev-1',
          reviewerName: 'Nurul Hidayah, S.Pd',
          action: 'APPROVED',
          note: 'Bahasa rapi, foto kegiatan jelas dan sesuai etika sekolah. Disetujui untuk tayang.',
          timestamp: '2026-12-02T10:15:00Z',
        },
      ],
    },
    {
      id: 'mad-2',
      title: 'Optimalisasi Perpustakaan Digital Kubuku untuk Budaya Baca Siswa',
      category: 'Literasi',
      excerpt: 'Siswa kini dapat meminjam dan membaca ratusan koleksi e-book pelajaran serta fiksi edukatif kapan saja melalui ponsel.',
      body: 'Sebagai bagian dari penguatan literasi sekolah, SMPN 8 Bantan terus mendorong pemanfaatan aplikasi Perpustakaan Digital SMPN 8 Bantan berbasis Kubuku yang tersedia di Google Play.\n\nMelalui aplikasi ini, seluruh 83 peserta didik dapat meminjam dan membaca ratusan koleksi buku pelajaran, ensiklopedia sains, hingga bacaan fiksi edukatif langsung dari ponsel masing-masing.\n\nProgram 15 menit membaca sebelum jam pelajaran pertama juga rutin dijalankan bersama wali kelas untuk menumbuhkan minat baca sejak dini.',
      authorStudentName: 'Nur Aisyah Putri',
      authorClass: 'VIII-A (Tim Literasi OSIS)',
      submittedByUserId: 'usr-osis',
      photo: LIB_IMG,
      status: 'PUBLISHED',
      approvedByName: 'Nurul Hidayah, S.Pd',
      approvedAt: '2026-11-25T09:30:00Z',
      createdAt: '2026-11-24T14:20:00Z',
      updatedAt: '2026-11-25T09:30:00Z',
      reviews: [
        {
          id: 'rev-2',
          reviewerName: 'Nurul Hidayah, S.Pd',
          action: 'APPROVED',
          note: 'Informasi literasi sangat bermanfaat untuk siswa dan orang tua.',
          timestamp: '2026-11-25T09:30:00Z',
        },
      ],
    },
    {
      id: 'mad-3',
      title: 'Pembelajaran Aktif & Diskusi Kelompok Menjelang PAS Ganjil',
      category: 'Kegiatan',
      excerpt: 'Suasana belajar kolaboratif di ruang kelas SMPN 8 Bantan yang hangat membantu siswa memahami konsep pelajaran dengan lebih mudah.',
      body: 'Menjelang Penilaian Akhir Semester (PAS) Ganjil yang dimulai pada 8 Desember 2026, para guru mata pelajaran mengintensifkan sesi diskusi kelompok dan latihan soal kontekstual di empat rombongan belajar.\n\nDengan rasio kelas yang kondusif, setiap siswa mendapatkan pendampingan personal untuk menuntaskan materi Matematika, IPA, Bahasa Indonesia, dan Bahasa Inggris.\n\nOrang tua juga diimbau memantau jadwal belajar anak melalui portal Cek Nilai & Kehadiran Anak di website resmi sekolah.',
      authorStudentName: 'Muhammad Alif Pratama',
      authorClass: 'IX-A (Ketua OSIS)',
      submittedByUserId: 'usr-osis',
      photo: CLASS_IMG,
      status: 'PUBLISHED',
      approvedByName: 'Siti Rahmah, S.Pd',
      approvedAt: '2026-11-28T11:00:00Z',
      createdAt: '2026-11-27T15:00:00Z',
      updatedAt: '2026-11-28T11:00:00Z',
      reviews: [
        {
          id: 'rev-3',
          reviewerName: 'Siti Rahmah, S.Pd',
          action: 'APPROVED',
          note: 'Liputan informatif dan memotivasi persiapan PAS.',
          timestamp: '2026-11-28T11:00:00Z',
        },
      ],
    },
    {
      id: 'mad-4',
      title: 'Puisi Pesisir Bantan: Layar Ilmu di Pagi Desa Muntai',
      category: 'Karya Sastra',
      excerpt: 'Karya puisi siswa kelas VIII-A yang terinspirasi dari lambang perahu layar dan mercusuar SMPN 8 Bantan.',
      body: 'Di tepi selat yang tenang pagi menyapa,\nLayar kuning terkembang menjemput cahaya,\nMercusuar merah tegak menjaga arah,\nDi ruang kelas kami melangkah tanpa lelah.\n\nWahai guru pelita di Desa Muntai,\nTuntun langkah kami menuju pantai cita,\nDengan akhlak mulia dan ilmu yang damai,\nUntuk Bantan, Bengkalis, dan Indonesia tercinta.',
      authorStudentName: 'Intan Permata',
      authorClass: 'VIII-A (Seksi Seni OSIS)',
      submittedByUserId: 'usr-osis',
      photo: HERO_IMG,
      status: 'PENDING_REVIEW',
      createdAt: '2026-12-05T13:10:00Z',
      updatedAt: '2026-12-05T13:15:00Z',
      reviews: [
        {
          id: 'rev-4',
          reviewerName: 'Redaksi OSIS',
          action: 'SUBMITTED',
          note: 'Diajukan kepada Ibu Pembina OSIS untuk kurasi tayangan mading edisi Desember.',
          timestamp: '2026-12-05T13:15:00Z',
        },
      ],
    },
  ];

  const spmbRegistrations: SpmbRegistration[] = [
    {
      id: 'spmb-1',
      registrationNumber: 'SPMB-2026-0001',
      studentName: 'Aulia Rahmadhani',
      nisn: '0148009101',
      nik: '1403025205140001',
      kkNumber: '1403021004110008',
      birthPlace: 'Bengkalis',
      birthDate: '2014-05-12',
      gender: 'P',
      religion: 'Islam',
      birthOrder: 2,
      siblingsCount: 2,
      originSchool: 'SDN 14 Bantan (Desa Muntai)',
      originSchoolNpsn: '10400814',
      parentName: 'Khairul Anwar',
      parentPhone: '081371220011',
      address: 'Jl. Parit Tengah Dusun Tengah',
      rt: '02',
      rw: '01',
      village: 'Desa Muntai',
      district: 'Bantan',
      postalCode: '28763',
      residenceType: 'Bersama Orang Tua',
      transportMode: 'Sepeda',
      distanceToSchoolKm: 1.2,
      travelTimeMinutes: 8,
      heightCm: 147,
      weightKg: 38,
      fatherName: 'Khairul Anwar',
      fatherBirthYear: '1981',
      fatherEducation: 'SMA / Sederajat',
      fatherOccupation: 'Nelayan',
      fatherIncome: 'Rp 1.000.000 – Rp 1.999.999',
      motherName: 'Nurhayati',
      motherBirthYear: '1984',
      motherEducation: 'SMA / Sederajat',
      motherOccupation: 'Ibu Rumah Tangga / Tidak Bekerja',
      motherIncome: 'Tidak Berpenghasilan',
      pathway: 'Zonasi',
      documents: [
        { kind: 'KK', fileName: 'KK_Aulia_Rahmadhani.pdf', sizeBytes: 420_000, mimeType: 'application/pdf' },
        { kind: 'AKTA', fileName: 'Akta_Aulia.jpg', sizeBytes: 310_000, mimeType: 'image/jpeg' },
        { kind: 'SKL', fileName: 'Rapor_SDN14_Aulia.pdf', sizeBytes: 512_000, mimeType: 'application/pdf' },
      ],
      status: 'DISETUJUI',
      reviewNote: 'Seluruh berkas domisili Desa Muntai valid dan memenuhi syarat jalur Zonasi.',
      createdAt: '2026-12-01T09:10:00Z',
      updatedAt: '2026-12-02T10:00:00Z',
    },
    {
      id: 'spmb-2',
      registrationNumber: 'SPMB-2026-0002',
      studentName: 'Muhammad Farhan',
      nisn: '0148009102',
      nik: '1403021908140002',
      kkNumber: '1403021506120003',
      birthPlace: 'Bantan',
      birthDate: '2014-08-19',
      gender: 'L',
      religion: 'Islam',
      birthOrder: 1,
      siblingsCount: 1,
      originSchool: 'SDN 15 Bantan',
      originSchoolNpsn: '10400815',
      parentName: 'Zulkifli',
      parentPhone: '081371220022',
      address: 'Jl. Utama Dusun Muntai Barat',
      rt: '01',
      rw: '02',
      village: 'Desa Muntai Barat',
      district: 'Bantan',
      postalCode: '28763',
      residenceType: 'Bersama Orang Tua',
      transportMode: 'Sepeda Motor / Antar Jemput',
      distanceToSchoolKm: 2.4,
      travelTimeMinutes: 12,
      heightCm: 151,
      weightKg: 42,
      fatherName: 'Zulkifli',
      fatherBirthYear: '1983',
      fatherEducation: 'S1',
      fatherOccupation: 'Pedagang / Wiraswasta',
      fatherIncome: 'Rp 2.000.000 – Rp 4.999.999',
      motherName: 'Suryati',
      motherBirthYear: '1986',
      motherEducation: 'SMA / Sederajat',
      motherOccupation: 'Ibu Rumah Tangga / Tidak Bekerja',
      motherIncome: 'Tidak Berpenghasilan',
      pathway: 'Prestasi',
      documents: [
        { kind: 'KK', fileName: 'KK_Farhan.pdf', sizeBytes: 390_000, mimeType: 'application/pdf' },
        { kind: 'SKL', fileName: 'Piagam_O2SN_Farhan.pdf', sizeBytes: 680_000, mimeType: 'application/pdf' },
      ],
      status: 'MENUNGGU_VERIFIKASI',
      reviewNote: 'Berkas telah diterima panitia, menunggu verifikasi fisik dokumen.',
      createdAt: '2026-12-04T11:30:00Z',
      updatedAt: '2026-12-04T11:30:00Z',
    },
    {
      id: 'spmb-3',
      registrationNumber: 'SPMB-2026-0003',
      studentName: 'Salma Azzahra',
      nisn: '0148009103',
      nik: '1403026203140003',
      kkNumber: '1403022201100005',
      birthPlace: 'Bengkalis',
      birthDate: '2014-03-22',
      gender: 'P',
      religion: 'Islam',
      birthOrder: 3,
      siblingsCount: 3,
      kpsPkhKipNumber: 'KIP-14030200891',
      originSchool: 'MIN 2 Bengkalis',
      originSchoolNpsn: '60704302',
      parentName: 'Junaidi',
      parentPhone: '081371220033',
      address: 'Jl. Utama Dusun Muntai Timur',
      rt: '03',
      rw: '02',
      village: 'Desa Muntai',
      district: 'Bantan',
      postalCode: '28763',
      residenceType: 'Bersama Orang Tua',
      transportMode: 'Jalan Kaki',
      distanceToSchoolKm: 0.8,
      travelTimeMinutes: 10,
      heightCm: 145,
      weightKg: 37,
      fatherName: 'Junaidi',
      fatherBirthYear: '1978',
      fatherEducation: 'SMP / Sederajat',
      fatherOccupation: 'Petani',
      fatherIncome: 'Rp 500.000 – Rp 999.999',
      motherName: 'Mardiah',
      motherBirthYear: '1981',
      motherEducation: 'SD / Sederajat',
      motherOccupation: 'Ibu Rumah Tangga / Tidak Bekerja',
      motherIncome: 'Tidak Berpenghasilan',
      pathway: 'Afirmasi',
      documents: [
        { kind: 'KK', fileName: 'KK_Salma.jpg', sizeBytes: 450_000, mimeType: 'image/jpeg' },
      ],
      status: 'REVISI_BERKAS',
      reviewNote: 'Mohon melampirkan scan kartu KIP/PKH atau surat keterangan afirmasi yang terbaca jelas.',
      createdAt: '2026-12-03T13:05:00Z',
      updatedAt: '2026-12-04T08:40:00Z',
    },
  ];

  const financeTransactions: FinanceTransaction[] = [
    {
      id: 'fin-1',
      date: '2026-02-12',
      quarter: 'TW 1',
      fiscalYear: 2026,
      type: 'PEMASUKAN',
      category: 'Dana BOS Reguler',
      description: 'Pencairan Dana BOS Reguler Tahap I (83 Peserta Didik)',
      amount: 46_480_000,
      receiptCode: 'SP2D-BOS-2026-01',
      createdBy: 'Budi Santoso, S.E',
      createdAt: '2026-02-12T09:00:00Z',
    },
    {
      id: 'fin-2',
      date: '2026-03-08',
      quarter: 'TW 1',
      fiscalYear: 2026,
      type: 'PENGELUARAN',
      category: 'Pengembangan Perpustakaan & Literasi',
      description: 'Perpanjangan Lisensi Perpustakaan Digital Kubuku & Buku Teks Kurikulum',
      amount: 11_200_000,
      receiptCode: 'KW-BOS-2026-014',
      createdBy: 'Budi Santoso, S.E',
      createdAt: '2026-03-08T10:15:00Z',
    },
    {
      id: 'fin-3',
      date: '2026-03-22',
      quarter: 'TW 1',
      fiscalYear: 2026,
      type: 'PENGELUARAN',
      category: 'Operasional & Daya Jasa',
      description: 'Listrik, Layanan Internet Sekolah, dan ATK Administrasi Triwulan I',
      amount: 8_450_000,
      receiptCode: 'KW-BOS-2026-021',
      createdBy: 'Budi Santoso, S.E',
      createdAt: '2026-03-22T14:00:00Z',
    },
    {
      id: 'fin-4',
      date: '2026-05-15',
      quarter: 'TW 2',
      fiscalYear: 2026,
      type: 'PENGELUARAN',
      category: 'Sarana & Prasarana',
      description: 'Pemeliharaan Ruang Kelas, Pengecatan Koridor, dan Kebersihan Halaman',
      amount: 12_800_000,
      receiptCode: 'KW-BOS-2026-033',
      createdBy: 'Budi Santoso, S.E',
      createdAt: '2026-05-15T11:30:00Z',
    },
    {
      id: 'fin-5',
      date: '2026-06-10',
      quarter: 'TW 2',
      fiscalYear: 2026,
      type: 'PENGELUARAN',
      category: 'Kegiatan Pembelajaran & Ekstrakurikuler',
      description: 'Dukungan Ekstrakurikuler Pramuka, OSIS, dan Penilaian Akhir Tahun',
      amount: 7_900_000,
      receiptCode: 'KW-BOS-2026-041',
      createdBy: 'Budi Santoso, S.E',
      createdAt: '2026-06-10T09:45:00Z',
    },
    {
      id: 'fin-6',
      date: '2026-08-18',
      quarter: 'TW 3',
      fiscalYear: 2026,
      type: 'PEMASUKAN',
      category: 'Dana BOS Reguler',
      description: 'Pencairan Dana BOS Reguler Tahap II Tahun Anggaran 2026',
      amount: 46_480_000,
      receiptCode: 'SP2D-BOS-2026-02',
      createdBy: 'Budi Santoso, S.E',
      createdAt: '2026-08-18T08:30:00Z',
    },
    {
      id: 'fin-7',
      date: '2026-09-25',
      quarter: 'TW 3',
      fiscalYear: 2026,
      type: 'PENGELUARAN',
      category: 'Sarana & Prasarana',
      description: 'Perawatan Perangkat Komputer Lab & Proyektor Pembelajaran',
      amount: 14_350_000,
      receiptCode: 'KW-BOS-2026-058',
      createdBy: 'Budi Santoso, S.E',
      createdAt: '2026-09-25T13:20:00Z',
    },
    {
      id: 'fin-8',
      date: '2026-11-14',
      quarter: 'TW 4',
      fiscalYear: 2026,
      type: 'PENGELUARAN',
      category: 'Kegiatan Pembelajaran & Ekstrakurikuler',
      description: 'Pelaksanaan PAS Ganjil, Kontingen Perkemahan Bantan, dan Hari Guru',
      amount: 9_600_000,
      receiptCode: 'KW-BOS-2026-072',
      createdBy: 'Budi Santoso, S.E',
      createdAt: '2026-11-14T15:10:00Z',
    },
    {
      id: 'fin-9',
      date: '2026-12-01',
      quarter: 'TW 4',
      fiscalYear: 2026,
      type: 'PENGELUARAN',
      category: 'Operasional & Daya Jasa',
      description: 'Operasional Sekolah, Internet, dan Persiapan Layanan SPMB 2026/2027',
      amount: 6_750_000,
      receiptCode: 'KW-BOS-2026-079',
      createdBy: 'Budi Santoso, S.E',
      createdAt: '2026-12-01T10:00:00Z',
    },
  ];

  const pushNotifications: PushNotificationRecord[] = [
    {
      id: 'push-1',
      title: 'Jadwal Penilaian Akhir Semester (PAS) Ganjil 2026/2027',
      message: 'PAS Ganjil dimulai Senin, 8 Desember 2026 pukul 07:30 WIB. Mohon orang tua memastikan siswa hadir tepat waktu dan membawa kartu ujian.',
      segment: 'SEMUA',
      triggerType: 'MANUAL',
      sentBy: 'M. Tabri, M.Pd',
      sentAt: '2026-12-04T07:30:00Z',
      deliveredCount: 74,
    },
    {
      id: 'push-2',
      title: 'Pra-Pendaftaran SPMB 2026/2027 Telah Dibuka',
      message: 'Calon peserta didik baru di Desa Muntai dan Kecamatan Bantan kini dapat mengisi formulir pra-pendaftaran mandiri melalui portal resmi SMPN 8 Bantan.',
      segment: 'ORANG_TUA',
      triggerType: 'MANUAL',
      sentBy: 'Rizky Pratama, S.Kom',
      sentAt: '2026-12-01T09:00:00Z',
      deliveredCount: 68,
    },
    {
      id: 'push-3',
      title: 'Catatan Pembinaan Kedisiplinan Siswa',
      message: 'Terdapat pembaruan catatan poin kedisiplinan untuk Dimas Kurniawan (VIII-A). Silakan periksa detail di menu Cek Nilai & Kehadiran Anak.',
      segment: 'ORANG_TUA',
      triggerType: 'AUTO_VIOLATION',
      targetStudentId: 'stu-8',
      sentBy: 'Sistem Kesiswaan',
      sentAt: '2026-12-02T07:55:00Z',
      deliveredCount: 1,
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 'aud-1',
      actorName: 'Budi Santoso, S.E',
      actorRoles: ['BENDAHARA'],
      module: 'Keuangan',
      action: 'TAMBAH_TRANSAKSI',
      detail: 'Mencatat pengeluaran Operasional Sekolah TW 4 sebesar Rp6.750.000 (KW-BOS-2026-079).',
      timestamp: '2026-12-01T10:00:00Z',
    },
    {
      id: 'aud-2',
      actorName: 'Nurul Hidayah, S.Pd',
      actorRoles: ['ADMIN_GURU'],
      module: 'Mading OSIS',
      action: 'APPROVE_MADING',
      detail: 'Menyetujui dan menayangkan artikel "Regu Pramuka SMPN 8 Bantan Raih Penghargaan".',
      timestamp: '2026-12-02T10:15:00Z',
    },
    {
      id: 'aud-3',
      actorName: 'Rizky Pratama, S.Kom',
      actorRoles: ['SUPER_ADMIN'],
      module: 'SPMB',
      action: 'VERIFIKASI_SPMB',
      detail: 'Menyetujui berkas pendaftaran SPMB-2026-0001 atas nama Aulia Rahmadhani (Jalur Zonasi).',
      timestamp: '2026-12-02T10:00:00Z',
    },
  ];

  const staffUsers: StaffUserRecord[] = [
    {
      id: 'usr-admin',
      username: 'admin',
      displayName: 'Operator & Super Admin SMPN 8 Bantan',
      roles: ['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'BENDAHARA', 'ADMIN_GURU', 'GURU_BK', 'OSIS'],
      passwordHash: '', // Claimed on first run or overridden via process.env.ADMIN_PASSCODE
      active: true,
      createdAt: '2026-12-01T00:00:00Z',
    },
  ];

  return {
    adminClaimed: false,
    settings: {
      schoolName: 'SMPN 8 Bantan',
      npsn: '10496657',
      accreditation: 'Akreditasi B',
      establishedYear: 2010,
      dapodikStudentTotal: 83,
      heroTitle: 'Membangun Generasi',
      heroHighlight: 'Cerdas, Berkarakter & Siap Masa Depan',
      heroSubtitle:
        'Berdiri di Desa Muntai, Kecamatan Bantan, SMPN 8 Bantan menghadirkan lingkungan belajar asri, pendidik berdedikasi, dan literasi digital untuk membimbing potensi setiap siswa.',
      heroImage: HERO_IMG,
      principalName: 'M. Tabri, M.Pd',
      principalTitle: 'Kepala Sekolah SMPN 8 Bantan',
      principalQuote:
        'Pendidikan terbaik tumbuh dari sinergi hangat antara guru yang menginspirasi, orang tua yang peduli, dan ruang belajar yang memerdekakan potensi setiap anak.',
      principalMessage:
        'Assalamu’alaikum Warahmatullahi Wabarakatuh. Selamat datang di portal resmi SMPN 8 Bantan. Kehadiran sistem informasi terpadu ini merupakan wujud komitmen kami dalam menghadirkan keterbukaan informasi sekolah, transparansi anggaran, kemudahan orang tua memantau nilai dan kedisiplinan anak, serta ruang kreativitas mading digital OSIS yang terkurasi guru.',
      principalPhoto: KEPSEK_IMG,
      teachersGroupPhoto: MAJELIS_GURU_IMG,
      teachersGroupCaption: DEFAULT_MAJELIS_GURU_CAPTION,
      vision:
        'Terwujudnya peserta didik yang beriman, berakhlak mulia, unggul dalam prestasi, berwawasan lingkungan, serta cakap literasi digital.',
      missions: [
        {
          title: 'Karakter & Budi Pekerti',
          description:
            'Menanamkan nilai keimanan, kedisiplinan, dan santun budaya Melayu pesisir dalam setiap aktivitas keseharian sekolah.',
        },
        {
          title: 'Pembelajaran Bermakna',
          description:
            'Menerapkan metode belajar aktif, kolaboratif, dan pendampingan personal sesuai minat serta bakat peserta didik.',
        },
        {
          title: 'Literasi & Adaptasi Digital',
          description:
            'Mendorong kebiasaan membaca melalui perpustakaan digital Kubuku dan pemanfaatan teknologi informasi secara bijak.',
        },
        {
          title: 'Sinergi Orang Tua & Transparansi',
          description:
            'Menjaga komunikasi terbuka bersama wali murid melalui portal akademik ramah pengguna dan transparansi tata kelola sekolah.',
        },
      ],
      whatsapp: '628127695890',
      email: 'smpn8bantan@gmail.com',
      address: 'Jl. Parit Tengah, Desa Muntai, Kec. Bantan, Kab. Bengkalis, Prov. Riau 28763',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=SMPN+8+Bantan+Desa+Muntai+Bengkalis',
      spmbPortalUrl: 'https://spmb.bengkaliskab.go.id/ppdb_disdik/kelulusan_ppdb',
      kubukuUrl: 'https://play.google.com/store/search?q=SMPN+8+BANTAN+Kubuku&c=apps',
      spmbMode: 'DUAL',
      spmbAcademicYear: '2026/2027',
      activeSemester: 'Ganjil',
      spmbScheduleText: 'Gelombang I: 1 Juni – 25 Juni 2026 · Pengumuman: 30 Juni 2026 · Daftar Ulang: 1 – 4 Juli 2026',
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
    },
    announcements: [
      {
        id: 'ann-1',
        title: 'Penilaian Akhir Semester (PAS) Ganjil Tahun Ajaran 2026/2027',
        content:
          'Diberitahukan kepada seluruh orang tua/wali murid dan peserta didik kelas VII, VIII, dan IX SMPN 8 Bantan bahwa pelaksanaan Penilaian Akhir Semester (PAS) Ganjil dimulai pada hari Selasa, 8 Desember 2026.\n\nSeluruh siswa wajib hadir pukul 07.15 WIB dengan mengenakan seragam lengkap sesuai jadwal hari, membawa kartu peserta ujian, serta alat tulis mandiri. Mohon dukungan Bapak/Ibu orang tua untuk mendampingi jam belajar putra-putri di rumah.',
        dateLabel: '4 Des 2026',
        isImportant: true,
        letterNumber: '421.3/048/SMPN8-BTN/XII/2026',
        letterUrgency: 'Penting',
        recipient: 'Orang Tua / Wali Murid & Peserta Didik Kelas VII–IX SMPN 8 Bantan',
        createdAt: '2026-12-04T07:00:00Z',
      },
      {
        id: 'ann-2',
        title: 'Pembukaan Pra-Pendaftaran SPMB Tahun Ajaran 2026/2027',
        content:
          'Dengan hormat, kami informasikan bahwa pra-pendaftaran Sistem Penerimaan Murid Baru (SPMB) SMPN 8 Bantan Tahun Ajaran 2026/2027 telah dibuka bagi lulusan SD/MI di Desa Muntai dan Kecamatan Bantan.\n\nPendaftaran dapat dilakukan secara daring melalui menu SPMB Online pada portal resmi sekolah dengan menyiapkan Kartu Keluarga, Akta Kelahiran, dan SKL/Rapor SD/MI. Panitia SPMB juga melayani konsultasi langsung di ruang Tata Usaha pada hari kerja pukul 08.00–13.00 WIB.',
        dateLabel: '1 Des 2026',
        isImportant: true,
        letterNumber: '421.3/042/SMPN8-BTN/XII/2026',
        letterUrgency: 'Penting',
        recipient: 'Calon Peserta Didik Baru & Orang Tua Lulusan SD/MI Desa Muntai dan Sekitarnya',
        createdAt: '2026-12-01T08:00:00Z',
      },
    ],
    events: createDefaultSchoolEvents('2026/2027'),
    teachers,
    gallery: [
      {
        id: 'gal-1',
        title: 'Gedung & Halaman Utama Sekolah',
        description: 'Suasana pagi yang asri, bersih, dan tertata di lingkungan SMPN 8 Bantan, Desa Muntai.',
        category: 'Lingkungan',
        photo: HERO_IMG,
        createdAt: '2026-11-10T08:00:00Z',
      },
      {
        id: 'gal-2',
        title: 'Kegiatan Belajar Mengajar Aktif',
        description: 'Diskusi interaktif di ruang kelas dengan pendampingan personal oleh guru mata pelajaran.',
        category: 'Pembelajaran',
        photo: CLASS_IMG,
        createdAt: '2026-11-15T08:00:00Z',
      },
      {
        id: 'gal-3',
        title: 'Perpustakaan & Pojok Literasi Kubuku',
        description: 'Menumbuhkan budaya baca melalui buku cetak dan koleksi e-book perpustakaan digital sekolah.',
        category: 'Literasi',
        photo: LIB_IMG,
        createdAt: '2026-11-20T08:00:00Z',
      },
      {
        id: 'gal-4',
        title: 'Ekstrakurikuler Pramuka & Kepemimpinan OSIS',
        description: 'Latihan pionering, kemandirian, kedisiplinan, dan kerja sama tim di halaman sekolah.',
        category: 'Ekstrakurikuler',
        photo: SCOUT_IMG,
        createdAt: '2026-11-28T08:00:00Z',
      },
    ],
    mading,
    spmbRegistrations,
    classrooms,
    students,
    schedules,
    attendance,
    grades,
    violationTypes,
    studentViolations,
    financeTransactions,
    auditLogs,
    pushNotifications,
    pushSubscriptions: [
      {
        id: 'sub-seed-1',
        deviceLabel: 'Chrome Android · Orang Tua Kelas IX-A',
        segment: 'ORANG_TUA',
        studentNisn: '0118001001',
        subscribedAt: '2026-11-20T08:00:00Z',
      },
    ],
    staffUsers,
    complaints: createDefaultComplaints(),
    cmsRevisions: [],
  };
}

let dbCache: DatabaseSchema | null = null;

export function loadDb(): DatabaseSchema {
  if (dbCache) return dbCache;
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as DatabaseSchema;
      let migrated = false;
      if (parsed.settings?.principalPhoto === LEGACY_KEPSEK_IMG) {
        parsed.settings.principalPhoto = KEPSEK_IMG;
        migrated = true;
      }
      if (parsed.settings && !parsed.settings.teachersGroupPhoto) {
        parsed.settings.teachersGroupPhoto = MAJELIS_GURU_IMG;
        migrated = true;
      }
      if (parsed.settings && !parsed.settings.teachersGroupCaption) {
        parsed.settings.teachersGroupCaption = DEFAULT_MAJELIS_GURU_CAPTION;
        migrated = true;
      }
      if (parsed.settings && !parsed.settings.activeSemester) {
        parsed.settings.activeSemester = 'Ganjil';
        migrated = true;
      }
      if (!Array.isArray(parsed.events)) {
        parsed.events = createDefaultSchoolEvents(parsed.settings?.spmbAcademicYear || '2026/2027');
        migrated = true;
      }
      if (!Array.isArray(parsed.complaints)) {
        parsed.complaints = createDefaultComplaints();
        migrated = true;
      }
      if (!Array.isArray(parsed.cmsRevisions)) {
        parsed.cmsRevisions = [];
        migrated = true;
      }
      if (parsed.settings && !Array.isArray(parsed.settings.sectionOrder)) {
        parsed.settings.sectionOrder = [...DEFAULT_SECTION_ORDER];
        migrated = true;
      }
      if (Array.isArray(parsed.spmbRegistrations)) {
        const needsDapodikBackfill = parsed.spmbRegistrations.some(
          (r) => (r.id === 'spmb-1' || r.id === 'spmb-2' || r.id === 'spmb-3') && !r.nik
        );
        if (needsDapodikBackfill) {
          const seedMap = new Map(
            createInitialSeed().spmbRegistrations.map((s) => [s.id, s])
          );
          parsed.spmbRegistrations = parsed.spmbRegistrations.map((existing) => {
            const seed = seedMap.get(existing.id);
            if (!seed || existing.nik) return existing;
            return {
              ...seed,
              ...existing,
              nik: seed.nik,
              kkNumber: seed.kkNumber,
              birthPlace: seed.birthPlace,
              religion: seed.religion,
              birthOrder: seed.birthOrder,
              siblingsCount: seed.siblingsCount,
              kpsPkhKipNumber: seed.kpsPkhKipNumber,
              originSchoolNpsn: seed.originSchoolNpsn,
              address: seed.address,
              rt: seed.rt,
              rw: seed.rw,
              village: seed.village,
              district: seed.district,
              postalCode: seed.postalCode,
              residenceType: seed.residenceType,
              transportMode: seed.transportMode,
              distanceToSchoolKm: seed.distanceToSchoolKm,
              travelTimeMinutes: seed.travelTimeMinutes,
              heightCm: seed.heightCm,
              weightKg: seed.weightKg,
              fatherName: seed.fatherName,
              fatherBirthYear: seed.fatherBirthYear,
              fatherEducation: seed.fatherEducation,
              fatherOccupation: seed.fatherOccupation,
              fatherIncome: seed.fatherIncome,
              motherName: seed.motherName,
              motherBirthYear: seed.motherBirthYear,
              motherEducation: seed.motherEducation,
              motherOccupation: seed.motherOccupation,
              motherIncome: seed.motherIncome,
            };
          });
          migrated = true;
        }
      }
      if (Array.isArray(parsed.announcements)) {
        const needsLetterBackfill = parsed.announcements.some(
          (a) => (a.id === 'ann-1' || a.id === 'ann-2') && !a.letterNumber
        );
        if (needsLetterBackfill) {
          const seedAnnMap = new Map(createInitialSeed().announcements.map((s) => [s.id, s]));
          parsed.announcements = parsed.announcements.map((existing) => {
            const seed = seedAnnMap.get(existing.id);
            if (!seed || existing.letterNumber) return existing;
            return {
              ...existing,
              letterNumber: seed.letterNumber,
              letterUrgency: seed.letterUrgency,
              recipient: seed.recipient,
            };
          });
          migrated = true;
        }
      }
      if (migrated) {
        saveDb(parsed);
      } else {
        dbCache = parsed;
      }
      return dbCache!;
    }
  } catch (err) {
    console.error('Gagal membaca database lokal, menggunakan data awal:', err);
  }
  dbCache = createInitialSeed();
  saveDb(dbCache);
  return dbCache;
}

export function saveDb(db: DatabaseSchema): void {
  dbCache = db;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function appendAuditLog(
  db: DatabaseSchema,
  entry: Omit<AuditLog, 'id' | 'timestamp'>
): void {
  db.auditLogs.unshift({
    ...entry,
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  });
  if (db.auditLogs.length > 150) {
    db.auditLogs = db.auditLogs.slice(0, 150);
  }
}

const ANNOUNCEMENT_UPLOAD_DIR = path.join(DATA_DIR, 'uploads', 'announcements');
const SAFE_STORAGE_NAME_RE = /^[a-zA-Z0-9._-]+$/;

export function getAnnouncementAttachmentPath(storageName?: string): string | null {
  if (!storageName || !SAFE_STORAGE_NAME_RE.test(storageName) || storageName.includes('..')) {
    return null;
  }
  return path.join(ANNOUNCEMENT_UPLOAD_DIR, storageName);
}

export function saveAnnouncementAttachmentFile(storageName: string, bytes: Uint8Array): string {
  const targetPath = getAnnouncementAttachmentPath(storageName);
  if (!targetPath) {
    throw new Error('Nama file penyimpanan lampiran tidak valid.');
  }
  if (!fs.existsSync(ANNOUNCEMENT_UPLOAD_DIR)) {
    fs.mkdirSync(ANNOUNCEMENT_UPLOAD_DIR, { recursive: true });
  }
  const tmpPath = `${targetPath}.tmp`;
  fs.writeFileSync(tmpPath, bytes);
  fs.renameSync(tmpPath, targetPath);
  return targetPath;
}

export function deleteAnnouncementAttachmentFile(storageName?: string): void {
  const targetPath = getAnnouncementAttachmentPath(storageName);
  if (!targetPath) return;
  try {
    if (fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
  } catch (err) {
    console.error('Gagal menghapus file lampiran pengumuman lama:', err);
  }
}

