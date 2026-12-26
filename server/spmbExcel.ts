import ExcelJS from 'exceljs';
import type { SpmbPathway, SpmbRegistration, SpmbStatus } from '../src/types';
import {
  evaluateSpmbCompleteness,
  sanitizeSpreadsheetText,
  type SpmbWithMeta,
} from '../src/lib/schoolLogic';

export interface SpmbWorkbookOptions {
  items: SpmbWithMeta[];
  schoolName: string;
  npsn: string;
  academicYear: string;
  filterLabel: string;
  exportedBy: string;
  exportedAt?: Date;
}

interface ColumnSpec {
  header: string;
  key: string;
  minWidth: number;
  maxWidth: number;
  textFormat?: boolean;
  align?: 'left' | 'center' | 'right';
}

const NAVY_HEX = 'FF0B2559';
const BANTAN_HEX = 'FF165BD8';
const SLATE_NAVY_HEX = 'FF1E3A5F';
const LEAF_HEX = 'FF15803D';
const ZEBRA_HEX = 'FFF8FAFC';
const SUBTLE_BORDER_HEX = 'FFCBD5E1';
const HEADER_BORDER_HEX = 'FF1E3A8A';

const DAPODIK_COLUMNS: readonly ColumnSpec[] = [
  // Group A: Administrasi SPMB (cols 1-7; cols 1-3 frozen)
  { header: 'No', key: 'no', minWidth: 6, maxWidth: 8, align: 'center' },
  { header: 'No. Registrasi', key: 'registrationNumber', minWidth: 18, maxWidth: 22, textFormat: true, align: 'center' },
  { header: 'Nama Lengkap Siswa', key: 'studentName', minWidth: 24, maxWidth: 34 },
  { header: 'Jalur Pendaftaran', key: 'pathway', minWidth: 18, maxWidth: 24 },
  { header: 'Status Verifikasi', key: 'statusLabel', minWidth: 20, maxWidth: 24, align: 'center' },
  { header: 'Kelengkapan Berkas', key: 'completenessLabel', minWidth: 22, maxWidth: 30 },
  { header: 'Catatan Panitia', key: 'reviewNote', minWidth: 22, maxWidth: 36 },

  // Group B: Identitas Calon Peserta Didik F-PD (cols 8-20)
  { header: 'JK', key: 'gender', minWidth: 6, maxWidth: 8, align: 'center' },
  { header: 'NISN', key: 'nisn', minWidth: 14, maxWidth: 16, textFormat: true, align: 'center' },
  { header: 'NIK Siswa (16 Digit)', key: 'nik', minWidth: 20, maxWidth: 22, textFormat: true, align: 'center' },
  { header: 'Nomor KK (16 Digit)', key: 'kkNumber', minWidth: 20, maxWidth: 22, textFormat: true, align: 'center' },
  { header: 'Tempat Lahir', key: 'birthPlace', minWidth: 16, maxWidth: 24 },
  { header: 'Tanggal Lahir', key: 'birthDate', minWidth: 14, maxWidth: 16, textFormat: true, align: 'center' },
  { header: 'Agama', key: 'religion', minWidth: 14, maxWidth: 20 },
  { header: 'Anak Ke', key: 'birthOrder', minWidth: 10, maxWidth: 12, align: 'center' },
  { header: 'Jml Saudara', key: 'siblingsCount', minWidth: 12, maxWidth: 14, align: 'center' },
  { header: 'No. Reg Akta Lahir', key: 'birthCertRegNo', minWidth: 20, maxWidth: 26, textFormat: true },
  { header: 'No. KIP / PKH / KKS', key: 'kpsPkhKipNumber', minWidth: 18, maxWidth: 24, textFormat: true },
  { header: 'Asal SD / MI', key: 'originSchool', minWidth: 22, maxWidth: 32 },
  { header: 'NPSN Asal', key: 'originSchoolNpsn', minWidth: 13, maxWidth: 16, textFormat: true, align: 'center' },

  // Group C: Alamat Domisili & Data Periodik (cols 21-32)
  { header: 'Alamat Jalan / Dusun', key: 'address', minWidth: 26, maxWidth: 38 },
  { header: 'RT', key: 'rt', minWidth: 7, maxWidth: 9, textFormat: true, align: 'center' },
  { header: 'RW', key: 'rw', minWidth: 7, maxWidth: 9, textFormat: true, align: 'center' },
  { header: 'Desa / Kelurahan', key: 'village', minWidth: 18, maxWidth: 26 },
  { header: 'Kecamatan', key: 'district', minWidth: 16, maxWidth: 24 },
  { header: 'Kode Pos', key: 'postalCode', minWidth: 11, maxWidth: 13, textFormat: true, align: 'center' },
  { header: 'Tempat Tinggal', key: 'residenceType', minWidth: 18, maxWidth: 24 },
  { header: 'Moda Transportasi', key: 'transportMode', minWidth: 20, maxWidth: 28 },
  { header: 'Jarak (km)', key: 'distanceToSchoolKm', minWidth: 12, maxWidth: 14, align: 'right' },
  { header: 'Waktu Tempuh (mnt)', key: 'travelTimeMinutes', minWidth: 16, maxWidth: 18, align: 'right' },
  { header: 'Tinggi (cm)', key: 'heightCm', minWidth: 12, maxWidth: 14, align: 'right' },
  { header: 'Berat (kg)', key: 'weightKg', minWidth: 12, maxWidth: 14, align: 'right' },

  // Group D: Data Orang Tua / Wali & Kontak (cols 33-46)
  { header: 'Nama Ayah Kandung', key: 'fatherName', minWidth: 22, maxWidth: 30 },
  { header: 'NIK Ayah', key: 'fatherNik', minWidth: 20, maxWidth: 22, textFormat: true, align: 'center' },
  { header: 'Thn Lahir Ayah', key: 'fatherBirthYear', minWidth: 14, maxWidth: 16, textFormat: true, align: 'center' },
  { header: 'Pendidikan Ayah', key: 'fatherEducation', minWidth: 16, maxWidth: 22 },
  { header: 'Pekerjaan Ayah', key: 'fatherOccupation', minWidth: 18, maxWidth: 26 },
  { header: 'Penghasilan Ayah', key: 'fatherIncome', minWidth: 22, maxWidth: 28 },
  { header: 'Nama Ibu Kandung', key: 'motherName', minWidth: 22, maxWidth: 30 },
  { header: 'NIK Ibu', key: 'motherNik', minWidth: 20, maxWidth: 22, textFormat: true, align: 'center' },
  { header: 'Thn Lahir Ibu', key: 'motherBirthYear', minWidth: 14, maxWidth: 16, textFormat: true, align: 'center' },
  { header: 'Pendidikan Ibu', key: 'motherEducation', minWidth: 16, maxWidth: 22 },
  { header: 'Pekerjaan Ibu', key: 'motherOccupation', minWidth: 18, maxWidth: 26 },
  { header: 'Penghasilan Ibu', key: 'motherIncome', minWidth: 22, maxWidth: 28 },
  { header: 'Nama Wali', key: 'guardianName', minWidth: 18, maxWidth: 28 },
  { header: 'No. HP / WhatsApp', key: 'parentPhone', minWidth: 18, maxWidth: 22, textFormat: true, align: 'center' },
];

const STATUS_DISPLAY: Record<SpmbStatus, string> = {
  MENUNGGU_VERIFIKASI: 'Menunggu Verifikasi',
  DISETUJUI: 'Disetujui',
  REVISI_BERKAS: 'Perlu Revisi',
};

const ALL_PATHWAYS: SpmbPathway[] = [
  'Zonasi',
  'Afirmasi',
  'Prestasi',
  'Perpindahan Orang Tua',
];

function formatExportTimestampId(date: Date): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Jakarta',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 16).replace('T', ' ');
  }
}

function toColumnLetter(colNum: number): string {
  let n = colNum;
  let letters = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

function buildRowValues(
  index: number,
  reg: SpmbRegistration,
  comp: ReturnType<typeof evaluateSpmbCompleteness>
): Record<string, string | number> {
  const completenessLabel = comp.isComplete
    ? `Lengkap (${comp.requiredAttached}/${comp.requiredTotal})`
    : `Kurang: ${comp.missingRequiredLabels.join(', ')}`;

  return {
    no: index + 1,
    registrationNumber: sanitizeSpreadsheetText(reg.registrationNumber),
    studentName: sanitizeSpreadsheetText(reg.studentName),
    pathway: sanitizeSpreadsheetText(reg.pathway),
    statusLabel: STATUS_DISPLAY[reg.status] || reg.status,
    completenessLabel: sanitizeSpreadsheetText(completenessLabel),
    reviewNote: sanitizeSpreadsheetText(reg.reviewNote || ''),
    gender: reg.gender === 'P' ? 'P' : 'L',
    nisn: sanitizeSpreadsheetText(reg.nisn),
    nik: sanitizeSpreadsheetText(reg.nik || ''),
    kkNumber: sanitizeSpreadsheetText(reg.kkNumber || ''),
    birthPlace: sanitizeSpreadsheetText(reg.birthPlace || ''),
    birthDate: sanitizeSpreadsheetText(reg.birthDate),
    religion: sanitizeSpreadsheetText(reg.religion || ''),
    birthOrder: reg.birthOrder !== undefined ? reg.birthOrder : '',
    siblingsCount: reg.siblingsCount !== undefined ? reg.siblingsCount : '',
    birthCertRegNo: sanitizeSpreadsheetText(reg.birthCertRegNo || ''),
    kpsPkhKipNumber: sanitizeSpreadsheetText(reg.kpsPkhKipNumber || ''),
    originSchool: sanitizeSpreadsheetText(reg.originSchool),
    originSchoolNpsn: sanitizeSpreadsheetText(reg.originSchoolNpsn || ''),
    address: sanitizeSpreadsheetText(reg.address),
    rt: sanitizeSpreadsheetText(reg.rt || ''),
    rw: sanitizeSpreadsheetText(reg.rw || ''),
    village: sanitizeSpreadsheetText(reg.village || ''),
    district: sanitizeSpreadsheetText(reg.district || ''),
    postalCode: sanitizeSpreadsheetText(reg.postalCode || ''),
    residenceType: sanitizeSpreadsheetText(reg.residenceType || ''),
    transportMode: sanitizeSpreadsheetText(reg.transportMode || ''),
    distanceToSchoolKm: reg.distanceToSchoolKm !== undefined ? reg.distanceToSchoolKm : '',
    travelTimeMinutes: reg.travelTimeMinutes !== undefined ? reg.travelTimeMinutes : '',
    heightCm: reg.heightCm !== undefined ? reg.heightCm : '',
    weightKg: reg.weightKg !== undefined ? reg.weightKg : '',
    fatherName: sanitizeSpreadsheetText(reg.fatherName || reg.parentName),
    fatherNik: sanitizeSpreadsheetText(reg.fatherNik || ''),
    fatherBirthYear: sanitizeSpreadsheetText(reg.fatherBirthYear || ''),
    fatherEducation: sanitizeSpreadsheetText(reg.fatherEducation || ''),
    fatherOccupation: sanitizeSpreadsheetText(reg.fatherOccupation || ''),
    fatherIncome: sanitizeSpreadsheetText(reg.fatherIncome || ''),
    motherName: sanitizeSpreadsheetText(reg.motherName || ''),
    motherNik: sanitizeSpreadsheetText(reg.motherNik || ''),
    motherBirthYear: sanitizeSpreadsheetText(reg.motherBirthYear || ''),
    motherEducation: sanitizeSpreadsheetText(reg.motherEducation || ''),
    motherOccupation: sanitizeSpreadsheetText(reg.motherOccupation || ''),
    motherIncome: sanitizeSpreadsheetText(reg.motherIncome || ''),
    guardianName: sanitizeSpreadsheetText(reg.guardianName || ''),
    parentPhone: sanitizeSpreadsheetText(reg.parentPhone),
  };
}

/**
 * Generates a styled, Dapodik-ready Excel (.xlsx) workbook with:
 * - Sheet 1 ("Data SPMB Dapodik"): 46 structured columns, strict '@' text formatting
 *   for long IDs (NIK, KK, NISN, NPSN, RT/RW, Kode Pos, HP), frozen header + student columns,
 *   AutoFilter, and formula-injection sanitization.
 * - Sheet 2 ("Ringkasan Rekap"): Status, pathway, and document completeness breakdown.
 */
export async function buildSpmbDapodikWorkbookBuffer(
  options: SpmbWorkbookOptions
): Promise<Buffer> {
  const exportedAt = options.exportedAt || new Date();
  const timestampLabel = formatExportTimestampId(exportedAt);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = options.schoolName;
  workbook.lastModifiedBy = options.exportedBy;
  workbook.created = exportedAt;
  workbook.modified = exportedAt;

  const totalCols = DAPODIK_COLUMNS.length;
  const lastColLetter = toColumnLetter(totalCols);

  // =========================================================================
  // SHEET 1: Data SPMB Dapodik
  // =========================================================================
  const dataSheet = workbook.addWorksheet('Data SPMB Dapodik', {
    views: [{ state: 'frozen', xSplit: 3, ySplit: 5, showGridLines: true }],
    properties: { defaultRowHeight: 21 },
  });

  // Row 1: Institutional title banner
  dataSheet.mergeCells(`A1:${lastColLetter}1`);
  const titleCell = dataSheet.getCell('A1');
  titleCell.value = `REKAP DATA CALON PESERTA DIDIK BARU (STANDAR DAPODIK F-PD) — ${options.schoolName.toUpperCase()}`;
  titleCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: NAVY_HEX } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left' };
  dataSheet.getRow(1).height = 26;

  // Row 2: Active filter & export metadata
  dataSheet.mergeCells(`A2:${lastColLetter}2`);
  const metaCell = dataSheet.getCell('A2');
  metaCell.value = `NPSN ${options.npsn} · Tahun Ajaran ${options.academicYear} · Filter: ${options.filterLabel} · Total: ${options.items.length} Pendaftar · Diekspor ${timestampLabel} WIB oleh ${options.exportedBy}`;
  metaCell.font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF475569' } };
  metaCell.alignment = { vertical: 'middle', horizontal: 'left' };
  dataSheet.getRow(2).height = 18;

  // Row 3: Clean visual spacer
  dataSheet.getRow(3).height = 8;

  // Row 4: Section group headers (A: 1-7, B: 8-20, C: 21-32, D: 33-46)
  const groupBands: { start: number; end: number; label: string; fill: string }[] = [
    { start: 1, end: 7, label: 'A. ADMINISTRASI SPMB & IDENTITAS UTAMA', fill: NAVY_HEX },
    { start: 8, end: 20, label: 'B. BIODATA CALON PESERTA DIDIK (F-PD DAPODIK)', fill: BANTAN_HEX },
    { start: 21, end: 32, label: 'C. ALAMAT DOMISILI & DATA PERIODIK', fill: SLATE_NAVY_HEX },
    { start: 33, end: 46, label: 'D. DATA ORANG TUA / WALI & KONTAK', fill: LEAF_HEX },
  ];
  const groupRow = dataSheet.getRow(4);
  groupRow.height = 22;
  for (const band of groupBands) {
    const startCol = toColumnLetter(band.start);
    const endCol = toColumnLetter(band.end);
    dataSheet.mergeCells(`${startCol}4:${endCol}4`);
    const cell = dataSheet.getCell(`${startCol}4`);
    cell.value = band.label;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: band.fill } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    for (let c = band.start; c <= band.end; c++) {
      const bc = groupRow.getCell(c);
      bc.border = {
        top: { style: 'thin', color: { argb: HEADER_BORDER_HEX } },
        bottom: { style: 'thin', color: { argb: 'FFFFFFFF' } },
        left: { style: 'thin', color: { argb: 'FFFFFFFF' } },
        right: { style: 'thin', color: { argb: 'FFFFFFFF' } },
      };
    }
  }

  // Row 5: Column headers
  const headerRow = dataSheet.getRow(5);
  headerRow.height = 30;
  DAPODIK_COLUMNS.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY_HEX } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: HEADER_BORDER_HEX } },
      bottom: { style: 'medium', color: { argb: 'FFEAB308' } },
      left: { style: 'thin', color: { argb: 'FF334155' } },
      right: { style: 'thin', color: { argb: 'FF334155' } },
    };
  });

  // Track max character length per column for clean auto-width calculation
  const colLengths = DAPODIK_COLUMNS.map((c) => c.header.length);

  // Data rows starting at row 6
  options.items.forEach((item, idx) => {
    const values = buildRowValues(idx, item.reg, item.comp);
    const excelRow = dataSheet.getRow(6 + idx);
    excelRow.height = 22;
    const isEven = idx % 2 === 1;

    DAPODIK_COLUMNS.forEach((col, cIdx) => {
      const cell = excelRow.getCell(cIdx + 1);
      const rawVal = values[col.key];
      const strVal = rawVal === undefined || rawVal === null ? '' : String(rawVal);

      if (col.textFormat) {
        cell.value = strVal;
        cell.numFmt = '@';
      } else {
        cell.value = rawVal;
      }

      if (strVal.length > colLengths[cIdx]) {
        colLengths[cIdx] = strVal.length;
      }

      const fontColor =
        col.key === 'statusLabel'
          ? item.reg.status === 'DISETUJUI'
            ? LEAF_HEX
            : item.reg.status === 'REVISI_BERKAS'
              ? 'FFDC2626'
              : 'FFB45309'
          : col.key === 'completenessLabel'
            ? item.comp.isComplete
              ? LEAF_HEX
              : 'FFDC2626'
            : 'FF0F172A';

      cell.font = {
        name: col.textFormat ? 'Consolas' : 'Calibri',
        size: 10,
        bold:
          col.key === 'studentName' ||
          col.key === 'registrationNumber' ||
          col.key === 'statusLabel',
        color: { argb: fontColor },
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: col.align || 'left',
        wrapText: col.key === 'address' || col.key === 'reviewNote',
      };
      if (isEven) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA_HEX } };
      }
      cell.border = {
        top: { style: 'thin', color: { argb: SUBTLE_BORDER_HEX } },
        bottom: { style: 'thin', color: { argb: SUBTLE_BORDER_HEX } },
        left: { style: 'thin', color: { argb: SUBTLE_BORDER_HEX } },
        right: { style: 'thin', color: { argb: SUBTLE_BORDER_HEX } },
      };
    });
  });

  // Apply column widths & text numFmt defaults on columns
  DAPODIK_COLUMNS.forEach((col, idx) => {
    const sheetCol = dataSheet.getColumn(idx + 1);
    const computedWidth = Math.min(col.maxWidth, Math.max(col.minWidth, colLengths[idx] + 4));
    sheetCol.width = computedWidth;
    if (col.textFormat) {
      sheetCol.numFmt = '@';
    }
  });

  // Enable AutoFilter on header row 5
  dataSheet.autoFilter = {
    from: { row: 5, column: 1 },
    to: { row: Math.max(5, 5 + options.items.length), column: totalCols },
  };

  dataSheet.pageSetup = {
    orientation: 'landscape',
    paperSize: 9, // A4
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
  };

  // =========================================================================
  // SHEET 2: Ringkasan Rekap
  // =========================================================================
  const summarySheet = workbook.addWorksheet('Ringkasan Rekap', {
    views: [{ showGridLines: true }],
  });
  summarySheet.getColumn(1).width = 34;
  summarySheet.getColumn(2).width = 18;
  summarySheet.getColumn(3).width = 18;

  summarySheet.mergeCells('A1:C1');
  const sumTitle = summarySheet.getCell('A1');
  sumTitle.value = `RINGKASAN REKAP SPMB — ${options.schoolName.toUpperCase()}`;
  sumTitle.font = { name: 'Calibri', size: 13, bold: true, color: { argb: NAVY_HEX } };
  summarySheet.getRow(1).height = 24;

  summarySheet.mergeCells('A2:C2');
  const sumSub = summarySheet.getCell('A2');
  sumSub.value = `Tahun Ajaran ${options.academicYear} · Filter: ${options.filterLabel}`;
  sumSub.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } };

  const totalCount = options.items.length;
  const pct = (n: number) => (totalCount > 0 ? `${Math.round((n / totalCount) * 100)}%` : '0%');

  const writeSummaryBlock = (
    startRow: number,
    heading: string,
    rows: { label: string; count: number; isTotal?: boolean }[]
  ): number => {
    const hRow = summarySheet.getRow(startRow);
    hRow.height = 23;
    hRow.getCell(1).value = heading;
    hRow.getCell(2).value = 'Jumlah';
    hRow.getCell(3).value = 'Persentase';
    for (let c = 1; c <= 3; c++) {
      const cell = hRow.getCell(c);
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY_HEX } };
      cell.alignment = { vertical: 'middle', horizontal: c === 1 ? 'left' : 'right' };
    }

    rows.forEach((r, idx) => {
      const row = summarySheet.getRow(startRow + 1 + idx);
      row.height = 21;
      row.getCell(1).value = r.label;
      row.getCell(2).value = r.count;
      row.getCell(3).value = pct(r.count);
      for (let c = 1; c <= 3; c++) {
        const cell = row.getCell(c);
        cell.font = {
          name: 'Calibri',
          size: 10,
          bold: Boolean(r.isTotal),
          color: { argb: r.isTotal ? NAVY_HEX : 'FF1E293B' },
        };
        if (r.isTotal) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
        }
        cell.alignment = { vertical: 'middle', horizontal: c === 1 ? 'left' : 'right' };
        cell.border = {
          top: { style: 'thin', color: { argb: SUBTLE_BORDER_HEX } },
          bottom: { style: 'thin', color: { argb: SUBTLE_BORDER_HEX } },
          left: { style: 'thin', color: { argb: SUBTLE_BORDER_HEX } },
          right: { style: 'thin', color: { argb: SUBTLE_BORDER_HEX } },
        };
      }
    });

    return startRow + rows.length + 2;
  };

  let cursor = 4;
  const countStatus = (st: SpmbStatus) =>
    options.items.filter((i) => i.reg.status === st).length;
  cursor = writeSummaryBlock(cursor, 'Status Verifikasi Panitia', [
    { label: 'Disetujui', count: countStatus('DISETUJUI') },
    { label: 'Menunggu Verifikasi', count: countStatus('MENUNGGU_VERIFIKASI') },
    { label: 'Perlu Revisi Berkas', count: countStatus('REVISI_BERKAS') },
    { label: 'Total Pendaftar (Sesuai Filter)', count: totalCount, isTotal: true },
  ]);

  cursor = writeSummaryBlock(cursor, 'Jalur Pendaftaran SPMB', [
    ...ALL_PATHWAYS.map((p) => ({
      label: p,
      count: options.items.filter((i) => i.reg.pathway === p).length,
    })),
    { label: 'Total Pendaftar', count: totalCount, isTotal: true },
  ]);

  const completeCount = options.items.filter((i) => i.comp.isComplete).length;
  cursor = writeSummaryBlock(cursor, 'Kelengkapan Berkas Wajib (KK, Akta, SKL)', [
    { label: 'Lengkap (3/3 Berkas Wajib)', count: completeCount },
    { label: 'Belum Lengkap', count: totalCount - completeCount },
    { label: 'Total Pendaftar', count: totalCount, isTotal: true },
  ]);

  const footerRow = summarySheet.getRow(cursor + 1);
  footerRow.getCell(1).value = `Diekspor oleh ${options.exportedBy} pada ${timestampLabel} WIB`;
  footerRow.getCell(1).font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF64748B' } };

  const rawBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(rawBuffer as ArrayBuffer);
}
