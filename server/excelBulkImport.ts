import ExcelJS from 'exceljs';
import type {
  BulkImportCommitResponse,
  BulkImportEntity,
  BulkImportMode,
  BulkImportPreviewResponse,
  BulkImportPreviewRow,
  FinanceTransaction,
  FinanceType,
  GradeRecord,
  ScheduleItem,
  StaffRole,
  Student,
  StudentViolation,
  Teacher,
  TeacherCategory,
  ViolationSeverity,
} from '../src/types';
import {
  computeFinalGrade,
  evaluateStudentDiscipline,
  sanitizeSpreadsheetText,
} from '../src/lib/schoolLogic';
import { appendAuditLog, type DatabaseSchema } from './db';

export const MAX_IMPORT_XLSX_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_IMPORT_ROWS = 2000;
const PREVIEW_ROW_CAP = 200;

const NAVY_HEX = 'FF0B2559';
const SUBTLE_BORDER_HEX = 'FFCBD5E1';
const VALID_DAYS: ScheduleItem['day'][] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const VALID_QUARTERS: FinanceTransaction['quarter'][] = ['TW 1', 'TW 2', 'TW 3', 'TW 4'];
const VALID_TEACHER_CATEGORIES: TeacherCategory[] = ['mapel', 'wali', 'staf'];

export interface BulkImportEntityConfig {
  entity: BulkImportEntity;
  label: string;
  moduleName: string;
  allowedRoles: StaffRole[];
  templateFileName: string;
  upsertKeyLabel: string;
  description: string;
}

export const BULK_IMPORT_REGISTRY: Record<BulkImportEntity, BulkImportEntityConfig> = {
  students: {
    entity: 'students',
    label: 'Data Induk Siswa',
    moduleName: 'SIAKAD Siswa',
    allowedRoles: ['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'GURU_BK'],
    templateFileName: 'Template_Import_Data_Siswa_SMPN8_Bantan.xlsx',
    upsertKeyLabel: 'NISN (10 digit)',
    description: 'Impor atau perbarui biodata siswa dan penempatan rombel sekaligus.',
  },
  grades: {
    entity: 'grades',
    label: 'Data Nilai Siswa',
    moduleName: 'SIAKAD Nilai',
    allowedRoles: ['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU'],
    templateFileName: 'Template_Import_Nilai_Siswa_SMPN8_Bantan.xlsx',
    upsertKeyLabel: 'NISN + Mata Pelajaran + Semester',
    description: 'Impor nilai formatif & sumatif massal; nilai akhir & predikat dihitung otomatis.',
  },
  violations: {
    entity: 'violations',
    label: 'Pelanggaran & Pembinaan BK',
    moduleName: 'Poin Pelanggaran BK',
    allowedRoles: ['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'GURU_BK', 'ADMIN_GURU'],
    templateFileName: 'Template_Import_Pelanggaran_BK_SMPN8_Bantan.xlsx',
    upsertKeyLabel: 'Catatan riwayat baru (cegah duplikat identik di tanggal sama)',
    description: 'Catat poin pelanggaran (+) maupun reduksi pembinaan (-) banyak siswa sekaligus.',
  },
  schedules: {
    entity: 'schedules',
    label: 'Jadwal Pelajaran',
    moduleName: 'SIAKAD Jadwal',
    allowedRoles: ['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU'],
    templateFileName: 'Template_Import_Jadwal_Pelajaran_SMPN8_Bantan.xlsx',
    upsertKeyLabel: 'Kelas + Hari + Jam Pelajaran',
    description: 'Perbarui jadwal pelajaran seluruh rombel di awal semester dari satu berkas Excel.',
  },
  teachers: {
    entity: 'teachers',
    label: 'Direktori Guru & Staf',
    moduleName: 'Guru & Staf',
    allowedRoles: ['SUPER_ADMIN', 'KEPALA_SEKOLAH'],
    templateFileName: 'Template_Import_Guru_Staf_SMPN8_Bantan.xlsx',
    upsertKeyLabel: 'NIP (jika ada) atau Nama Lengkap',
    description: 'Impor atau mutakhirkan data pendidik, jabatan, mapel, dan NIP secara massal.',
  },
  finance: {
    entity: 'finance',
    label: 'Transaksi Keuangan BOS & Kas',
    moduleName: 'Keuangan Internal',
    allowedRoles: ['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'BENDAHARA'],
    templateFileName: 'Template_Import_Keuangan_BOS_SMPN8_Bantan.xlsx',
    upsertKeyLabel: 'Kode Bukti / Kuitansi (jika diisi)',
    description: 'Impor pembukuan pemasukan & pengeluaran kas/BOS dari rekap RKAS bulanan.',
  },
};

export function isValidBulkImportEntity(raw: string): raw is BulkImportEntity {
  return Object.prototype.hasOwnProperty.call(BULK_IMPORT_REGISTRY, raw);
}

/**
 * Decodes base64 Excel payload and verifies ZIP/XLSX magic bytes (PK\x03\x04) and size cap.
 */
export function decodeAndValidateXlsxBase64(
  rawBase64: unknown
): { valid: true; buffer: Buffer } | { valid: false; error: string } {
  const input = String(rawBase64 ?? '').trim();
  if (!input) {
    return { valid: false, error: 'Berkas Excel (.xlsx) belum dipilih atau kosong.' };
  }
  const stripped = input.includes(',') ? input.slice(input.indexOf(',') + 1) : input;
  const compact = stripped.replace(/\s+/g, '');
  if (!compact || !/^[A-Za-z0-9+/=]+$/.test(compact)) {
    return { valid: false, error: 'Format pengiriman berkas Excel tidak valid.' };
  }
  const buffer = Buffer.from(compact, 'base64');
  if (buffer.length === 0) {
    return { valid: false, error: 'Berkas Excel kosong.' };
  }
  if (buffer.length > MAX_IMPORT_XLSX_BYTES) {
    return { valid: false, error: 'Ukuran berkas Excel maksimal 5 MB.' };
  }
  // Standard OOXML .xlsx files are ZIP archives starting with PK\x03\x04
  if (
    buffer.length < 4 ||
    buffer[0] !== 0x50 ||
    buffer[1] !== 0x4b ||
    buffer[2] !== 0x03 ||
    buffer[3] !== 0x04
  ) {
    return {
      valid: false,
      error: 'Berkas bukan dokumen Excel (.xlsx) yang sah. Pastikan formatnya .xlsx (bukan .xls lama atau CSV).',
    };
  }
  return { valid: true, buffer };
}

// ============================================================================
// Cell Extraction & Normalization Helpers
// ============================================================================

function extractCellRaw(cellValue: ExcelJS.CellValue): unknown {
  if (cellValue === null || cellValue === undefined) return '';
  if (cellValue instanceof Date) return cellValue;
  if (typeof cellValue === 'object') {
    if ('result' in cellValue && cellValue.result !== undefined) {
      return extractCellRaw(cellValue.result as ExcelJS.CellValue);
    }
    if ('richText' in cellValue && Array.isArray(cellValue.richText)) {
      return cellValue.richText.map((part) => part.text || '').join('');
    }
    if ('text' in cellValue && typeof cellValue.text === 'string') {
      return cellValue.text;
    }
    return '';
  }
  return cellValue;
}

function cellToString(cellValue: ExcelJS.CellValue): string {
  const raw = extractCellRaw(cellValue);
  if (raw === null || raw === undefined) return '';
  if (raw instanceof Date) {
    return formatDateToIso(raw);
  }
  return String(raw).trim();
}

function cellToDigits(cellValue: ExcelJS.CellValue, minPadLength = 0): string {
  const raw = extractCellRaw(cellValue);
  let str = '';
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    str = Math.trunc(raw).toString();
  } else {
    str = String(raw ?? '').trim();
  }
  const digits = str.replace(/\D/g, '');
  if (!digits) return '';
  if (minPadLength > 0 && digits.length < minPadLength && digits.length >= minPadLength - 2) {
    return digits.padStart(minPadLength, '0');
  }
  return digits;
}

function cellToNumber(cellValue: ExcelJS.CellValue): number | null {
  const raw = extractCellRaw(cellValue);
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/Rp\.?/gi, '')
    .replace(/\s+/g, '');
  if (!cleaned) return null;
  // Support Indonesian thousand separator like 1.500.000
  const normalized =
    /^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)
      ? cleaned.replace(/\./g, '').replace(',', '.')
      : cleaned.replace(/,/g, '.');
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function formatDateToIso(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function normalizeExcelDateToIso(cellValue: ExcelJS.CellValue): string | null {
  const raw = extractCellRaw(cellValue);
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return formatDateToIso(raw);
  }
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 10000 && raw < 90000) {
    // Excel serial date (epoch 1899-12-30)
    const ms = Math.round((raw - 25569) * 86400 * 1000);
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) return formatDateToIso(d);
  }
  const str = String(raw ?? '').trim();
  if (!str) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const dmy = str.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (dmy) {
    const day = dmy[1].padStart(2, '0');
    const month = dmy[2].padStart(2, '0');
    const year = dmy[3];
    return `${year}-${month}-${day}`;
  }
  return null;
}

function normalizeHeaderKey(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function deriveQuarterFromIsoDate(isoDate: string): FinanceTransaction['quarter'] {
  const month = Number(isoDate.slice(5, 7));
  if (month <= 3) return 'TW 1';
  if (month <= 6) return 'TW 2';
  if (month <= 9) return 'TW 3';
  return 'TW 4';
}

function parseBooleanIndonesian(raw: string, fallback = false): boolean {
  const v = raw.trim().toLowerCase();
  if (!v) return fallback;
  if (['ya', 'y', 'true', '1', 'tampil', 'publik', 'aktif'].includes(v)) return true;
  if (['tidak', 'tdk', 'no', 'n', 'false', '0', 'sembunyi', 'privat'].includes(v)) return false;
  return fallback;
}

// ============================================================================
// Template Workbook Generator (Sheet 1: Data Import + Sheet 2: Panduan & Ref)
// ============================================================================

interface TemplateColumnDef {
  header: string;
  width: number;
  textFormat?: boolean;
}

function styleTemplateSheet(
  sheet: ExcelJS.Worksheet,
  columns: TemplateColumnDef[],
  sampleRows: (string | number)[][]
) {
  sheet.views = [{ state: 'frozen', ySplit: 1, showGridLines: true }];
  const headerRow = sheet.getRow(1);
  headerRow.height = 28;

  columns.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY_HEX } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: NAVY_HEX } },
      bottom: { style: 'medium', color: { argb: 'FFEAB308' } },
      left: { style: 'thin', color: { argb: 'FF334155' } },
      right: { style: 'thin', color: { argb: 'FF334155' } },
    };

    const sheetCol = sheet.getColumn(idx + 1);
    sheetCol.width = col.width;
    if (col.textFormat) {
      sheetCol.numFmt = '@';
    }
  });

  sampleRows.forEach((rowVals, rIdx) => {
    const row = sheet.getRow(2 + rIdx);
    row.height = 21;
    rowVals.forEach((val, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      const col = columns[cIdx];
      if (col?.textFormat) {
        cell.value = String(val);
        cell.numFmt = '@';
      } else {
        cell.value = val;
      }
      cell.font = { name: col?.textFormat ? 'Consolas' : 'Calibri', size: 10, color: { argb: 'FF1E293B' } };
      cell.border = {
        top: { style: 'thin', color: { argb: SUBTLE_BORDER_HEX } },
        bottom: { style: 'thin', color: { argb: SUBTLE_BORDER_HEX } },
        left: { style: 'thin', color: { argb: SUBTLE_BORDER_HEX } },
        right: { style: 'thin', color: { argb: SUBTLE_BORDER_HEX } },
      };
    });
  });
}

function addReferenceSection(
  sheet: ExcelJS.Worksheet,
  startRow: number,
  title: string,
  headers: string[],
  rows: (string | number)[][]
): number {
  const tRow = sheet.getRow(startRow);
  tRow.getCell(1).value = title;
  tRow.getCell(1).font = { name: 'Calibri', size: 11, bold: true, color: { argb: NAVY_HEX } };
  tRow.height = 22;

  const hRow = sheet.getRow(startRow + 1);
  hRow.height = 21;
  headers.forEach((h, i) => {
    const c = hRow.getCell(i + 1);
    c.value = h;
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY_HEX } };
  });

  rows.forEach((r, rIdx) => {
    const row = sheet.getRow(startRow + 2 + rIdx);
    row.height = 19;
    r.forEach((v, cIdx) => {
      const c = row.getCell(cIdx + 1);
      c.value = v;
      c.font = { name: 'Calibri', size: 10, color: { argb: 'FF334155' } };
      c.border = {
        top: { style: 'thin', color: { argb: SUBTLE_BORDER_HEX } },
        bottom: { style: 'thin', color: { argb: SUBTLE_BORDER_HEX } },
        left: { style: 'thin', color: { argb: SUBTLE_BORDER_HEX } },
        right: { style: 'thin', color: { argb: SUBTLE_BORDER_HEX } },
      };
    });
  });

  return startRow + rows.length + 3;
}

export async function buildImportTemplateWorkbook(
  entity: BulkImportEntity,
  db: DatabaseSchema
): Promise<{ buffer: Buffer; fileName: string }> {
  const cfg = BULK_IMPORT_REGISTRY[entity];
  const wb = new ExcelJS.Workbook();
  wb.creator = db.settings.schoolName;
  wb.created = new Date();

  const dataSheet = wb.addWorksheet('Data Import');
  const refSheet = wb.addWorksheet('Panduan & Referensi');
  refSheet.getColumn(1).width = 24;
  refSheet.getColumn(2).width = 34;
  refSheet.getColumn(3).width = 22;
  refSheet.getColumn(4).width = 18;

  const defaultClass = db.classrooms[0]?.name || 'VII-A';
  const sampleStudent1 = db.students[0];
  const sampleStudent2 = db.students[1] || db.students[0];
  const activeSemesterLabel = `${db.settings.activeSemester || 'Ganjil'} ${db.settings.spmbAcademicYear || '2026/2027'}`;

  let refCursor = 1;
  refSheet.getRow(refCursor).getCell(1).value = `PANDUAN IMPORT EXCEL — ${cfg.label.toUpperCase()}`;
  refSheet.getRow(refCursor).getCell(1).font = { name: 'Calibri', size: 12, bold: true, color: { argb: NAVY_HEX } };
  refCursor += 1;
  refSheet.getRow(refCursor).getCell(1).value = `Kunci pembaruan otomatis (Upsert): ${cfg.upsertKeyLabel}. Hapus atau timpa baris contoh di Sheet "Data Import" sebelum mengunggah.`;
  refSheet.getRow(refCursor).getCell(1).font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF475569' } };
  refCursor += 2;

  if (entity === 'students') {
    styleTemplateSheet(
      dataSheet,
      [
        { header: 'NISN', width: 16, textFormat: true },
        { header: 'Nama Lengkap', width: 28 },
        { header: 'Tanggal Lahir (YYYY-MM-DD)', width: 22, textFormat: true },
        { header: 'JK (L/P)', width: 10 },
        { header: 'Kelas', width: 12 },
        { header: 'Nama Orang Tua', width: 24 },
        { header: 'No HP / WA', width: 18, textFormat: true },
      ],
      [
        ['0149001101', 'Budi Santoso', '2013-08-14', 'L', defaultClass, 'Suherman', '081277001122'],
        ['0149001102', 'Nadia Putri', '2013-11-22', 'P', defaultClass, 'Siti Aminah', '082277003344'],
      ]
    );
    addReferenceSection(
      refSheet,
      refCursor,
      'Daftar Rombel / Kelas Aktif (Gunakan nama persis pada kolom Kelas)',
      ['Nama Kelas', 'Tingkat', 'Wali Kelas'],
      db.classrooms.map((c) => [c.name, c.gradeLevel, c.homeroomTeacherName])
    );
  } else if (entity === 'grades') {
    styleTemplateSheet(
      dataSheet,
      [
        { header: 'NISN', width: 16, textFormat: true },
        { header: 'Mata Pelajaran', width: 24 },
        { header: 'Semester', width: 20 },
        { header: 'Formatif (0-100)', width: 16 },
        { header: 'Sumatif (0-100)', width: 16 },
        { header: 'Nama Siswa (Referensi)', width: 26 },
      ],
      db.students.slice(0, 6).map((s) => [
        s.nisn,
        'Matematika',
        activeSemesterLabel,
        84,
        88,
        s.name,
      ])
    );
    addReferenceSection(
      refSheet,
      refCursor,
      'Daftar NISN Siswa Aktif (Referensi Pengisian)',
      ['NISN', 'Nama Siswa', 'Kelas'],
      db.students.map((s) => [s.nisn, s.name, s.classroomName])
    );
  } else if (entity === 'violations') {
    const firstType = db.violationTypes[0];
    styleTemplateSheet(
      dataSheet,
      [
        { header: 'NISN', width: 16, textFormat: true },
        { header: 'Kode / Jenis Pelanggaran', width: 28 },
        { header: 'Poin (Opsional / Negatif u/ Pembinaan)', width: 18 },
        { header: 'Tanggal (YYYY-MM-DD)', width: 20, textFormat: true },
        { header: 'Kronologi', width: 34 },
        { header: 'Tindak Lanjut', width: 28 },
      ],
      [
        [
          sampleStudent1?.nisn || '0128009101',
          firstType?.code || 'P01',
          firstType?.points ?? 5,
          new Date().toISOString().slice(0, 10),
          'Datang terlambat 15 menit setelah bel masuk.',
          'Teguran lisan & pencatatan piket',
        ],
        [
          sampleStudent2?.nisn || '0128009102',
          'PEMBINAAN',
          -5,
          new Date().toISOString().slice(0, 10),
          'Aktif membantu kerja bakti kebersihan kelas selama 2 pekan.',
          'Reduksi poin pembinaan positif BK',
        ],
      ]
    );
    refCursor = addReferenceSection(
      refSheet,
      refCursor,
      'Daftar Kode Pelanggaran Sekolah (Isi Kode pada kolom "Kode / Jenis Pelanggaran", atau ketik PEMBINAAN untuk pengurangan poin)',
      ['Kode', 'Uraian Pelanggaran', 'Tingkat', 'Poin Standar'],
      db.violationTypes.map((v) => [v.code, v.label, v.severity, v.points])
    );
    addReferenceSection(
      refSheet,
      refCursor,
      'Daftar NISN Siswa Aktif',
      ['NISN', 'Nama Siswa', 'Kelas'],
      db.students.map((s) => [s.nisn, s.name, s.classroomName])
    );
  } else if (entity === 'schedules') {
    styleTemplateSheet(
      dataSheet,
      [
        { header: 'Kelas', width: 12 },
        { header: 'Hari', width: 12 },
        { header: 'Jam Pelajaran', width: 18, textFormat: true },
        { header: 'Mata Pelajaran', width: 26 },
        { header: 'Nama Guru', width: 28 },
      ],
      [
        [defaultClass, 'Senin', '07:30 - 08:50', 'Matematika', db.teachers[1]?.name || 'Guru Matematika'],
        [defaultClass, 'Senin', '08:50 - 10:10', 'Bahasa Indonesia', db.teachers[2]?.name || 'Guru Bahasa Indonesia'],
      ]
    );
    refCursor = addReferenceSection(
      refSheet,
      refCursor,
      'Daftar Rombel / Kelas Aktif',
      ['Nama Kelas', 'Tingkat', 'Wali Kelas'],
      db.classrooms.map((c) => [c.name, c.gradeLevel, c.homeroomTeacherName])
    );
    addReferenceSection(
      refSheet,
      refCursor,
      'Hari yang Diizinkan',
      ['Hari'],
      VALID_DAYS.map((d) => [d])
    );
  } else if (entity === 'teachers') {
    styleTemplateSheet(
      dataSheet,
      [
        { header: 'Nama Lengkap', width: 28 },
        { header: 'Jabatan', width: 24 },
        { header: 'Mata Pelajaran / Tugas', width: 24 },
        { header: 'Label Singkat', width: 16 },
        { header: 'Kategori (mapel/wali/staf)', width: 22 },
        { header: 'NIP', width: 22, textFormat: true },
        { header: 'Tampilkan NIP Publik (Ya/Tidak)', width: 22 },
        { header: 'Pendidikan Terakhir', width: 24 },
      ],
      [
        [
          'Rina Marlina, S.Pd',
          'Guru Mata Pelajaran',
          'IPA Terpadu',
          'IPA',
          'mapel',
          '198804122019032005',
          'Ya',
          'S1 Pendidikan IPA',
        ],
      ]
    );
    addReferenceSection(
      refSheet,
      refCursor,
      'Kategori yang Diizinkan',
      ['Nilai Kategori', 'Keterangan'],
      [
        ['mapel', 'Guru Mata Pelajaran'],
        ['wali', 'Wali Kelas / Pembina'],
        ['staf', 'Staf Tata Usaha / Tenaga Kependidikan'],
      ]
    );
  } else if (entity === 'finance') {
    styleTemplateSheet(
      dataSheet,
      [
        { header: 'Tanggal (YYYY-MM-DD)', width: 20, textFormat: true },
        { header: 'Triwulan (TW 1-TW 4)', width: 16 },
        { header: 'Tahun Anggaran', width: 16 },
        { header: 'Jenis (PEMASUKAN/PENGELUARAN)', width: 24 },
        { header: 'Kategori', width: 24 },
        { header: 'Uraian Transaksi', width: 36 },
        { header: 'Nominal (Rp)', width: 18 },
        { header: 'Kode Bukti / Kuitansi', width: 22, textFormat: true },
      ],
      [
        [
          '2026-07-15',
          'TW 3',
          2026,
          'PEMASUKAN',
          'Dana BOS Reguler',
          'Pencairan Dana BOS Reguler Tahap II',
          42500000,
          'BOS-2026-TW3-01',
        ],
        [
          '2026-07-20',
          'TW 3',
          2026,
          'PENGELUARAN',
          'Sarana & Prasarana',
          'Pengadaan ATK dan kertas ulangan semester',
          3250000,
          'KWT-2026-071',
        ],
      ]
    );
    addReferenceSection(
      refSheet,
      refCursor,
      'Panduan Pengisian Transaksi Keuangan',
      ['Kolom', 'Aturan Pengisian'],
      [
        ['Triwulan', 'TW 1, TW 2, TW 3, atau TW 4 (bila kosong otomatis dihitung dari bulan Tanggal)'],
        ['Jenis', 'PEMASUKAN atau PENGELUARAN'],
        ['Nominal (Rp)', 'Angka bulat positif tanpa teks huruf (contoh: 3250000)'],
        ['Kode Bukti', 'Opsional. Bila diisi & sama dengan kuitansi lama, mode Upsert akan memperbarui transaksi tsb.'],
      ]
    );
  }

  const raw = await wb.xlsx.writeBuffer();
  return { buffer: Buffer.from(raw as ArrayBuffer), fileName: cfg.templateFileName };
}

// ============================================================================
// Parsing, Row Validation (Dry-Run Preview) & Atomic Commit
// ============================================================================

type ParsedOperation =
  | {
      entity: 'students';
      action: 'INSERT' | 'UPDATE';
      existingId?: string;
      data: Omit<Student, 'id'>;
    }
  | {
      entity: 'grades';
      action: 'INSERT' | 'UPDATE';
      existingId?: string;
      data: Omit<GradeRecord, 'id'>;
    }
  | {
      entity: 'violations';
      action: 'INSERT';
      data: Omit<StudentViolation, 'id' | 'recordedBy' | 'createdAt'>;
    }
  | {
      entity: 'schedules';
      action: 'INSERT' | 'UPDATE';
      existingId?: string;
      data: Omit<ScheduleItem, 'id'>;
    }
  | {
      entity: 'teachers';
      action: 'INSERT' | 'UPDATE';
      existingId?: string;
      data: Omit<Teacher, 'id'>;
    }
  | {
      entity: 'finance';
      action: 'INSERT' | 'UPDATE';
      existingId?: string;
      data: Omit<FinanceTransaction, 'id' | 'createdBy' | 'createdAt'>;
    };

export interface ParsedImportBundle {
  preview: BulkImportPreviewResponse;
  operations: ParsedOperation[];
}

function resolveColumnIndex(headerMap: Map<string, number>, aliases: string[]): number | undefined {
  for (const alias of aliases) {
    const found = headerMap.get(alias);
    if (found !== undefined) return found;
  }
  for (const [key, idx] of headerMap.entries()) {
    for (const alias of aliases) {
      if (key.includes(alias)) return idx;
    }
  }
  return undefined;
}

export async function parseAndValidateImportWorkbook(
  entity: BulkImportEntity,
  buffer: Buffer,
  db: DatabaseSchema,
  mode: BulkImportMode
): Promise<{ valid: true; bundle: ParsedImportBundle } | { valid: false; error: string }> {
  const cfg = BULK_IMPORT_REGISTRY[entity];
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(
      buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer
    );
  } catch {
    return {
      valid: false,
      error: 'Gagal membaca isi berkas Excel (.xlsx). Pastikan berkas tidak rusak atau diproteksi sandi.',
    };
  }

  const sheet = wb.worksheets[0];
  if (!sheet || sheet.rowCount < 2) {
    return {
      valid: false,
      error: 'Lembar pertama Excel tidak memiliki baris data. Unduh template resmi terlebih dahulu.',
    };
  }

  // Locate header row (row 1 by default; tolerate row 1..3 if user left a title row)
  const headerMap = new Map<string, number>();
  const headerRow = sheet.getRow(1);
  headerRow.eachCell({ includeEmpty: false }, (cell, colNum) => {
    const key = normalizeHeaderKey(cellToString(cell.value));
    if (key && !headerMap.has(key)) {
      headerMap.set(key, colNum);
    }
  });
  if (headerMap.size === 0) {
    return { valid: false, error: 'Baris judul kolom (baris 1) pada Excel kosong.' };
  }

  // Build quick lookup maps from current DB
  const classroomsByKey = new Map(
    db.classrooms.map((c) => [c.name.trim().toLowerCase().replace(/\s+/g, ''), c])
  );
  const studentsByNisn = new Map(db.students.map((s) => [s.nisn.trim(), s]));
  const violationTypesByCode = new Map(
    db.violationTypes.map((v) => [v.code.trim().toUpperCase(), v])
  );
  const violationTypesByLabel = new Map(
    db.violationTypes.map((v) => [v.label.trim().toLowerCase(), v])
  );

  // Track keys already seen inside the same uploaded file to prevent intra-file duplicates
  const seenBatchKeys = new Set<string>();

  const previewRows: BulkImportPreviewRow[] = [];
  const operations: ParsedOperation[] = [];
  let totalRows = 0;
  let insertCount = 0;
  let updateCount = 0;
  let skipCount = 0;
  let errorCount = 0;

  const lastRow = Math.min(sheet.rowCount, MAX_IMPORT_ROWS + 1);
  const defaultSemester = `${db.settings.activeSemester || 'Ganjil'} ${db.settings.spmbAcademicYear || '2026/2027'}`;

  for (let rowNum = 2; rowNum <= lastRow; rowNum++) {
    const row = sheet.getRow(rowNum);
    // Skip completely blank rows
    let hasAnyValue = false;
    row.eachCell({ includeEmpty: false }, (cell) => {
      if (cellToString(cell.value)) hasAnyValue = true;
    });
    if (!hasAnyValue) continue;

    totalRows += 1;
    const getCell = (aliases: string[]) => {
      const col = resolveColumnIndex(headerMap, aliases);
      return col ? row.getCell(col).value : '';
    };

    const pushRow = (
      status: BulkImportPreviewRow['status'],
      primaryLabel: string,
      secondaryLabel: string,
      message: string
    ) => {
      if (status === 'INSERT') insertCount += 1;
      else if (status === 'UPDATE') updateCount += 1;
      else if (status === 'SKIP') skipCount += 1;
      else errorCount += 1;

      if (previewRows.length < PREVIEW_ROW_CAP) {
        previewRows.push({ rowNumber: rowNum, status, primaryLabel, secondaryLabel, message });
      }
    };

    if (entity === 'students') {
      const nisn = cellToDigits(getCell(['nisn']), 10);
      const name = sanitizeSpreadsheetText(cellToString(getCell(['nama_lengkap', 'nama_siswa', 'nama'])));
      const birthDate = normalizeExcelDateToIso(getCell(['tanggal_lahir', 'tgl_lahir', 'lahir']));
      const rawGender = cellToString(getCell(['jk', 'jenis_kelamin', 'gender'])).toUpperCase();
      const gender: 'L' | 'P' = rawGender.startsWith('P') || rawGender === 'W' ? 'P' : 'L';
      const rawClass = cellToString(getCell(['kelas', 'rombel']));
      const parentName = sanitizeSpreadsheetText(cellToString(getCell(['nama_orang_tua', 'orang_tua', 'wali'])));
      const parentPhone = cellToString(getCell(['no_hp_wa', 'no_hp', 'telepon', 'hp', 'wa'])).replace(/[^\d+\-\s()]/g, '').trim();

      const cls = classroomsByKey.get(rawClass.trim().toLowerCase().replace(/^kelas\s*/i, '').replace(/\s+/g, ''));
      const errs: string[] = [];
      if (!/^\d{8,12}$/.test(nisn)) errs.push('NISN wajib 8–12 digit angka');
      if (name.length < 2) errs.push('Nama lengkap wajib diisi');
      if (!birthDate) errs.push('Tanggal lahir tidak valid (gunakan YYYY-MM-DD)');
      if (!cls) errs.push(`Kelas "${rawClass || '-'}" tidak ada di daftar rombel aktif`);

      if (errs.length > 0) {
        pushRow('ERROR', name || nisn || `Baris ${rowNum}`, rawClass || '—', errs.join('; '));
        continue;
      }

      if (seenBatchKeys.has(nisn)) {
        pushRow('SKIP', `${name} (${nisn})`, `Kelas ${cls!.name}`, 'Duplikat NISN di dalam berkas Excel yang sama (dilewati).');
        continue;
      }
      seenBatchKeys.add(nisn);

      const existing = studentsByNisn.get(nisn);
      if (existing) {
        if (mode === 'insert_only') {
          pushRow('SKIP', `${name} (${nisn})`, `Kelas ${cls!.name}`, 'NISN sudah terdaftar (dilewati sesuai mode Hanya Tambah Baru).');
          continue;
        }
        operations.push({
          entity: 'students',
          action: 'UPDATE',
          existingId: existing.id,
          data: {
            nisn,
            name: name.slice(0, 100),
            birthDate: birthDate!,
            gender,
            classroomId: cls!.id,
            classroomName: cls!.name,
            parentName: (parentName || existing.parentName || 'Wali Murid').slice(0, 100),
            parentPhone: (parentPhone || existing.parentPhone || '').slice(0, 24),
          },
        });
        pushRow('UPDATE', `${name} (${nisn})`, `Kelas ${cls!.name}`, 'Memperbarui data induk siswa yang sudah ada.');
      } else {
        operations.push({
          entity: 'students',
          action: 'INSERT',
          data: {
            nisn,
            name: name.slice(0, 100),
            birthDate: birthDate!,
            gender,
            classroomId: cls!.id,
            classroomName: cls!.name,
            parentName: (parentName || 'Wali Murid').slice(0, 100),
            parentPhone: parentPhone.slice(0, 24),
          },
        });
        pushRow('INSERT', `${name} (${nisn})`, `Kelas ${cls!.name}`, 'Menambahkan siswa baru ke data induk.');
      }
    } else if (entity === 'grades') {
      const nisn = cellToDigits(getCell(['nisn']), 10);
      const subject = sanitizeSpreadsheetText(cellToString(getCell(['mata_pelajaran', 'mapel'])));
      const semester = sanitizeSpreadsheetText(cellToString(getCell(['semester'])) || defaultSemester);
      const formative = cellToNumber(getCell(['formatif', 'nilai_formatif']));
      const summative = cellToNumber(getCell(['sumatif', 'nilai_sumatif']));

      const stu = studentsByNisn.get(nisn);
      const errs: string[] = [];
      if (!stu) errs.push(`NISN "${nisn || '-'}" tidak ditemukan di data induk siswa`);
      if (subject.length < 2) errs.push('Mata pelajaran wajib diisi');
      if (formative === null || formative < 0 || formative > 100) errs.push('Nilai formatif harus angka 0–100');
      if (summative === null || summative < 0 || summative > 100) errs.push('Nilai sumatif harus angka 0–100');

      if (errs.length > 0) {
        pushRow('ERROR', stu ? `${stu.name} (${nisn})` : nisn || `Baris ${rowNum}`, subject || '—', errs.join('; '));
        continue;
      }

      const key = `${stu!.id}::${subject.toLowerCase()}::${semester.toLowerCase()}`;
      if (seenBatchKeys.has(key)) {
        pushRow('SKIP', `${stu!.name} · ${subject}`, semester, 'Duplikat nilai siswa & mapel pada berkas yang sama.');
        continue;
      }
      seenBatchKeys.add(key);

      const { finalScore, predicate } = computeFinalGrade(formative!, summative!);
      const existing = db.grades.find(
        (g) =>
          g.studentId === stu!.id &&
          g.subject.toLowerCase() === subject.toLowerCase() &&
          g.semester.toLowerCase() === semester.toLowerCase()
      );
      if (existing && mode === 'insert_only') {
        pushRow('SKIP', `${stu!.name} · ${subject}`, `Akhir ${finalScore} (${predicate})`, 'Nilai sudah ada (dilewati sesuai mode Hanya Tambah Baru).');
        continue;
      }

      operations.push({
        entity: 'grades',
        action: existing ? 'UPDATE' : 'INSERT',
        existingId: existing?.id,
        data: {
          studentId: stu!.id,
          subject: subject.slice(0, 80),
          semester: semester.slice(0, 40),
          formative: Math.round(formative!),
          summative: Math.round(summative!),
          finalScore,
          predicate,
          updatedAt: new Date().toISOString(),
        },
      });
      pushRow(
        existing ? 'UPDATE' : 'INSERT',
        `${stu!.name} · ${subject}`,
        `Formatif ${Math.round(formative!)} / Sumatif ${Math.round(summative!)} → ${finalScore} (${predicate})`,
        existing ? 'Memperbarui nilai siswa pada semester ini.' : 'Menambahkan catatan nilai baru.'
      );
    } else if (entity === 'violations') {
      const nisn = cellToDigits(getCell(['nisn']), 10);
      const rawType = sanitizeSpreadsheetText(
        cellToString(getCell(['kode_jenis_pelanggaran', 'kode_pelanggaran', 'jenis_pelanggaran', 'pelanggaran', 'kode']))
      );
      const rawPoints = cellToNumber(getCell(['poin']));
      const date = normalizeExcelDateToIso(getCell(['tanggal', 'tgl'])) || new Date().toISOString().slice(0, 10);
      const chronology = sanitizeSpreadsheetText(cellToString(getCell(['kronologi', 'uraian', 'keterangan'])));
      const followUpAction = sanitizeSpreadsheetText(cellToString(getCell(['tindak_lanjut', 'pembinaan'])));

      const stu = studentsByNisn.get(nisn);
      const matchedType =
        violationTypesByCode.get(rawType.toUpperCase()) ||
        violationTypesByLabel.get(rawType.toLowerCase());
      const isMerit =
        rawType.toUpperCase() === 'PEMBINAAN' ||
        rawType.toLowerCase().includes('reduksi') ||
        (rawPoints !== null && rawPoints < 0);

      const errs: string[] = [];
      if (!stu) errs.push(`NISN "${nisn || '-'}" tidak ditemukan di data induk siswa`);
      if (!rawType && !isMerit) errs.push('Kode / jenis pelanggaran wajib diisi');

      let points: number;
      let violationLabel: string;
      let violationTypeId: string;
      let severity: ViolationSeverity = 'RINGAN';

      if (isMerit) {
        points = rawPoints !== null ? -Math.abs(Math.round(rawPoints)) : -5;
        if (points === 0 || points < -100) errs.push('Poin reduksi pembinaan harus antara -1 sampai -100');
        violationLabel = rawType && rawType.toUpperCase() !== 'PEMBINAAN'
          ? rawType
          : 'Reduksi Poin Pembinaan Positif';
        violationTypeId = 'merit-reduction';
        severity = 'RINGAN';
      } else if (matchedType) {
        points = rawPoints !== null && rawPoints > 0 ? Math.round(rawPoints) : matchedType.points;
        violationLabel = matchedType.label;
        violationTypeId = matchedType.id;
        severity = matchedType.severity;
      } else {
        points = rawPoints !== null ? Math.round(rawPoints) : 0;
        if (points <= 0 || points > 100) {
          errs.push(`Kode "${rawType}" tidak ada di master; isi kolom Poin (1–100) atau gunakan kode resmi`);
        }
        violationLabel = rawType;
        violationTypeId = 'custom-import';
        severity = points >= 30 ? 'BERAT' : points >= 15 ? 'SEDANG' : 'RINGAN';
      }

      if (errs.length > 0) {
        pushRow('ERROR', stu ? `${stu.name} (${nisn})` : nisn || `Baris ${rowNum}`, rawType || '—', errs.join('; '));
        continue;
      }

      // Guard against identical duplicate violation on the exact same student/date/label
      const dedupKey = `${stu!.id}::${date}::${violationLabel.toLowerCase()}::${points}`;
      const alreadyExists = db.studentViolations.some(
        (v) =>
          v.studentId === stu!.id &&
          v.date === date &&
          v.violationLabel.toLowerCase() === violationLabel.toLowerCase() &&
          v.points === points
      );
      if (alreadyExists || seenBatchKeys.has(dedupKey)) {
        pushRow(
          'SKIP',
          `${stu!.name} · ${violationLabel}`,
          `${date} (${points > 0 ? `+${points}` : points} poin)`,
          'Catatan pelanggaran/pembinaan identik pada tanggal yang sama sudah tercatat.'
        );
        continue;
      }
      seenBatchKeys.add(dedupKey);

      operations.push({
        entity: 'violations',
        action: 'INSERT',
        data: {
          studentId: stu!.id,
          studentName: stu!.name,
          classroomName: stu!.classroomName,
          violationTypeId,
          violationLabel: violationLabel.slice(0, 120),
          severity,
          points,
          date,
          chronology: (chronology || 'Dicatat melalui impor Excel BK.').slice(0, 300),
          followUpAction: (followUpAction || (isMerit ? 'Apresiasi pembinaan positif' : 'Pembinaan Wali Kelas / BK')).slice(0, 200),
        },
      });
      pushRow(
        'INSERT',
        `${stu!.name} (${stu!.classroomName})`,
        `${violationLabel} · ${points > 0 ? `+${points}` : points} poin (${date})`,
        isMerit ? 'Menambahkan reduksi poin pembinaan.' : 'Menambahkan catatan poin pelanggaran.'
      );
    } else if (entity === 'schedules') {
      const rawClass = cellToString(getCell(['kelas', 'rombel']));
      const rawDay = cellToString(getCell(['hari']));
      const timeSlot = sanitizeSpreadsheetText(cellToString(getCell(['jam_pelajaran', 'jam', 'waktu'])));
      const subject = sanitizeSpreadsheetText(cellToString(getCell(['mata_pelajaran', 'mapel'])));
      const teacherName = sanitizeSpreadsheetText(cellToString(getCell(['nama_guru', 'guru'])));

      const cls = classroomsByKey.get(rawClass.trim().toLowerCase().replace(/^kelas\s*/i, '').replace(/\s+/g, ''));
      const matchedDay = VALID_DAYS.find((d) => d.toLowerCase() === rawDay.trim().toLowerCase());

      const errs: string[] = [];
      if (!cls) errs.push(`Kelas "${rawClass || '-'}" tidak ditemukan`);
      if (!matchedDay) errs.push(`Hari "${rawDay || '-'}" harus Senin–Sabtu`);
      if (timeSlot.length < 3) errs.push('Jam pelajaran wajib diisi');
      if (subject.length < 2) errs.push('Mata pelajaran wajib diisi');
      if (teacherName.length < 2) errs.push('Nama guru wajib diisi');

      if (errs.length > 0) {
        pushRow('ERROR', `${rawClass || '-'} · ${rawDay || '-'}`, subject || '—', errs.join('; '));
        continue;
      }

      const key = `${cls!.id}::${matchedDay!}::${timeSlot.toLowerCase()}`;
      if (seenBatchKeys.has(key)) {
        pushRow('SKIP', `${cls!.name} · ${matchedDay} ${timeSlot}`, subject, 'Slot jam pelajaran ganda dalam berkas yang sama.');
        continue;
      }
      seenBatchKeys.add(key);

      const existing = db.schedules.find(
        (s) =>
          s.classroomId === cls!.id &&
          s.day === matchedDay &&
          s.timeSlot.trim().toLowerCase() === timeSlot.toLowerCase()
      );
      if (existing && mode === 'insert_only') {
        pushRow('SKIP', `${cls!.name} · ${matchedDay} ${timeSlot}`, subject, 'Slot jadwal sudah terisi (dilewati sesuai mode Hanya Tambah Baru).');
        continue;
      }

      operations.push({
        entity: 'schedules',
        action: existing ? 'UPDATE' : 'INSERT',
        existingId: existing?.id,
        data: {
          classroomId: cls!.id,
          day: matchedDay!,
          timeSlot: timeSlot.slice(0, 40),
          subject: subject.slice(0, 80),
          teacherName: teacherName.slice(0, 100),
        },
      });
      pushRow(
        existing ? 'UPDATE' : 'INSERT',
        `${cls!.name} · ${matchedDay} (${timeSlot})`,
        `${subject} — ${teacherName}`,
        existing ? 'Memperbarui slot jadwal pelajaran yang ada.' : 'Menambahkan slot jadwal baru.'
      );
    } else if (entity === 'teachers') {
      const name = sanitizeSpreadsheetText(cellToString(getCell(['nama_lengkap', 'nama_guru', 'nama'])));
      const role = sanitizeSpreadsheetText(cellToString(getCell(['jabatan', 'peran'])));
      const subject = sanitizeSpreadsheetText(cellToString(getCell(['mata_pelajaran_tugas', 'mata_pelajaran', 'mapel', 'tugas'])));
      const badge = sanitizeSpreadsheetText(cellToString(getCell(['label_singkat', 'badge', 'label'])));
      const rawCat = cellToString(getCell(['kategori'])).trim().toLowerCase() as TeacherCategory;
      const category: TeacherCategory = VALID_TEACHER_CATEGORIES.includes(rawCat) ? rawCat : 'mapel';
      const nip = cellToDigits(getCell(['nip']));
      const showNipPublic = parseBooleanIndonesian(cellToString(getCell(['tampilkan_nip_publik', 'tampilkan_nip', 'nip_publik'])), false);
      const education = sanitizeSpreadsheetText(cellToString(getCell(['pendidikan_terakhir', 'pendidikan'])));

      const errs: string[] = [];
      if (name.length < 2) errs.push('Nama lengkap guru/staf wajib diisi');
      if (role.length < 2) errs.push('Jabatan / peran wajib diisi');

      if (errs.length > 0) {
        pushRow('ERROR', name || `Baris ${rowNum}`, role || '—', errs.join('; '));
        continue;
      }

      const key = nip ? `nip:${nip}` : `name:${name.toLowerCase()}`;
      if (seenBatchKeys.has(key)) {
        pushRow('SKIP', name, role, 'Duplikat guru/staf dalam berkas yang sama.');
        continue;
      }
      seenBatchKeys.add(key);

      const existing = db.teachers.find(
        (t) =>
          (nip && t.nip.replace(/\D/g, '') === nip) ||
          t.name.trim().toLowerCase() === name.toLowerCase()
      );
      if (existing && mode === 'insert_only') {
        pushRow('SKIP', name, role, 'Data guru/staf sudah ada (dilewati sesuai mode Hanya Tambah Baru).');
        continue;
      }

      operations.push({
        entity: 'teachers',
        action: existing ? 'UPDATE' : 'INSERT',
        existingId: existing?.id,
        data: {
          name: name.slice(0, 100),
          role: role.slice(0, 80),
          subject: (subject || existing?.subject || role).slice(0, 80),
          badge: (badge || existing?.badge || subject || role).slice(0, 30),
          category,
          nip: nip || existing?.nip || '-',
          showNipPublic,
          education: (education || existing?.education || 'S1').slice(0, 80),
          ...(existing?.photo ? { photo: existing.photo } : {}),
        },
      });
      pushRow(
        existing ? 'UPDATE' : 'INSERT',
        name,
        `${role} · ${category.toUpperCase()}`,
        existing ? 'Memperbarui profil guru/staf yang sudah terdaftar.' : 'Menambahkan guru/staf baru ke direktori.'
      );
    } else if (entity === 'finance') {
      const date = normalizeExcelDateToIso(getCell(['tanggal', 'tgl']));
      const rawQuarter = cellToString(getCell(['triwulan', 'tw'])).toUpperCase().replace(/^TW(\d)$/, 'TW $1') as FinanceTransaction['quarter'];
      const fiscalYearNum = cellToNumber(getCell(['tahun_anggaran', 'tahun']));
      const rawType = cellToString(getCell(['jenis', 'tipe'])).trim().toUpperCase();
      const category = sanitizeSpreadsheetText(cellToString(getCell(['kategori'])));
      const description = sanitizeSpreadsheetText(cellToString(getCell(['uraian_transaksi', 'uraian', 'keterangan', 'deskripsi'])));
      const amount = cellToNumber(getCell(['nominal', 'jumlah', 'nilai']));
      const receiptCode = sanitizeSpreadsheetText(cellToString(getCell(['kode_bukti_kuitansi', 'kode_bukti', 'kuitansi', 'no_bukti'])));

      const errs: string[] = [];
      if (!date) errs.push('Tanggal transaksi tidak valid (gunakan YYYY-MM-DD)');
      const txType: FinanceType | null =
        rawType === 'PEMASUKAN' || rawType === 'MASUK'
          ? 'PEMASUKAN'
          : rawType === 'PENGELUARAN' || rawType === 'KELUAR'
            ? 'PENGELUARAN'
            : null;
      if (!txType) errs.push('Jenis wajib PEMASUKAN atau PENGELUARAN');
      if (category.length < 2) errs.push('Kategori transaksi wajib diisi');
      if (description.length < 3) errs.push('Uraian transaksi wajib diisi');
      if (amount === null || amount <= 0) errs.push('Nominal harus angka positif (> 0)');

      if (errs.length > 0) {
        pushRow('ERROR', description || category || `Baris ${rowNum}`, date || '—', errs.join('; '));
        continue;
      }

      const quarter = VALID_QUARTERS.includes(rawQuarter)
        ? rawQuarter
        : deriveQuarterFromIsoDate(date!);
      const fiscalYear =
        fiscalYearNum && fiscalYearNum >= 2020 && fiscalYearNum <= 2100
          ? Math.round(fiscalYearNum)
          : Number(date!.slice(0, 4));

      const receiptKey = receiptCode ? receiptCode.toLowerCase() : '';
      if (receiptKey && seenBatchKeys.has(receiptKey)) {
        pushRow('SKIP', description, `Kode ${receiptCode}`, 'Duplikat kode bukti dalam berkas yang sama.');
        continue;
      }
      if (receiptKey) seenBatchKeys.add(receiptKey);

      const existing = receiptKey
        ? db.financeTransactions.find((t) => (t.receiptCode || '').trim().toLowerCase() === receiptKey)
        : undefined;
      if (existing && mode === 'insert_only') {
        pushRow('SKIP', description, `Kode ${receiptCode}`, 'Kode bukti sudah tercatat (dilewati sesuai mode Hanya Tambah Baru).');
        continue;
      }

      operations.push({
        entity: 'finance',
        action: existing ? 'UPDATE' : 'INSERT',
        existingId: existing?.id,
        data: {
          date: date!,
          quarter,
          fiscalYear,
          type: txType!,
          category: category.slice(0, 80),
          description: description.slice(0, 200),
          amount: Math.round(amount!),
          ...(receiptCode ? { receiptCode: receiptCode.slice(0, 60) } : {}),
        },
      });
      pushRow(
        existing ? 'UPDATE' : 'INSERT',
        `${txType} · ${category}`,
        `Rp ${Math.round(amount!).toLocaleString('id-ID')} (${date})`,
        existing ? `Memperbarui transaksi berkode ${receiptCode}.` : 'Menambahkan transaksi kas/BOS baru.'
      );
    }
  }

  if (totalRows === 0) {
    return { valid: false, error: 'Tidak ditemukan baris data terisi pada berkas Excel tersebut.' };
  }

  return {
    valid: true,
    bundle: {
      preview: {
        entity,
        entityLabel: cfg.label,
        mode,
        summary: {
          totalRows,
          insertCount,
          updateCount,
          skipCount,
          errorCount,
          validCount: insertCount + updateCount,
        },
        rows: previewRows,
        truncated: totalRows > PREVIEW_ROW_CAP,
      },
      operations,
    },
  };
}

export function commitBulkImportOperations(params: {
  entity: BulkImportEntity;
  mode: BulkImportMode;
  bundle: ParsedImportBundle;
  db: DatabaseSchema;
  actorName: string;
  actorRoles: StaffRole[];
  createId: (prefix: string) => string;
}): BulkImportCommitResponse {
  const { entity, mode, bundle, db, actorName, actorRoles, createId } = params;
  const cfg = BULK_IMPORT_REGISTRY[entity];
  const now = new Date().toISOString();

  let inserted = 0;
  let updated = 0;
  const affectedViolationStudentIds = new Set<string>();

  for (const op of bundle.operations) {
    if (op.entity === 'students') {
      if (op.action === 'UPDATE' && op.existingId) {
        const idx = db.students.findIndex((s) => s.id === op.existingId);
        if (idx !== -1) {
          db.students[idx] = { id: op.existingId, ...op.data };
          updated += 1;
        }
      } else {
        db.students.push({ id: createId('stu'), ...op.data });
        inserted += 1;
      }
    } else if (op.entity === 'grades') {
      if (op.action === 'UPDATE' && op.existingId) {
        const idx = db.grades.findIndex((g) => g.id === op.existingId);
        if (idx !== -1) {
          db.grades[idx] = { id: op.existingId, ...op.data };
          updated += 1;
        }
      } else {
        db.grades.push({ id: createId('grd'), ...op.data });
        inserted += 1;
      }
    } else if (op.entity === 'violations') {
      db.studentViolations.unshift({
        id: createId('vio'),
        ...op.data,
        recordedBy: actorName,
        createdAt: now,
      });
      affectedViolationStudentIds.add(op.data.studentId);
      inserted += 1;
    } else if (op.entity === 'schedules') {
      if (op.action === 'UPDATE' && op.existingId) {
        const idx = db.schedules.findIndex((s) => s.id === op.existingId);
        if (idx !== -1) {
          db.schedules[idx] = { id: op.existingId, ...op.data };
          updated += 1;
        }
      } else {
        db.schedules.push({ id: createId('sch'), ...op.data });
        inserted += 1;
      }
    } else if (op.entity === 'teachers') {
      if (op.action === 'UPDATE' && op.existingId) {
        const idx = db.teachers.findIndex((t) => t.id === op.existingId);
        if (idx !== -1) {
          db.teachers[idx] = { id: op.existingId, ...op.data };
          updated += 1;
        }
      } else {
        db.teachers.push({ id: createId('tch'), ...op.data });
        inserted += 1;
      }
    } else if (op.entity === 'finance') {
      if (op.action === 'UPDATE' && op.existingId) {
        const idx = db.financeTransactions.findIndex((t) => t.id === op.existingId);
        if (idx !== -1) {
          const existing = db.financeTransactions[idx];
          db.financeTransactions[idx] = {
            ...existing,
            ...op.data,
          };
          updated += 1;
        }
      } else {
        db.financeTransactions.unshift({
          id: createId('fin'),
          ...op.data,
          createdBy: actorName,
          createdAt: now,
        });
        inserted += 1;
      }
    }
  }

  // Automatic BK discipline threshold check after bulk violation import
  for (const stuId of affectedViolationStudentIds) {
    const stu = db.students.find((s) => s.id === stuId);
    if (!stu) continue;
    const stuRecords = db.studentViolations.filter((v) => v.studentId === stuId);
    const evalRes = evaluateStudentDiscipline(stuRecords);
    if (evalRes.level !== 'AMAN') {
      db.pushNotifications.unshift({
        id: createId('push'),
        title: `Peringatan Poin Kedisiplinan: ${stu.name}`,
        message: `Total poin ${stu.name} (${stu.classroomName}) mencapai ${evalRes.totalPoints} poin — status: ${evalRes.label}. ${evalRes.recommendation}`,
        segment: 'ORANG_TUA',
        triggerType: 'AUTO_VIOLATION',
        targetStudentId: stu.id,
        sentBy: actorName,
        sentAt: now,
        deliveredCount: 1,
      });
    }
  }

  const skipped = bundle.preview.summary.skipCount;
  const errors = bundle.preview.summary.errorCount;

  appendAuditLog(db, {
    actorName,
    actorRoles,
    module: cfg.moduleName,
    action: `IMPOR_XLSX_${entity.toUpperCase()}`,
    detail: `Impor Excel ${cfg.label} (${mode}): ${inserted} baru, ${updated} diperbarui, ${skipped} dilewati, ${errors} galat.`,
  });

  const parts: string[] = [];
  if (inserted > 0) parts.push(`${inserted} data baru ditambahkan`);
  if (updated > 0) parts.push(`${updated} data diperbarui`);
  if (skipped > 0) parts.push(`${skipped} dilewati`);
  if (errors > 0) parts.push(`${errors} baris galat diabaikan`);

  return {
    entity,
    entityLabel: cfg.label,
    mode,
    inserted,
    updated,
    skipped,
    errors,
    message: `Impor Excel ${cfg.label} selesai: ${parts.join(', ')}.`,
  };
}
