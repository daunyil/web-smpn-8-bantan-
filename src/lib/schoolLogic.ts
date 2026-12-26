import type {
  Announcement,
  AnnouncementUrgency,
  ComplaintCategory,
  ComplaintReporterRole,
  DapodikEducationLevel,
  DapodikIncomeBracket,
  DapodikReligion,
  DapodikResidenceType,
  DapodikTransportMode,
  FinanceTransaction,
  MadingStatus,
  PublicComplaintTicket,
  PublicFinanceSummary,
  SchoolComplaint,
  SchoolEvent,
  SpmbDocumentKind,
  SpmbDocumentMeta,
  SpmbPathway,
  SpmbRegistration,
  StaffRole,
  StudentViolation,
} from '../types';

export interface DisciplineEvaluation {
  totalPoints: number;
  level: 'AMAN' | 'TEGURAN_WALI' | 'PANGGILAN_ORTU' | 'KONFERENSI_KASUS';
  label: string;
  recommendation: string;
}

/**
 * Evaluates cumulative discipline points (violation points minus coaching/merit reductions, clamped >= 0)
 * against SMPN 8 Bantan's coaching thresholds from the PRD.
 */
export function evaluateStudentDiscipline(
  records: Pick<StudentViolation, 'points'>[]
): DisciplineEvaluation {
  const rawSum = records.reduce((acc, rec) => acc + rec.points, 0);
  const totalPoints = Math.max(0, rawSum);

  if (totalPoints >= 75) {
    return {
      totalPoints,
      level: 'KONFERENSI_KASUS',
      label: 'Konferensi Kasus (Perhatian Khusus)',
      recommendation:
        'Wajib pertemuan bersama Kepala Sekolah, Guru BK, Wali Kelas, dan Orang Tua untuk pembinaan intensif.',
    };
  }
  if (totalPoints >= 50) {
    return {
      totalPoints,
      level: 'PANGGILAN_ORTU',
      label: 'Panggilan Orang Tua',
      recommendation:
        'Wali kelas dan Guru BK menjadwalkan pertemuan konsultasi bersama orang tua/wali murid.',
    };
  }
  if (totalPoints >= 25) {
    return {
      totalPoints,
      level: 'TEGURAN_WALI',
      label: 'Pembinaan Wali Kelas',
      recommendation:
        'Siswa mendapatkan teguran pembinaan dan pendampingan kedisiplinan oleh Wali Kelas.',
    };
  }
  return {
    totalPoints,
    level: 'AMAN',
    label: 'Baik & Kondusif',
    recommendation: 'Pertahankan kedisiplinan dan keaktifan positif di lingkungan sekolah.',
  };
}

/**
 * Enforces the Mading OSIS approval gate strictly on both client and server.
 * OSIS accounts are strictly blocked from transitioning articles to PUBLISHED or ARCHIVED.
 */
export function validateMadingTransition(params: {
  actorRoles: StaffRole[];
  currentStatus: MadingStatus;
  targetStatus: MadingStatus;
  revisionNote?: string;
}): { allowed: boolean; reason?: string } {
  const { actorRoles, currentStatus, targetStatus, revisionNote } = params;
  const isGateKeeper =
    actorRoles.includes('SUPER_ADMIN') ||
    actorRoles.includes('ADMIN_GURU') ||
    actorRoles.includes('KEPALA_SEKOLAH');
  const isOsis = actorRoles.includes('OSIS');

  if (!isGateKeeper && !isOsis) {
    return { allowed: false, reason: 'Peran Anda tidak memiliki akses ke modul Mading OSIS.' };
  }

  if (!isGateKeeper) {
    // Strictly OSIS-only rules: can only draft or submit for review
    if (targetStatus === 'PUBLISHED' || targetStatus === 'ARCHIVED') {
      return {
        allowed: false,
        reason: 'Akun OSIS tidak diizinkan menayangkan langsung. Ajukan artikel ke Admin Guru untuk kurasi.',
      };
    }
    if (targetStatus === 'REVISION_NEEDED') {
      return {
        allowed: false,
        reason: 'Hanya Admin Guru atau Pembina OSIS yang dapat memberikan status revisi.',
      };
    }
    if (
      targetStatus === 'PENDING_REVIEW' &&
      !['DRAFT', 'REVISION_NEEDED'].includes(currentStatus)
    ) {
      return {
        allowed: false,
        reason: 'Artikel hanya dapat diajukan dari status Draf atau Perlu Revisi.',
      };
    }
    return { allowed: true };
  }

  // Gatekeeper (Admin Guru / Kepala Sekolah / Super Admin) rules
  if (targetStatus === 'REVISION_NEEDED' && (!revisionNote || revisionNote.trim().length < 5)) {
    return {
      allowed: false,
      reason: 'Catatan revisi minimal 5 karakter wajib diisi saat mengembalikan draf ke OSIS.',
    };
  }

  return { allowed: true };
}

export const ALLOWED_SPMB_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
];
export const MAX_SPMB_FILE_BYTES = 2 * 1024 * 1024; // 2 MB per PRD

export interface SpmbDocumentSlotSpec {
  kind: SpmbDocumentKind;
  label: string;
  shortLabel: string;
  required: boolean;
}

export const SPMB_DOCUMENT_SLOTS: readonly SpmbDocumentSlotSpec[] = [
  { kind: 'KK', label: 'Kartu Keluarga (KK)', shortLabel: 'KK', required: true },
  { kind: 'AKTA', label: 'Akta Kelahiran', shortLabel: 'Akta', required: true },
  { kind: 'SKL', label: 'Ijazah / SKL / Rapor SD', shortLabel: 'SKL/Ijazah', required: true },
  { kind: 'PAS_FOTO', label: 'Pas Foto 3×4 (Opsional)', shortLabel: 'Pas Foto', required: false },
];

export interface SpmbCompletenessItem {
  kind: SpmbDocumentKind;
  label: string;
  shortLabel: string;
  required: boolean;
  attached: boolean;
  doc?: SpmbDocumentMeta;
}

export interface SpmbCompletenessSummary {
  requiredTotal: number;
  requiredAttached: number;
  totalAttached: number;
  isComplete: boolean;
  percentage: number;
  missingRequiredKinds: SpmbDocumentKind[];
  missingRequiredLabels: string[];
  items: SpmbCompletenessItem[];
}

export function evaluateSpmbCompleteness(docs: SpmbDocumentMeta[] = []): SpmbCompletenessSummary {
  const byKind = new Map<SpmbDocumentKind, SpmbDocumentMeta>();
  for (const doc of docs) {
    if (!byKind.has(doc.kind)) {
      byKind.set(doc.kind, doc);
    }
  }

  const items: SpmbCompletenessItem[] = SPMB_DOCUMENT_SLOTS.map((slot) => {
    const doc = byKind.get(slot.kind);
    return {
      kind: slot.kind,
      label: slot.label,
      shortLabel: slot.shortLabel,
      required: slot.required,
      attached: Boolean(doc),
      doc,
    };
  });

  const requiredItems = items.filter((i) => i.required);
  const requiredAttached = requiredItems.filter((i) => i.attached).length;
  const missingRequired = requiredItems.filter((i) => !i.attached);
  const totalAttached = items.filter((i) => i.attached).length;

  return {
    requiredTotal: requiredItems.length,
    requiredAttached,
    totalAttached,
    isComplete: missingRequired.length === 0,
    percentage: Math.round((requiredAttached / requiredItems.length) * 100),
    missingRequiredKinds: missingRequired.map((i) => i.kind),
    missingRequiredLabels: missingRequired.map((i) => i.shortLabel),
    items,
  };
}

export function validateSpmbDocuments(docs: SpmbDocumentMeta[]): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  if (!docs || docs.length === 0) {
    errors.push('Minimal unggah 1 berkas persyaratan (KK, Akta Kelahiran, atau SKL).');
    return { valid: false, errors };
  }
  const validKinds = new Set<string>(SPMB_DOCUMENT_SLOTS.map((s) => s.kind));
  for (const doc of docs) {
    if (!validKinds.has(doc.kind)) {
      errors.push(`Jenis berkas "${String(doc.kind)}" tidak dikenali.`);
      continue;
    }
    if (!ALLOWED_SPMB_MIME_TYPES.includes(doc.mimeType.toLowerCase())) {
      errors.push(`Berkas "${doc.fileName}" harus berformat PDF, JPG, atau PNG.`);
    }
    if (doc.sizeBytes <= 0 || doc.sizeBytes > MAX_SPMB_FILE_BYTES) {
      errors.push(`Ukuran berkas "${doc.fileName}" melebihi batas maksimal 2 MB.`);
    }
    if (doc.previewDataUrl && !isSafeImageSource(doc.previewDataUrl)) {
      errors.push(`Pratinjau berkas "${doc.fileName}" tidak valid.`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export function generateRegistrationNumber(year: number, existingCount: number): string {
  const seq = String(existingCount + 1).padStart(4, '0');
  return `SPMB-${year}-${seq}`;
}

export function computeFinalGrade(formative: number, summative: number): {
  finalScore: number;
  predicate: 'A' | 'B' | 'C' | 'D';
} {
  const finalScore = Math.round(formative * 0.4 + summative * 0.6);
  let predicate: 'A' | 'B' | 'C' | 'D' = 'D';
  if (finalScore >= 88) predicate = 'A';
  else if (finalScore >= 76) predicate = 'B';
  else if (finalScore >= 65) predicate = 'C';
  return { finalScore, predicate };
}

export interface ParsedGradeRow {
  nisn: string;
  subject: string;
  formative: number;
  summative: number;
}

export function parseGradesCsv(
  csvText: string,
  validNisnSet: Set<string>
): { rows: ParsedGradeRow[]; errors: string[] } {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { rows: [], errors: ['Berkas CSV kosong.'] };
  }

  const rows: ParsedGradeRow[] = [];
  const errors: string[] = [];

  lines.forEach((line, idx) => {
    const parts = line.split(/[;,]/).map((p) => p.trim());
    // Skip header row if detected
    if (idx === 0 && parts[0].toLowerCase().includes('nisn')) {
      return;
    }
    const lineNum = idx + 1;
    if (parts.length < 4) {
      errors.push(`Baris ${lineNum}: format kolom tidak lengkap (harus NISN, Mata Pelajaran, Formatif, Sumatif).`);
      return;
    }

    const [nisn, subject, rawFormative, rawSummative] = parts;
    if (!validNisnSet.has(nisn)) {
      errors.push(`Baris ${lineNum}: NISN "${nisn}" tidak ditemukan pada data induk siswa.`);
      return;
    }
    if (!subject) {
      errors.push(`Baris ${lineNum}: nama mata pelajaran tidak boleh kosong.`);
      return;
    }
    const formative = Number(rawFormative);
    const summative = Number(rawSummative);
    if (
      !Number.isFinite(formative) ||
      !Number.isFinite(summative) ||
      formative < 0 ||
      formative > 100 ||
      summative < 0 ||
      summative > 100
    ) {
      errors.push(`Baris ${lineNum}: nilai harus berupa angka antara 0 sampai 100.`);
      return;
    }
    rows.push({ nisn, subject, formative, summative });
  });

  return { rows, errors };
}

export function generateGradesCsvTemplate(
  students: { nisn: string; name: string }[],
  subject: string
): string {
  const header = 'NISN,Mata Pelajaran,Formatif,Sumatif,Nama Siswa (Referensi)';
  const body = students.map((s) => `${s.nisn},${subject},82,85,${s.name}`);
  return [header, ...body].join('\n');
}

/**
 * Aggregates school financial transactions and strips private receipt codes for public transparency.
 */
export function summarizeFinanceForPublic(
  transactions: FinanceTransaction[],
  fiscalYear: number
): PublicFinanceSummary {
  const filtered = transactions.filter((t) => t.fiscalYear === fiscalYear);
  let totalIncome = 0;
  let totalExpense = 0;

  const quarters = ['TW 1', 'TW 2', 'TW 3', 'TW 4'] as const;
  const quarterMap = new Map<string, { pemasukan: number; pengeluaran: number }>();
  for (const q of quarters) {
    quarterMap.set(q, { pemasukan: 0, pengeluaran: 0 });
  }

  const categoryMap = new Map<string, { pemasukan: number; pengeluaran: number }>();

  for (const tx of filtered) {
    const qEntry = quarterMap.get(tx.quarter) ?? { pemasukan: 0, pengeluaran: 0 };
    const cEntry = categoryMap.get(tx.category) ?? { pemasukan: 0, pengeluaran: 0 };

    if (tx.type === 'PEMASUKAN') {
      totalIncome += tx.amount;
      qEntry.pemasukan += tx.amount;
      cEntry.pemasukan += tx.amount;
    } else {
      totalExpense += tx.amount;
      qEntry.pengeluaran += tx.amount;
      cEntry.pengeluaran += tx.amount;
    }

    quarterMap.set(tx.quarter, qEntry);
    categoryMap.set(tx.category, cEntry);
  }

  const recentPublicEntries = [...filtered]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 12)
    .map(({ id, date, quarter, type, category, description, amount }) => ({
      id,
      date,
      quarter,
      type,
      category,
      description,
      amount,
    }));

  return {
    fiscalYear,
    totalIncome,
    totalExpense,
    currentBalance: totalIncome - totalExpense,
    byQuarter: quarters.map((q) => ({
      quarter: q,
      pemasukan: quarterMap.get(q)!.pemasukan,
      pengeluaran: quarterMap.get(q)!.pengeluaran,
    })),
    byCategory: Array.from(categoryMap.entries()).map(([category, vals]) => ({
      category,
      pemasukan: vals.pemasukan,
      pengeluaran: vals.pengeluaran,
    })),
    recentPublicEntries,
  };
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const SAFE_RASTER_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;
const MAX_IMAGE_DATA_URL_LENGTH = 2_900_000; // ~2.1 MB binary after base64 overhead

/**
 * Validates image sources used in CMS, Gallery, and SPMB image previews.
 * Allows local bundled asset paths, http/https URLs, and strictly raster (JPG/PNG/WebP) base64 data URLs.
 * Rejects SVG data URLs, HTML data URLs, javascript: URLs, and path traversal sequences.
 */
export function isSafeImageSource(src: string): boolean {
  const trimmed = String(src || '').trim();
  if (!trimmed) return false;
  if (trimmed.includes('..')) return false;
  if (trimmed.startsWith('/src/assets/images/') || trimmed.startsWith('/assets/aistudio/')) {
    return /^\/(src\/assets\/images|assets\/aistudio)\/[A-Za-z0-9._-]+$/.test(trimmed);
  }
  if (isSafeHttpUrl(trimmed)) return true;
  if (trimmed.length <= MAX_IMAGE_DATA_URL_LENGTH && SAFE_RASTER_DATA_URL_RE.test(trimmed)) {
    return true;
  }
  return false;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Increments Indonesian academic year labels like "2026/2027" -> "2027/2028".
 */
export function advanceAcademicYear(academicYear: string, deltaYears = 1): string {
  const match = String(academicYear || '').trim().match(/^(\d{4})\s*\/\s*(\d{4})$/);
  if (!match) {
    const baseYear = new Date().getFullYear() + deltaYears;
    return `${baseYear}/${baseYear + 1}`;
  }
  const start = Number(match[1]) + deltaYears;
  const end = Number(match[2]) + deltaYears;
  return `${start}/${end}`;
}

/**
 * Shifts 4-digit calendar years (2000–2099) inside free-form schedule text by deltaYears.
 * Example: "Gelombang I: 1 Juni – 25 Juni 2026" -> "Gelombang I: 1 Juni – 25 Juni 2027".
 */
export function shiftScheduleYears(text: string, deltaYears = 1): string {
  return String(text || '').replace(/\b(20\d{2})\b/g, (yearStr) => String(Number(yearStr) + deltaYears));
}

/**
 * Shifts an ISO date string (YYYY-MM-DD) forward/backward by deltaYears,
 * safely clamping Feb 29 to Feb 28 on non-leap target years.
 */
export function shiftIsoDateByYears(isoDate: string, deltaYears = 1): string {
  const match = String(isoDate || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  const targetYear = Number(match[1]) + deltaYears;
  const month = Number(match[2]);
  const day = Number(match[3]);
  const isLeap = (targetYear % 4 === 0 && targetYear % 100 !== 0) || targetYear % 400 === 0;
  const maxDay = month === 2 ? (isLeap ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31;
  const clampedDay = Math.min(day, maxDay);
  return `${String(targetYear).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

const ID_MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function formatEventDateParts(startDate: string, endDate?: string): {
  day: string;
  month: string;
  year: string;
  rangeLabel: string;
} {
  const parse = (iso: string) => {
    const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    const monthIdx = Math.max(0, Math.min(11, Number(m[2]) - 1));
    return {
      year: m[1],
      month: ID_MONTHS_SHORT[monthIdx],
      day: String(Number(m[3])),
      dayPadded: m[3],
    };
  };
  const s = parse(startDate);
  if (!s) {
    return { day: '-', month: '-', year: '-', rangeLabel: startDate || '-' };
  }
  const e = endDate ? parse(endDate) : null;
  let rangeLabel = `${s.day} ${s.month} ${s.year}`;
  if (e && endDate !== startDate) {
    if (e.year === s.year && e.month === s.month) {
      rangeLabel = `${s.day} – ${e.day} ${s.month} ${s.year}`;
    } else if (e.year === s.year) {
      rangeLabel = `${s.day} ${s.month} – ${e.day} ${e.month} ${s.year}`;
    } else {
      rangeLabel = `${s.day} ${s.month} ${s.year} – ${e.day} ${e.month} ${e.year}`;
    }
  }
  return {
    day: s.dayPadded,
    month: s.month,
    year: s.year,
    rangeLabel,
  };
}

/**
 * Sorts school events so pinned events appear first, then chronologically by startDate ascending.
 */
export function sortSchoolEvents(events: SchoolEvent[]): SchoolEvent[] {
  return [...events].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    const dateCmp = a.startDate.localeCompare(b.startDate);
    if (dateCmp !== 0) return dateCmp;
    return a.title.localeCompare(b.title);
  });
}

export const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  'Akademik',
  'Sarana & Prasarana',
  'Kesiswaan & BK',
  'Administrasi & TU',
  'Saran & Apresiasi',
];

export const COMPLAINT_REPORTER_ROLES: ComplaintReporterRole[] = [
  'Orang Tua / Wali',
  'Siswa',
  'Masyarakat / Komite',
  'Lainnya',
];

export function normalizeComplaintTicketCode(raw: string): string {
  return String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
}

/**
 * Generates collision-free complaint ticket codes like "ADU-2026-001".
 */
export function generateComplaintTicketCode(year: number, existingCodes: string[]): string {
  const prefix = `ADU-${year}-`;
  let maxSeq = 0;
  for (const code of existingCodes) {
    const normalized = normalizeComplaintTicketCode(code);
    if (normalized.startsWith(prefix)) {
      const seq = Number(normalized.slice(prefix.length));
      if (Number.isInteger(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

export interface NormalizedComplaintInput {
  category: ComplaintCategory;
  reporterName: string;
  reporterRole: ComplaintReporterRole;
  reporterContact?: string;
  isAnonymous: boolean;
  subject: string;
  message: string;
}

export function validateComplaintSubmission(input: {
  category?: unknown;
  reporterName?: unknown;
  reporterRole?: unknown;
  reporterContact?: unknown;
  isAnonymous?: unknown;
  subject?: unknown;
  message?: unknown;
}): { valid: true; data: NormalizedComplaintInput } | { valid: false; error: string } {
  const isAnonymous = Boolean(input.isAnonymous);
  const category = String(input.category || '').trim() as ComplaintCategory;
  if (!COMPLAINT_CATEGORIES.includes(category)) {
    return { valid: false, error: 'Pilih kategori pengaduan atau aspirasi yang valid.' };
  }

  const reporterRole = String(input.reporterRole || '').trim() as ComplaintReporterRole;
  if (!COMPLAINT_REPORTER_ROLES.includes(reporterRole)) {
    return { valid: false, error: 'Pilih status pelapor yang sesuai.' };
  }

  const rawName = String(input.reporterName || '').trim();
  if (!isAnonymous && rawName.length < 2) {
    return { valid: false, error: 'Masukkan nama lengkap pelapor (atau centang kirim secara anonim).' };
  }
  const reporterName = isAnonymous ? 'Pelapor Anonim' : rawName.slice(0, 80);

  const rawContact = String(input.reporterContact || '').trim();
  let reporterContact: string | undefined;
  if (rawContact) {
    const cleanPhone = rawContact.replace(/[^\d+\-\s()]/g, '').trim();
    const digits = cleanPhone.replace(/\D/g, '');
    if (digits.length < 8 || digits.length > 16) {
      return { valid: false, error: 'Nomor WhatsApp/kontak tidak valid (gunakan 8–16 digit angka).' };
    }
    reporterContact = cleanPhone.slice(0, 24);
  }

  const subject = String(input.subject || '').trim();
  if (subject.length < 5 || subject.length > 120) {
    return { valid: false, error: 'Judul laporan harus antara 5 sampai 120 karakter.' };
  }

  const message = String(input.message || '').trim();
  if (message.length < 15 || message.length > 1500) {
    return { valid: false, error: 'Uraian laporan harus antara 15 sampai 1.500 karakter.' };
  }

  return {
    valid: true,
    data: {
      category,
      reporterName,
      reporterRole,
      ...(reporterContact ? { reporterContact } : {}),
      isAnonymous,
      subject,
      message,
    },
  };
}

/**
 * Strips private contact info and masks anonymous reporter names for public ticket tracking.
 */
export function projectComplaintForPublic(complaint: SchoolComplaint): PublicComplaintTicket {
  return {
    ticketCode: complaint.ticketCode,
    category: complaint.category,
    reporterLabel: complaint.isAnonymous ? 'Pelapor Anonim' : complaint.reporterName,
    reporterRole: complaint.reporterRole,
    isAnonymous: complaint.isAnonymous,
    subject: complaint.subject,
    message: complaint.message,
    status: complaint.status,
    adminResponse: complaint.adminResponse,
    ...(complaint.respondedBy ? { respondedBy: complaint.respondedBy } : {}),
    ...(complaint.respondedAt ? { respondedAt: complaint.respondedAt } : {}),
    createdAt: complaint.createdAt,
    updatedAt: complaint.updatedAt,
  };
}

export const DAPODIK_RELIGIONS: DapodikReligion[] = [
  'Islam',
  'Kristen Protestan',
  'Katolik',
  'Hindu',
  'Buddha',
  'Khonghucu',
];

export const DAPODIK_RESIDENCE_TYPES: DapodikResidenceType[] = [
  'Bersama Orang Tua',
  'Wali',
  'Kos',
  'Asrama',
  'Panti Asuhan',
  'Lainnya',
];

export const DAPODIK_TRANSPORT_MODES: DapodikTransportMode[] = [
  'Jalan Kaki',
  'Sepeda',
  'Sepeda Motor / Antar Jemput',
  'Angkutan Umum',
  'Perahu / Sampan',
  'Lainnya',
];

export const DAPODIK_EDUCATION_LEVELS: DapodikEducationLevel[] = [
  'Tidak Sekolah',
  'SD / Sederajat',
  'SMP / Sederajat',
  'SMA / Sederajat',
  'D1–D3',
  'S1',
  'S2 / S3',
];

export const DAPODIK_OCCUPATIONS: string[] = [
  'Ibu Rumah Tangga / Tidak Bekerja',
  'Nelayan',
  'Petani',
  'Peternak',
  'Buruh',
  'Pedagang / Wiraswasta',
  'Karyawan Swasta',
  'PNS / TNI / Polri',
  'Sudah Meninggal',
  'Lainnya',
];

export const DAPODIK_INCOME_BRACKETS: DapodikIncomeBracket[] = [
  'Tidak Berpenghasilan',
  'Kurang dari Rp 500.000',
  'Rp 500.000 – Rp 999.999',
  'Rp 1.000.000 – Rp 1.999.999',
  'Rp 2.000.000 – Rp 4.999.999',
  'Rp 5.000.000 – Rp 20.000.000',
  'Lebih dari Rp 20.000.000',
];

const ALLOWED_SPMB_PATHWAYS: SpmbPathway[] = [
  'Zonasi',
  'Afirmasi',
  'Prestasi',
  'Perpindahan Orang Tua',
];

export interface NormalizedDapodikSpmbInput {
  studentName: string;
  nisn: string;
  nik: string;
  kkNumber: string;
  birthPlace: string;
  birthDate: string;
  gender: 'L' | 'P';
  religion: DapodikReligion;
  birthOrder: number;
  siblingsCount: number;
  birthCertRegNo?: string;
  kpsPkhKipNumber?: string;
  originSchool: string;
  originSchoolNpsn?: string;
  pathway: SpmbPathway;
  address: string;
  rt: string;
  rw: string;
  village: string;
  district: string;
  postalCode?: string;
  residenceType: DapodikResidenceType;
  transportMode: DapodikTransportMode;
  distanceToSchoolKm?: number;
  travelTimeMinutes?: number;
  heightCm?: number;
  weightKg?: number;
  fatherName: string;
  fatherNik?: string;
  fatherBirthYear?: string;
  fatherEducation: DapodikEducationLevel;
  fatherOccupation: string;
  fatherIncome: DapodikIncomeBracket;
  motherName: string;
  motherNik?: string;
  motherBirthYear?: string;
  motherEducation: DapodikEducationLevel;
  motherOccupation: string;
  motherIncome: DapodikIncomeBracket;
  guardianName?: string;
  parentName: string;
  parentPhone: string;
}

function parseOptionalBoundedNumber(
  raw: unknown,
  min: number,
  max: number
): number | undefined {
  if (raw === undefined || raw === null || String(raw).trim() === '') return undefined;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < min || num > max) return undefined;
  return num;
}

/**
 * Validates new PPDB/SPMB submissions against core Indonesian Dapodik F-PD requirements.
 */
export function validateDapodikSpmbSubmission(
  input: Record<string, unknown>
): { valid: true; data: NormalizedDapodikSpmbInput } | { valid: false; error: string } {
  const studentName = String(input.studentName || '').trim();
  const nisn = String(input.nisn || '').replace(/\D/g, '');
  const nik = String(input.nik || '').replace(/\D/g, '');
  const kkNumber = String(input.kkNumber || '').replace(/\D/g, '');
  const birthPlace = String(input.birthPlace || '').trim();
  const birthDate = String(input.birthDate || '').trim();
  const gender: 'L' | 'P' = input.gender === 'P' ? 'P' : 'L';
  const religion = String(input.religion || '').trim() as DapodikReligion;
  const originSchool = String(input.originSchool || '').trim();
  const originSchoolNpsn = String(input.originSchoolNpsn || '').replace(/\D/g, '');
  const pathway = String(input.pathway || '').trim() as SpmbPathway;

  const address = String(input.address || '').trim();
  const rt = String(input.rt || '').replace(/\D/g, '').slice(0, 3);
  const rw = String(input.rw || '').replace(/\D/g, '').slice(0, 3);
  const village = String(input.village || '').trim();
  const district = String(input.district || '').trim();
  const postalCode = String(input.postalCode || '').replace(/\D/g, '').slice(0, 5);
  const residenceType = String(input.residenceType || '').trim() as DapodikResidenceType;
  const transportMode = String(input.transportMode || '').trim() as DapodikTransportMode;

  const fatherName = String(input.fatherName || '').trim();
  const fatherNik = String(input.fatherNik || '').replace(/\D/g, '');
  const fatherBirthYear = String(input.fatherBirthYear || '').replace(/\D/g, '');
  const fatherEducation = String(input.fatherEducation || '').trim() as DapodikEducationLevel;
  const fatherOccupation = String(input.fatherOccupation || '').trim();
  const fatherIncome = String(input.fatherIncome || '').trim() as DapodikIncomeBracket;

  const motherName = String(input.motherName || '').trim();
  const motherNik = String(input.motherNik || '').replace(/\D/g, '');
  const motherBirthYear = String(input.motherBirthYear || '').replace(/\D/g, '');
  const motherEducation = String(input.motherEducation || '').trim() as DapodikEducationLevel;
  const motherOccupation = String(input.motherOccupation || '').trim();
  const motherIncome = String(input.motherIncome || '').trim() as DapodikIncomeBracket;
  const guardianName = String(input.guardianName || '').trim();
  const parentPhone = String(input.parentPhone || '').replace(/[^\d+\-\s()]/g, '').trim();

  if (studentName.length < 2) {
    return { valid: false, error: 'Nama lengkap calon peserta didik sesuai Akta/KK wajib diisi.' };
  }
  if (!/^\d{10}$/.test(nisn)) {
    return { valid: false, error: 'NISN wajib terdiri dari tepat 10 digit angka (sesuai VervalPD/Dapodik).' };
  }
  if (!/^\d{16}$/.test(nik)) {
    return { valid: false, error: 'NIK calon peserta didik wajib terdiri dari 16 digit angka sesuai Kartu Keluarga.' };
  }
  if (!/^\d{16}$/.test(kkNumber)) {
    return { valid: false, error: 'Nomor Kartu Keluarga (No. KK) wajib terdiri dari 16 digit angka.' };
  }
  if (birthPlace.length < 2 || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
    return { valid: false, error: 'Tempat dan tanggal lahir calon siswa sesuai Akta Kelahiran wajib diisi.' };
  }
  if (!DAPODIK_RELIGIONS.includes(religion)) {
    return { valid: false, error: 'Pilih agama calon peserta didik sesuai standar Dapodik.' };
  }

  const birthOrderNum = Number(input.birthOrder);
  if (!Number.isInteger(birthOrderNum) || birthOrderNum < 1 || birthOrderNum > 20) {
    return { valid: false, error: 'Kolom Anak ke-berapa (sesuai KK) wajib berupa angka 1 sampai 20.' };
  }
  const siblingsRaw = input.siblingsCount === '' || input.siblingsCount === undefined ? 0 : Number(input.siblingsCount);
  const siblingsCount = Number.isInteger(siblingsRaw) && siblingsRaw >= 0 && siblingsRaw <= 20 ? siblingsRaw : 0;

  if (originSchool.length < 3) {
    return { valid: false, error: 'Nama sekolah asal (SD/MI) wajib diisi.' };
  }
  if (originSchoolNpsn && !/^\d{8}$/.test(originSchoolNpsn)) {
    return { valid: false, error: 'NPSN sekolah asal harus 8 digit angka (atau kosongkan jika belum diketahui).' };
  }
  if (!address || !rt || !rw || !village || !district) {
    return { valid: false, error: 'Alamat domisili lengkap (Jalan/Dusun, RT, RW, Desa/Kelurahan, dan Kecamatan) wajib diisi sesuai KK.' };
  }
  if (postalCode && !/^\d{5}$/.test(postalCode)) {
    return { valid: false, error: 'Kode pos harus 5 digit angka.' };
  }
  if (!DAPODIK_RESIDENCE_TYPES.includes(residenceType)) {
    return { valid: false, error: 'Pilih jenis tempat tinggal calon siswa.' };
  }
  if (!DAPODIK_TRANSPORT_MODES.includes(transportMode)) {
    return { valid: false, error: 'Pilih moda transportasi ke sekolah.' };
  }
  if (fatherName.length < 2) {
    return { valid: false, error: 'Nama Ayah Kandung wajib diisi sesuai Kartu Keluarga.' };
  }
  if (motherName.length < 2) {
    return { valid: false, error: 'Nama Ibu Kandung wajib diisi (syarat utama verifikasi NISN & Dapodik).' };
  }
  if (fatherNik && !/^\d{16}$/.test(fatherNik)) {
    return { valid: false, error: 'NIK Ayah harus 16 digit angka jika diisi.' };
  }
  if (motherNik && !/^\d{16}$/.test(motherNik)) {
    return { valid: false, error: 'NIK Ibu harus 16 digit angka jika diisi.' };
  }
  if (fatherBirthYear && !/^(19|20)\d{2}$/.test(fatherBirthYear)) {
    return { valid: false, error: 'Tahun lahir Ayah harus 4 digit (contoh: 1982).' };
  }
  if (motherBirthYear && !/^(19|20)\d{2}$/.test(motherBirthYear)) {
    return { valid: false, error: 'Tahun lahir Ibu harus 4 digit (contoh: 1985).' };
  }
  if (!DAPODIK_EDUCATION_LEVELS.includes(fatherEducation) || !DAPODIK_EDUCATION_LEVELS.includes(motherEducation)) {
    return { valid: false, error: 'Pilih pendidikan terakhir Ayah dan Ibu.' };
  }
  if (!fatherOccupation || !motherOccupation) {
    return { valid: false, error: 'Pilih pekerjaan Ayah dan Ibu.' };
  }
  if (!DAPODIK_INCOME_BRACKETS.includes(fatherIncome) || !DAPODIK_INCOME_BRACKETS.includes(motherIncome)) {
    return { valid: false, error: 'Pilih rentang penghasilan bulanan Ayah dan Ibu.' };
  }
  const phoneDigits = parentPhone.replace(/\D/g, '');
  if (phoneDigits.length < 8 || phoneDigits.length > 16) {
    return { valid: false, error: 'Nomor HP / WhatsApp aktif orang tua wajib diisi (8–16 digit).' };
  }

  const birthCertRegNo = String(input.birthCertRegNo || '').trim().slice(0, 60);
  const kpsPkhKipNumber = String(input.kpsPkhKipNumber || '').trim().slice(0, 40);
  const safePathway: SpmbPathway = ALLOWED_SPMB_PATHWAYS.includes(pathway) ? pathway : 'Zonasi';

  return {
    valid: true,
    data: {
      studentName: studentName.slice(0, 100),
      nisn,
      nik,
      kkNumber,
      birthPlace: birthPlace.slice(0, 60),
      birthDate,
      gender,
      religion,
      birthOrder: birthOrderNum,
      siblingsCount,
      ...(birthCertRegNo ? { birthCertRegNo } : {}),
      ...(kpsPkhKipNumber ? { kpsPkhKipNumber } : {}),
      originSchool: originSchool.slice(0, 100),
      ...(originSchoolNpsn ? { originSchoolNpsn } : {}),
      pathway: safePathway,
      address: address.slice(0, 200),
      rt: rt.padStart(2, '0'),
      rw: rw.padStart(2, '0'),
      village: village.slice(0, 80),
      district: district.slice(0, 80),
      ...(postalCode ? { postalCode } : {}),
      residenceType,
      transportMode,
      ...(parseOptionalBoundedNumber(input.distanceToSchoolKm, 0, 200) !== undefined
        ? { distanceToSchoolKm: parseOptionalBoundedNumber(input.distanceToSchoolKm, 0, 200) }
        : {}),
      ...(parseOptionalBoundedNumber(input.travelTimeMinutes, 1, 300) !== undefined
        ? { travelTimeMinutes: parseOptionalBoundedNumber(input.travelTimeMinutes, 1, 300) }
        : {}),
      ...(parseOptionalBoundedNumber(input.heightCm, 60, 230) !== undefined
        ? { heightCm: parseOptionalBoundedNumber(input.heightCm, 60, 230) }
        : {}),
      ...(parseOptionalBoundedNumber(input.weightKg, 12, 200) !== undefined
        ? { weightKg: parseOptionalBoundedNumber(input.weightKg, 12, 200) }
        : {}),
      fatherName: fatherName.slice(0, 100),
      ...(fatherNik ? { fatherNik } : {}),
      ...(fatherBirthYear ? { fatherBirthYear } : {}),
      fatherEducation,
      fatherOccupation: fatherOccupation.slice(0, 60),
      fatherIncome,
      motherName: motherName.slice(0, 100),
      ...(motherNik ? { motherNik } : {}),
      ...(motherBirthYear ? { motherBirthYear } : {}),
      motherEducation,
      motherOccupation: motherOccupation.slice(0, 60),
      motherIncome,
      ...(guardianName ? { guardianName: guardianName.slice(0, 100) } : {}),
      parentName: (guardianName || fatherName || motherName).slice(0, 100),
      parentPhone: parentPhone.slice(0, 24),
    },
  };
}

/**
 * Masks sensitive 16-digit Indonesian ID numbers (NIK / No. KK) for public status lookups.
 */
export function maskSensitiveIdNumber(raw?: string): string | undefined {
  if (!raw) return undefined;
  const clean = String(raw).replace(/\s+/g, '');
  if (clean.length <= 8) return '****';
  return `${clean.slice(0, 6)}${'*'.repeat(clean.length - 10)}${clean.slice(-4)}`;
}

/**
 * Returns a privacy-safe copy of an SPMB registration for unauthenticated public status checks.
 */
export function projectSpmbForPublicStatus(reg: SpmbRegistration): SpmbRegistration {
  return {
    ...reg,
    ...(reg.nik ? { nik: maskSensitiveIdNumber(reg.nik) } : {}),
    ...(reg.kkNumber ? { kkNumber: maskSensitiveIdNumber(reg.kkNumber) } : {}),
    ...(reg.fatherNik ? { fatherNik: maskSensitiveIdNumber(reg.fatherNik) } : {}),
    ...(reg.motherNik ? { motherNik: maskSensitiveIdNumber(reg.motherNik) } : {}),
  };
}

/**
 * Safely escapes CSV cells and neutralizes spreadsheet formula injection (=, +, -, @).
 */
export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  const safe = /^[=+\-@\t]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

// ============================================================================
// Official School Letter Announcements & Secure Attachment Validation
// ============================================================================

export const ANNOUNCEMENT_URGENCIES: AnnouncementUrgency[] = ['Biasa', 'Penting', 'Segera'];

export const DEFAULT_ANNOUNCEMENT_RECIPIENT =
  'Orang Tua / Wali Murid & Peserta Didik SMPN 8 Bantan';

export const ALLOWED_ANNOUNCEMENT_ATTACHMENT_MIMES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
] as const;

export type AllowedAnnouncementMime = (typeof ALLOWED_ANNOUNCEMENT_ATTACHMENT_MIMES)[number];

export const MAX_ANNOUNCEMENT_ATTACHMENT_BYTES = 3 * 1024 * 1024; // 3 MB

export function sanitizeAnnouncementFileName(raw: string, fallbackExt = 'pdf'): string {
  const base = String(raw || '')
    .replace(/[/\\]+/g, ' ')
    .replace(/[\r\n\t"<>|:*?]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
  if (!base) return `lampiran-surat.${fallbackExt}`;
  return base;
}

export function normalizeAnnouncementLetterFields(input: {
  letterNumber?: unknown;
  letterUrgency?: unknown;
  recipient?: unknown;
  isImportant?: unknown;
}): {
  letterNumber?: string;
  letterUrgency: AnnouncementUrgency;
  recipient?: string;
} {
  const letterNumber = String(input.letterNumber ?? '').trim().slice(0, 80);
  const rawUrgency = String(input.letterUrgency ?? '').trim() as AnnouncementUrgency;
  const letterUrgency: AnnouncementUrgency = ANNOUNCEMENT_URGENCIES.includes(rawUrgency)
    ? rawUrgency
    : input.isImportant
      ? 'Penting'
      : 'Biasa';
  const recipient = String(input.recipient ?? '').trim().slice(0, 140);
  return {
    ...(letterNumber ? { letterNumber } : {}),
    letterUrgency,
    ...(recipient ? { recipient } : {}),
  };
}

function decodeBase64ToBytes(rawBase64: string): Uint8Array | null {
  const stripped = rawBase64.includes(',') ? rawBase64.slice(rawBase64.indexOf(',') + 1) : rawBase64;
  const compact = stripped.replace(/\s+/g, '');
  if (!compact || !/^[A-Za-z0-9+/=]+$/.test(compact)) return null;
  try {
    if (typeof Buffer !== 'undefined') {
      const buf = Buffer.from(compact, 'base64');
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    }
    const binary = atob(compact);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function matchesAttachmentMagicBytes(bytes: Uint8Array, mimeType: AllowedAnnouncementMime): boolean {
  if (mimeType === 'application/pdf') {
    // %PDF-
    return (
      bytes.length >= 5 &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d
    );
  }
  if (mimeType === 'image/png') {
    // 89 50 4E 47 0D 0A 1A 0A
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (mimeType === 'image/jpeg') {
    // FF D8 FF
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  return false;
}

export function validateAnnouncementAttachmentPayload(input: {
  fileName?: unknown;
  mimeType?: unknown;
  dataBase64?: unknown;
}):
  | {
      valid: true;
      fileName: string;
      mimeType: AllowedAnnouncementMime;
      bytes: Uint8Array;
      sizeBytes: number;
      ext: 'pdf' | 'jpg' | 'png';
    }
  | { valid: false; error: string } {
  const rawMime = String(input.mimeType ?? '').trim().toLowerCase();
  const normalizedMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  if (!ALLOWED_ANNOUNCEMENT_ATTACHMENT_MIMES.includes(normalizedMime as AllowedAnnouncementMime)) {
    return { valid: false, error: 'Lampiran surat resmi harus berformat PDF, JPG, atau PNG.' };
  }
  const mimeType = normalizedMime as AllowedAnnouncementMime;
  const rawData = String(input.dataBase64 ?? '');
  if (!rawData) {
    return { valid: false, error: 'Isi berkas lampiran tidak ditemukan.' };
  }
  const bytes = decodeBase64ToBytes(rawData);
  if (!bytes || bytes.length === 0) {
    return { valid: false, error: 'Format berkas lampiran tidak valid atau kosong.' };
  }
  if (bytes.length > MAX_ANNOUNCEMENT_ATTACHMENT_BYTES) {
    return { valid: false, error: 'Ukuran lampiran surat resmi maksimal 3 MB.' };
  }
  if (!matchesAttachmentMagicBytes(bytes, mimeType)) {
    return {
      valid: false,
      error: 'Isi berkas tidak sesuai dengan format PDF, JPG, atau PNG yang sah.',
    };
  }
  const ext: 'pdf' | 'jpg' | 'png' =
    mimeType === 'application/pdf' ? 'pdf' : mimeType === 'image/png' ? 'png' : 'jpg';
  const fileName = sanitizeAnnouncementFileName(String(input.fileName ?? ''), ext);
  return {
    valid: true,
    fileName,
    mimeType,
    bytes,
    sizeBytes: bytes.length,
    ext,
  };
}

export function projectAnnouncementForClient(ann: Announcement): Announcement {
  if (!ann.attachment) return ann;
  return {
    ...ann,
    attachment: {
      fileName: ann.attachment.fileName,
      mimeType: ann.attachment.mimeType,
      sizeBytes: ann.attachment.sizeBytes,
      downloadUrl: `/api/public/announcements/${encodeURIComponent(ann.id)}/attachment`,
    },
  };
}

export function formatFileSizeLabel(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

// ============================================================================
// SPMB Shared Filtering & Spreadsheet Safety Helpers
// ============================================================================

export interface SpmbFilterCriteria {
  search?: string;
  status?: 'ALL' | SpmbRegistration['status'];
  pathway?: 'ALL' | SpmbPathway;
  completeness?: 'ALL' | 'COMPLETE' | 'INCOMPLETE';
}

export interface SpmbWithMeta {
  reg: SpmbRegistration;
  comp: SpmbCompletenessSummary;
}

/**
 * Single source of truth for filtering SPMB registrations across both
 * the Admin verification table and the server-side Excel (.xlsx) export.
 */
export function filterSpmbRegistrations(
  registrations: SpmbRegistration[],
  criteria: SpmbFilterCriteria = {}
): SpmbWithMeta[] {
  const q = String(criteria.search || '').trim().toLowerCase();
  const status = criteria.status || 'ALL';
  const pathway = criteria.pathway || 'ALL';
  const completeness = criteria.completeness || 'ALL';

  const result: SpmbWithMeta[] = [];
  for (const reg of registrations) {
    const comp = evaluateSpmbCompleteness(reg.documents);
    const statusOk = status === 'ALL' || reg.status === status;
    const pathOk = pathway === 'ALL' || reg.pathway === pathway;
    const compOk =
      completeness === 'ALL' ||
      (completeness === 'COMPLETE' ? comp.isComplete : !comp.isComplete);
    const qOk =
      !q ||
      reg.registrationNumber.toLowerCase().includes(q) ||
      reg.studentName.toLowerCase().includes(q) ||
      reg.nisn.toLowerCase().includes(q) ||
      (reg.nik || '').toLowerCase().includes(q) ||
      reg.originSchool.toLowerCase().includes(q) ||
      reg.parentName.toLowerCase().includes(q) ||
      (reg.motherName || '').toLowerCase().includes(q) ||
      (reg.village || '').toLowerCase().includes(q);

    if (statusOk && pathOk && compOk && qOk) {
      result.push({ reg, comp });
    }
  }
  return result;
}

export function describeSpmbFilter(criteria: SpmbFilterCriteria = {}): {
  label: string;
  slug: string;
} {
  const labels: string[] = [];
  const slugs: string[] = [];

  if (criteria.status && criteria.status !== 'ALL') {
    const statusMap: Record<SpmbRegistration['status'], [string, string]> = {
      MENUNGGU_VERIFIKASI: ['Status: Menunggu Verifikasi', 'Menunggu'],
      DISETUJUI: ['Status: Disetujui', 'Disetujui'],
      REVISI_BERKAS: ['Status: Perlu Revisi', 'Revisi'],
    };
    const [lbl, slg] = statusMap[criteria.status];
    labels.push(lbl);
    slugs.push(slg);
  }

  if (criteria.completeness && criteria.completeness !== 'ALL') {
    if (criteria.completeness === 'COMPLETE') {
      labels.push('Berkas: Lengkap 3/3');
      slugs.push('BerkasLengkap');
    } else {
      labels.push('Berkas: Belum Lengkap');
      slugs.push('BelumLengkap');
    }
  }

  if (criteria.pathway && criteria.pathway !== 'ALL') {
    labels.push(`Jalur: ${criteria.pathway}`);
    slugs.push(criteria.pathway.replace(/[^A-Za-z0-9]+/g, ''));
  }

  const q = String(criteria.search || '').trim();
  if (q) {
    labels.push(`Pencarian: "${q.slice(0, 30)}"`);
    slugs.push('Tersaring');
  }

  return {
    label: labels.length > 0 ? labels.join(' · ') : 'Semua Pendaftar',
    slug: slugs.length > 0 ? slugs.join('_') : 'Semua',
  };
}

/**
 * Neutralizes spreadsheet formula injection (=, +, -, @, tab, CR) on text cells
 * while preserving leading zeros and exact string digits (e.g. NIK, NISN, KK, phone).
 */
export function sanitizeSpreadsheetText(value: unknown): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  if (!str) return '';
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

export function buildSpmbExcelFileName(
  schoolName: string,
  academicYear: string,
  filterSlug: string
): string {
  const safeSchool = String(schoolName || 'SMPN8_Bantan')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  const safeYear = String(academicYear || '2026')
    .replace(/[^0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 12);
  const safeSlug = String(filterSlug || 'Semua')
    .replace(/[^A-Za-z0-9_]+/g, '')
    .slice(0, 40);
  return `Rekap_SPMB_Dapodik_${safeSchool || 'Sekolah'}_${safeYear || '2026'}_${safeSlug || 'Semua'}.xlsx`;
}



