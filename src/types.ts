export type StaffRole =
  | 'SUPER_ADMIN'
  | 'KEPALA_SEKOLAH'
  | 'BENDAHARA'
  | 'ADMIN_GURU'
  | 'GURU_BK'
  | 'OSIS';

export type SpmbMode = 'DUAL' | 'INTEGRASI_DAERAH' | 'MANDIRI';
export type SpmbPathway = 'Zonasi' | 'Afirmasi' | 'Prestasi' | 'Perpindahan Orang Tua';
export type SpmbStatus = 'MENUNGGU_VERIFIKASI' | 'DISETUJUI' | 'REVISI_BERKAS';

export type MadingStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'REVISION_NEEDED'
  | 'PUBLISHED'
  | 'ARCHIVED';

export type MadingCategory =
  | 'Prestasi'
  | 'Literasi'
  | 'Kegiatan'
  | 'Opini'
  | 'Karya Sastra'
  | 'Poster Digital';

export type TeacherCategory = 'mapel' | 'wali' | 'staf';
export type ViolationSeverity = 'RINGAN' | 'SEDANG' | 'BERAT';
export type AttendanceStatus = 'HADIR' | 'SAKIT' | 'IZIN' | 'ALFA';
export type FinanceType = 'PEMASUKAN' | 'PENGELUARAN';
export type PushSegment = 'SEMUA' | 'ORANG_TUA' | 'GURU' | 'OSIS' | 'KELAS_VII' | 'KELAS_VIII' | 'KELAS_IX';
export type AcademicSemester = 'Ganjil' | 'Genap';
export type SchoolEventCategory = 'Akademik' | 'SPMB' | 'Kesiswaan' | 'Hari Besar' | 'Rapat';

export type LandingSectionKey =
  | 'showPrincipal'
  | 'showVisionMission'
  | 'showHighlights'
  | 'showTeachers'
  | 'showGallery'
  | 'showMading'
  | 'showFinancePublic'
  | 'showSpmbBanner';

export interface SiteSettings {
  schoolName: string;
  npsn: string;
  accreditation: string;
  establishedYear: number;
  dapodikStudentTotal: number;
  heroTitle: string;
  heroHighlight: string;
  heroSubtitle: string;
  heroImage: string;
  principalName: string;
  principalTitle: string;
  principalQuote: string;
  principalMessage: string;
  principalPhoto: string;
  teachersGroupPhoto: string;
  teachersGroupCaption?: string;
  vision: string;
  missions: { title: string; description: string }[];
  whatsapp: string;
  email: string;
  address: string;
  mapsUrl: string;
  spmbPortalUrl: string;
  kubukuUrl: string;
  spmbMode: SpmbMode;
  spmbAcademicYear: string;
  activeSemester: AcademicSemester;
  spmbScheduleText: string;
  accentColor: string;
  sections: {
    showAnnouncementBar: boolean;
    showPrincipal: boolean;
    showVisionMission: boolean;
    showHighlights: boolean;
    showTeachers: boolean;
    showGallery: boolean;
    showMading: boolean;
    showFinancePublic: boolean;
    showSpmbBanner: boolean;
  };
  sectionOrder?: LandingSectionKey[];
}

export type AnnouncementUrgency = 'Biasa' | 'Penting' | 'Segera';

export interface AnnouncementAttachment {
  fileName: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  sizeBytes: number;
  /** Server-only filename inside data/uploads/announcements (stripped from public/client payloads). */
  storageName?: string;
  /** Computed download URL served by GET /api/public/announcements/:id/attachment. */
  downloadUrl?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  dateLabel: string;
  isImportant: boolean;
  letterNumber?: string;
  letterUrgency?: AnnouncementUrgency;
  recipient?: string;
  attachment?: AnnouncementAttachment;
  createdAt: string;
}

export interface SchoolEvent {
  id: string;
  title: string;
  category: SchoolEventCategory;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  location: string;
  description: string;
  isPinned: boolean;
  isAnnual: boolean;
  academicYear: string;
  createdAt: string;
}

export interface Teacher {
  id: string;
  name: string;
  role: string;
  subject: string;
  badge: string;
  category: TeacherCategory;
  nip: string;
  showNipPublic: boolean;
  education: string;
  photo?: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  description: string;
  category: string;
  photo: string;
  createdAt: string;
}

export interface MadingReviewEntry {
  id: string;
  reviewerName: string;
  action: 'SUBMITTED' | 'APPROVED' | 'REVISION_REQUESTED' | 'ARCHIVED';
  note: string;
  timestamp: string;
}

export interface MadingArticle {
  id: string;
  title: string;
  category: MadingCategory;
  excerpt: string;
  body: string;
  authorStudentName: string;
  authorClass: string;
  submittedByUserId: string;
  photo: string;
  status: MadingStatus;
  revisionNote?: string;
  approvedByName?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
  reviews: MadingReviewEntry[];
}

export type SpmbDocumentKind = 'KK' | 'AKTA' | 'SKL' | 'PAS_FOTO';

export interface SpmbDocumentMeta {
  kind: SpmbDocumentKind;
  fileName: string;
  sizeBytes: number;
  mimeType: string;
  previewDataUrl?: string;
}

export type DapodikReligion =
  | 'Islam'
  | 'Kristen Protestan'
  | 'Katolik'
  | 'Hindu'
  | 'Buddha'
  | 'Khonghucu';

export type DapodikResidenceType =
  | 'Bersama Orang Tua'
  | 'Wali'
  | 'Kos'
  | 'Asrama'
  | 'Panti Asuhan'
  | 'Lainnya';

export type DapodikTransportMode =
  | 'Jalan Kaki'
  | 'Sepeda'
  | 'Sepeda Motor / Antar Jemput'
  | 'Angkutan Umum'
  | 'Perahu / Sampan'
  | 'Lainnya';

export type DapodikEducationLevel =
  | 'Tidak Sekolah'
  | 'SD / Sederajat'
  | 'SMP / Sederajat'
  | 'SMA / Sederajat'
  | 'D1–D3'
  | 'S1'
  | 'S2 / S3';

export type DapodikIncomeBracket =
  | 'Tidak Berpenghasilan'
  | 'Kurang dari Rp 500.000'
  | 'Rp 500.000 – Rp 999.999'
  | 'Rp 1.000.000 – Rp 1.999.999'
  | 'Rp 2.000.000 – Rp 4.999.999'
  | 'Rp 5.000.000 – Rp 20.000.000'
  | 'Lebih dari Rp 20.000.000';

export interface SpmbRegistration {
  id: string;
  registrationNumber: string;
  studentName: string;
  nisn: string;
  nik?: string; // 16-digit NIK Calon Peserta Didik (Wajib Dapodik)
  kkNumber?: string; // 16-digit Nomor Kartu Keluarga (Wajib Dapodik)
  birthPlace?: string; // Tempat Lahir sesuai Akta
  birthDate: string;
  gender: 'L' | 'P';
  religion?: DapodikReligion;
  birthOrder?: number; // Anak ke-berapa sesuai KK
  siblingsCount?: number; // Jumlah saudara kandung
  birthCertRegNo?: string; // Nomor Registrasi Akta Lahir (opsional)
  kpsPkhKipNumber?: string; // Nomor KIP / PKH / KKS (opsional)
  originSchool: string;
  originSchoolNpsn?: string; // NPSN SD/MI Asal (8 digit, opsional)
  parentName: string; // Nama kontak utama orang tua/wali (sinkron dengan Ayah/Ibu)
  parentPhone: string;
  address: string;
  rt?: string;
  rw?: string;
  village?: string; // Desa / Kelurahan
  district?: string; // Kecamatan
  postalCode?: string; // Kode Pos (5 digit)
  residenceType?: DapodikResidenceType;
  transportMode?: DapodikTransportMode;
  distanceToSchoolKm?: number;
  travelTimeMinutes?: number;
  heightCm?: number; // Data periodik Dapodik: Tinggi badan (cm)
  weightKg?: number; // Data periodik Dapodik: Berat badan (kg)
  fatherName?: string;
  fatherNik?: string;
  fatherBirthYear?: string;
  fatherEducation?: DapodikEducationLevel;
  fatherOccupation?: string;
  fatherIncome?: DapodikIncomeBracket;
  motherName?: string; // Wajib validasi VervalPD / Dapodik
  motherNik?: string;
  motherBirthYear?: string;
  motherEducation?: DapodikEducationLevel;
  motherOccupation?: string;
  motherIncome?: DapodikIncomeBracket;
  guardianName?: string;
  pathway: SpmbPathway;
  documents: SpmbDocumentMeta[];
  status: SpmbStatus;
  reviewNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface Classroom {
  id: string;
  name: string;
  gradeLevel: 'VII' | 'VIII' | 'IX';
  homeroomTeacherId: string;
  homeroomTeacherName: string;
  academicYear: string;
}

export interface Student {
  id: string;
  nisn: string;
  name: string;
  birthDate: string; // YYYY-MM-DD
  gender: 'L' | 'P';
  classroomId: string;
  classroomName: string;
  parentName: string;
  parentPhone: string;
}

export interface ScheduleItem {
  id: string;
  classroomId: string;
  day: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';
  timeSlot: string;
  subject: string;
  teacherName: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  classroomId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  note?: string;
  recordedBy: string;
}

export interface GradeRecord {
  id: string;
  studentId: string;
  subject: string;
  semester: string;
  formative: number;
  summative: number;
  finalScore: number;
  predicate: 'A' | 'B' | 'C' | 'D';
  updatedAt: string;
}

export interface ViolationType {
  id: string;
  code: string;
  label: string;
  severity: ViolationSeverity;
  points: number;
}

export interface StudentViolation {
  id: string;
  studentId: string;
  studentName: string;
  classroomName: string;
  violationTypeId: string;
  violationLabel: string;
  severity: ViolationSeverity;
  points: number; // positive for violation, negative for coaching/merit reduction
  date: string;
  chronology: string;
  followUpAction: string;
  recordedBy: string;
  createdAt: string;
}

export interface FinanceTransaction {
  id: string;
  date: string; // YYYY-MM-DD
  quarter: 'TW 1' | 'TW 2' | 'TW 3' | 'TW 4';
  fiscalYear: number;
  type: FinanceType;
  category: string;
  description: string;
  amount: number;
  receiptCode?: string; // internal only, stripped in public summary
  createdBy: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorName: string;
  actorRoles: StaffRole[];
  module: string;
  action: string;
  detail: string;
  timestamp: string;
}

export interface PushNotificationRecord {
  id: string;
  title: string;
  message: string;
  segment: PushSegment;
  triggerType: 'MANUAL' | 'AUTO_VIOLATION' | 'AUTO_ATTENDANCE' | 'AUTO_SPMB' | 'AUTO_MADING';
  targetStudentId?: string;
  sentBy: string;
  sentAt: string;
  deliveredCount: number;
}

export interface PushSubscriptionRecord {
  id: string;
  deviceLabel: string;
  segment: PushSegment;
  studentNisn?: string;
  subscribedAt: string;
}

export interface StaffUserPublic {
  id: string;
  username: string;
  displayName: string;
  roles: StaffRole[];
  active: boolean;
  createdAt: string;
}

export interface PublicBootstrapPayload {
  settings: SiteSettings;
  announcements: Announcement[];
  events: SchoolEvent[];
  teachers: Teacher[];
  gallery: GalleryItem[];
  mading: MadingArticle[];
  classrooms: Classroom[];
  financePublic: PublicFinanceSummary;
  notificationsPublic: PushNotificationRecord[];
  stats: {
    studentsCount: number;
    teachersCount: number;
    rombelCount: number;
    establishedYear: number;
  };
}

export interface PublicFinanceSummary {
  fiscalYear: number;
  totalIncome: number;
  totalExpense: number;
  currentBalance: number;
  byQuarter: {
    quarter: string;
    pemasukan: number;
    pengeluaran: number;
  }[];
  byCategory: {
    category: string;
    pemasukan: number;
    pengeluaran: number;
  }[];
  recentPublicEntries: {
    id: string;
    date: string;
    quarter: string;
    type: FinanceType;
    category: string;
    description: string;
    amount: number;
  }[];
}

export interface StudentPortalResponse {
  student: Student;
  classroom: Classroom | null;
  schedules: ScheduleItem[];
  attendanceSummary: {
    hadir: number;
    sakit: number;
    izin: number;
    alfa: number;
    percentage: number;
    recent: AttendanceRecord[];
  };
  grades: GradeRecord[];
  averageScore: number;
  violations: StudentViolation[];
  disciplineSummary: {
    totalPoints: number;
    level: 'AMAN' | 'TEGURAN_WALI' | 'PANGGILAN_ORTU' | 'KONFERENSI_KASUS';
    label: string;
    recommendation: string;
  };
  notifications: PushNotificationRecord[];
}

export type ComplaintCategory =
  | 'Akademik'
  | 'Sarana & Prasarana'
  | 'Kesiswaan & BK'
  | 'Administrasi & TU'
  | 'Saran & Apresiasi';

export type ComplaintReporterRole =
  | 'Orang Tua / Wali'
  | 'Siswa'
  | 'Masyarakat / Komite'
  | 'Lainnya';

export type ComplaintStatus = 'BARU' | 'DIPROSES' | 'SELESAI';

export interface SchoolComplaint {
  id: string;
  ticketCode: string; // e.g. ADU-2026-001
  category: ComplaintCategory;
  reporterName: string;
  reporterRole: ComplaintReporterRole;
  reporterContact?: string; // Private: visible to staff only, stripped in public tracking
  isAnonymous: boolean;
  subject: string;
  message: string;
  status: ComplaintStatus;
  adminResponse: string;
  respondedBy?: string;
  respondedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicComplaintTicket {
  ticketCode: string;
  category: ComplaintCategory;
  reporterLabel: string;
  reporterRole: ComplaintReporterRole;
  isAnonymous: boolean;
  subject: string;
  message: string;
  status: ComplaintStatus;
  adminResponse: string;
  respondedBy?: string;
  respondedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type BulkImportEntity =
  | 'students'
  | 'grades'
  | 'violations'
  | 'schedules'
  | 'teachers'
  | 'finance';

export type BulkImportMode = 'upsert' | 'insert_only';

export type BulkImportRowStatus = 'INSERT' | 'UPDATE' | 'SKIP' | 'ERROR';

export interface BulkImportPreviewRow {
  rowNumber: number;
  status: BulkImportRowStatus;
  primaryLabel: string;
  secondaryLabel: string;
  message: string;
}

export interface BulkImportPreviewResponse {
  entity: BulkImportEntity;
  entityLabel: string;
  mode: BulkImportMode;
  summary: {
    totalRows: number;
    insertCount: number;
    updateCount: number;
    skipCount: number;
    errorCount: number;
    validCount: number;
  };
  rows: BulkImportPreviewRow[];
  truncated: boolean;
}

export interface BulkImportCommitResponse {
  entity: BulkImportEntity;
  entityLabel: string;
  mode: BulkImportMode;
  inserted: number;
  updated: number;
  skipped: number;
  errors: number;
  message: string;
}

export type CmsSubTab =
  | 'rutin'
  | 'hero'
  | 'sambutan'
  | 'pengumuman'
  | 'galeri'
  | 'seksi'
  | 'spmb'
  | 'riwayat';

export interface CmsRevision {
  id: string;
  createdAt: string;
  actorName: string;
  actorRoles: StaffRole[];
  summary: string;
  changedFields: string[];
  snapshot: SiteSettings;
}

export interface MediaLibraryAsset {
  id: string;
  url: string;
  label: string;
  category: 'Aset Resmi' | 'Hero & Identitas' | 'Galeri' | 'Guru & Staf' | 'Mading OSIS';
  usages: string[];
  isPreset: boolean;
}


