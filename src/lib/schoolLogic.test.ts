import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { buildSpmbDapodikWorkbookBuffer } from '../../server/spmbExcel';
import {
  buildImportTemplateWorkbook,
  commitBulkImportOperations,
  decodeAndValidateXlsxBase64,
  normalizeExcelDateToIso,
  parseAndValidateImportWorkbook,
} from '../../server/excelBulkImport';
import type { DatabaseSchema } from '../../server/db';
import {
  advanceAcademicYear,
  buildSpmbExcelFileName,
  computeFinalGrade,
  describeSpmbFilter,
  escapeCsvCell,
  evaluateSpmbCompleteness,
  evaluateStudentDiscipline,
  filterSpmbRegistrations,
  formatEventDateParts,
  generateComplaintTicketCode,
  generateRegistrationNumber,
  isSafeHttpUrl,
  isSafeImageSource,
  maskSensitiveIdNumber,
  normalizeAnnouncementLetterFields,
  normalizeComplaintTicketCode,
  parseGradesCsv,
  projectAnnouncementForClient,
  projectComplaintForPublic,
  projectSpmbForPublicStatus,
  sanitizeAnnouncementFileName,
  sanitizeSpreadsheetText,
  shiftIsoDateByYears,
  shiftScheduleYears,
  sortSchoolEvents,
  summarizeFinanceForPublic,
  validateAnnouncementAttachmentPayload,
  validateComplaintSubmission,
  validateDapodikSpmbSubmission,
  validateMadingTransition,
  validateSpmbDocuments,
} from './schoolLogic';
import type {
  Announcement,
  FinanceTransaction,
  SchoolComplaint,
  SchoolEvent,
  SpmbRegistration,
} from '../types';

test('discipline point thresholds classify student coaching levels accurately', () => {
  assert.equal(evaluateStudentDiscipline([]).level, 'AMAN');
  assert.equal(evaluateStudentDiscipline([{ points: 10 }, { points: 15 }]).level, 'TEGURAN_WALI');
  assert.equal(evaluateStudentDiscipline([{ points: 50 }]).level, 'PANGGILAN_ORTU');
  assert.equal(evaluateStudentDiscipline([{ points: 80 }]).level, 'KONFERENSI_KASUS');
  // Merit/coaching reduction clamps at 0
  assert.equal(evaluateStudentDiscipline([{ points: 10 }, { points: -25 }]).totalPoints, 0);
});

test('mading OSIS approval gate blocks OSIS direct publish and requires revision note for guru', () => {
  const osisDirectPublish = validateMadingTransition({
    actorRoles: ['OSIS'],
    currentStatus: 'DRAFT',
    targetStatus: 'PUBLISHED',
  });
  assert.equal(osisDirectPublish.allowed, false);

  const osisSubmit = validateMadingTransition({
    actorRoles: ['OSIS'],
    currentStatus: 'DRAFT',
    targetStatus: 'PENDING_REVIEW',
  });
  assert.equal(osisSubmit.allowed, true);

  const guruRejectWithoutNote = validateMadingTransition({
    actorRoles: ['ADMIN_GURU'],
    currentStatus: 'PENDING_REVIEW',
    targetStatus: 'REVISION_NEEDED',
    revisionNote: 'ok',
  });
  assert.equal(guruRejectWithoutNote.allowed, false);

  const guruApprove = validateMadingTransition({
    actorRoles: ['ADMIN_GURU'],
    currentStatus: 'PENDING_REVIEW',
    targetStatus: 'PUBLISHED',
  });
  assert.equal(guruApprove.allowed, true);
});

test('SPMB document validator enforces mime type, 2MB size limit, and completeness checklist', () => {
  const ok = validateSpmbDocuments([
    { kind: 'KK', fileName: 'kk.pdf', sizeBytes: 500_000, mimeType: 'application/pdf' },
  ]);
  assert.equal(ok.valid, true);

  const tooBig = validateSpmbDocuments([
    { kind: 'AKTA', fileName: 'akta.png', sizeBytes: 3_000_000, mimeType: 'image/png' },
  ]);
  assert.equal(tooBig.valid, false);

  const badMime = validateSpmbDocuments([
    { kind: 'SKL', fileName: 'skl.exe', sizeBytes: 10_000, mimeType: 'application/x-msdownload' },
  ]);
  assert.equal(badMime.valid, false);

  const incomplete = evaluateSpmbCompleteness([
    { kind: 'KK', fileName: 'kk.pdf', sizeBytes: 120_000, mimeType: 'application/pdf' },
    { kind: 'AKTA', fileName: 'akta.pdf', sizeBytes: 110_000, mimeType: 'application/pdf' },
  ]);
  assert.equal(incomplete.isComplete, false);
  assert.equal(incomplete.requiredAttached, 2);
  assert.deepEqual(incomplete.missingRequiredKinds, ['SKL']);

  const complete = evaluateSpmbCompleteness([
    { kind: 'KK', fileName: 'kk.pdf', sizeBytes: 120_000, mimeType: 'application/pdf' },
    { kind: 'AKTA', fileName: 'akta.pdf', sizeBytes: 110_000, mimeType: 'application/pdf' },
    { kind: 'SKL', fileName: 'skl.pdf', sizeBytes: 150_000, mimeType: 'application/pdf' },
    { kind: 'PAS_FOTO', fileName: 'foto.jpg', sizeBytes: 80_000, mimeType: 'image/jpeg' },
  ]);
  assert.equal(complete.isComplete, true);
  assert.equal(complete.percentage, 100);
  assert.equal(complete.totalAttached, 4);

  assert.equal(generateRegistrationNumber(2026, 4), 'SPMB-2026-0005');
});

test('CSV grade parser validates NISN and 0-100 score boundaries', () => {
  const validNisn = new Set(['0123456789', '0123456790']);
  const csv = [
    'NISN,Mata Pelajaran,Formatif,Sumatif',
    '0123456789,Matematika,85,90',
    '9999999999,Matematika,80,80',
    '0123456790,IPA,120,85',
  ].join('\n');

  const result = parseGradesCsv(csv, validNisn);
  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].nisn, '0123456789');
  assert.equal(result.errors.length, 2);

  const computed = computeFinalGrade(85, 90);
  assert.equal(computed.finalScore, 88);
  assert.equal(computed.predicate, 'A');
});

test('public finance summary calculates balances accurately and strips internal receipt codes', () => {
  const txs: FinanceTransaction[] = [
    {
      id: 'tx-1',
      date: '2026-02-10',
      quarter: 'TW 1',
      fiscalYear: 2026,
      type: 'PEMASUKAN',
      category: 'Dana BOS Reguler',
      description: 'Pencairan BOS Tahap 1',
      amount: 45_000_000,
      receiptCode: 'BOS-SECRET-001',
      createdBy: 'Bendahara',
      createdAt: '2026-02-10T08:00:00Z',
    },
    {
      id: 'tx-2',
      date: '2026-03-01',
      quarter: 'TW 1',
      fiscalYear: 2026,
      type: 'PENGELUARAN',
      category: 'Sarana Prasarana',
      description: 'Pengadaan Buku & Alat Praktik',
      amount: 12_500_000,
      receiptCode: 'KW-INTERNAL-99',
      createdBy: 'Bendahara',
      createdAt: '2026-03-01T10:00:00Z',
    },
  ];

  const summary = summarizeFinanceForPublic(txs, 2026);
  assert.equal(summary.totalIncome, 45_000_000);
  assert.equal(summary.totalExpense, 12_500_000);
  assert.equal(summary.currentBalance, 32_500_000);
  assert.equal(summary.byQuarter[0].pemasukan, 45_000_000);
  assert.equal('receiptCode' in summary.recentPublicEntries[0], false);
});

test('safe URL and image source validators reject scripts, SVG data URLs, and path traversal', () => {
  assert.equal(isSafeHttpUrl('https://spmb.bengkaliskab.go.id'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<h1>x</h1>'), false);

  assert.equal(isSafeImageSource('/src/assets/images/hero_smpn8_campus_1796560908416.jpg'), true);
  assert.equal(isSafeImageSource('https://example.com/foto.jpg'), true);
  assert.equal(isSafeImageSource('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isSafeImageSource('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isSafeImageSource('/src/assets/images/../../etc/passwd'), false);
});

test('annual rollover helpers increment academic years, shift schedule/ISO dates safely, and sort pinned events first', () => {
  assert.equal(advanceAcademicYear('2026/2027'), '2027/2028');
  assert.equal(advanceAcademicYear('2027 / 2028'), '2028/2029');
  assert.equal(
    shiftScheduleYears('Gelombang I: 1 Juni – 25 Juni 2026 · Pengumuman: 30 Juni 2026', 1),
    'Gelombang I: 1 Juni – 25 Juni 2027 · Pengumuman: 30 Juni 2027'
  );
  assert.equal(shiftIsoDateByYears('2026-06-01', 1), '2027-06-01');
  assert.equal(shiftIsoDateByYears('2028-02-29', 1), '2029-02-28');

  const dateParts = formatEventDateParts('2026-12-08', '2026-12-14');
  assert.equal(dateParts.day, '08');
  assert.equal(dateParts.month, 'Des');
  assert.equal(dateParts.rangeLabel, '8 – 14 Des 2026');

  const sampleEvents: SchoolEvent[] = [
    {
      id: 'ev-late',
      title: 'MPLS Siswa Baru',
      category: 'Kesiswaan',
      startDate: '2026-07-13',
      location: 'Halaman Sekolah',
      description: '',
      isPinned: false,
      isAnnual: true,
      academicYear: '2026/2027',
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'ev-pin-2',
      title: 'Pembagian Rapor',
      category: 'Akademik',
      startDate: '2026-12-19',
      location: 'Ruang Kelas',
      description: '',
      isPinned: true,
      isAnnual: true,
      academicYear: '2026/2027',
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'ev-pin-1',
      title: 'PAS Ganjil',
      category: 'Akademik',
      startDate: '2026-12-08',
      location: 'Ruang Ujian',
      description: '',
      isPinned: true,
      isAnnual: true,
      academicYear: '2026/2027',
      createdAt: '2026-01-01T00:00:00Z',
    },
  ];
  const sorted = sortSchoolEvents(sampleEvents);
  assert.deepEqual(
    sorted.map((e) => e.id),
    ['ev-pin-1', 'ev-pin-2', 'ev-late']
  );
});

test('complaint helpers generate collision-free ticket codes, validate inputs, and strip PII for public tracking', () => {
  assert.equal(normalizeComplaintTicketCode('  adu-2026-002 '), 'ADU-2026-002');
  assert.equal(generateComplaintTicketCode(2026, []), 'ADU-2026-001');
  assert.equal(generateComplaintTicketCode(2026, ['ADU-2026-001', 'ADU-2026-004']), 'ADU-2026-005');

  const invalidShort = validateComplaintSubmission({
    category: 'Akademik',
    reporterRole: 'Orang Tua / Wali',
    reporterName: 'Ibu Sari',
    subject: 'Tes',
    message: 'Terlalu singkat',
  });
  assert.equal(invalidShort.valid, false);

  const validAnon = validateComplaintSubmission({
    category: 'Sarana & Prasarana',
    reporterRole: 'Siswa',
    reporterName: '',
    isAnonymous: true,
    reporterContact: '0812-3456-7890',
    subject: 'Kipas angin ruang kelas VIII-A mati',
    message: 'Mohon dibantu pengecekan kipas angin di sisi kanan ruang kelas VIII-A karena tidak berputar sejak kemarin.',
  });
  assert.equal(validAnon.valid, true);
  if (validAnon.valid) {
    assert.equal(validAnon.data.reporterName, 'Pelapor Anonim');
    assert.equal(validAnon.data.reporterContact, '0812-3456-7890');
  }

  const stored: SchoolComplaint = {
    id: 'cmp-1',
    ticketCode: 'ADU-2026-001',
    category: 'Sarana & Prasarana',
    reporterName: 'Nama Rahasia',
    reporterRole: 'Orang Tua / Wali',
    reporterContact: '081277778888',
    isAnonymous: true,
    subject: 'Perbaikan Keran Air Wudhu',
    message: 'Beberapa keran di area wudhu musholla bocor sehingga air terbuang.',
    status: 'SELESAI',
    adminResponse: 'Sudah diganti oleh petugas sarana sekolah.',
    respondedBy: 'Operator Sekolah',
    respondedAt: '2026-12-02T09:00:00Z',
    createdAt: '2026-12-01T08:00:00Z',
    updatedAt: '2026-12-02T09:00:00Z',
  };
  const pub = projectComplaintForPublic(stored);
  assert.equal(pub.reporterLabel, 'Pelapor Anonim');
  assert.equal('reporterContact' in pub, false);
  assert.equal(pub.status, 'SELESAI');
});

test('Dapodik SPMB validator enforces 16-digit NIK/KK and mother name, masks public PII, and escapes CSV formulas', () => {
  const missingNik = validateDapodikSpmbSubmission({
    studentName: 'Rizki Ramadhan',
    nisn: '0148009200',
    nik: '12345',
    kkNumber: '1403021005100001',
    birthPlace: 'Bengkalis',
    birthDate: '2014-05-12',
    gender: 'L',
    religion: 'Islam',
    birthOrder: 1,
    originSchool: 'SDN 14 Bantan',
    address: 'Jl. Parit Tengah',
    rt: '2',
    rw: '1',
    village: 'Desa Muntai',
    district: 'Bantan',
    residenceType: 'Bersama Orang Tua',
    transportMode: 'Sepeda',
    fatherName: 'Syamsul Bahri',
    fatherEducation: 'SMA / Sederajat',
    fatherOccupation: 'Nelayan',
    fatherIncome: 'Rp 1.000.000 – Rp 1.999.999',
    motherName: 'Rahmawati',
    motherEducation: 'SMA / Sederajat',
    motherOccupation: 'Ibu Rumah Tangga / Tidak Bekerja',
    motherIncome: 'Tidak Berpenghasilan',
    parentPhone: '081276543210',
    pathway: 'Zonasi',
  });
  assert.equal(missingNik.valid, false);

  const validFull = validateDapodikSpmbSubmission({
    studentName: 'Rizki Ramadhan',
    nisn: '0148009200',
    nik: '1403021205140001',
    kkNumber: '1403021005100001',
    birthPlace: 'Bengkalis',
    birthDate: '2014-05-12',
    gender: 'L',
    religion: 'Islam',
    birthOrder: 2,
    siblingsCount: 2,
    originSchool: 'SDN 14 Bantan',
    originSchoolNpsn: '10401234',
    address: 'Jl. Parit Tengah',
    rt: '2',
    rw: '1',
    village: 'Desa Muntai',
    district: 'Bantan',
    postalCode: '28763',
    residenceType: 'Bersama Orang Tua',
    transportMode: 'Sepeda',
    distanceToSchoolKm: '1.5',
    travelTimeMinutes: '10',
    heightCm: '148',
    weightKg: '40',
    fatherName: 'Syamsul Bahri',
    fatherNik: '1403020101800002',
    fatherBirthYear: '1980',
    fatherEducation: 'SMA / Sederajat',
    fatherOccupation: 'Nelayan',
    fatherIncome: 'Rp 1.000.000 – Rp 1.999.999',
    motherName: 'Rahmawati',
    motherNik: '1403024105830003',
    motherBirthYear: '1983',
    motherEducation: 'SMA / Sederajat',
    motherOccupation: 'Ibu Rumah Tangga / Tidak Bekerja',
    motherIncome: 'Tidak Berpenghasilan',
    parentPhone: '081276543210',
    pathway: 'Zonasi',
  });
  assert.equal(validFull.valid, true);
  if (validFull.valid) {
    assert.equal(validFull.data.rt, '02');
    assert.equal(validFull.data.rw, '01');
    assert.equal(validFull.data.parentName, 'Syamsul Bahri');
  }

  assert.equal(maskSensitiveIdNumber('1403021205140001'), '140302******0001');
  const maskedReg = projectSpmbForPublicStatus({
    id: 'spmb-test',
    registrationNumber: 'SPMB-2026-0099',
    studentName: 'Rizki Ramadhan',
    nisn: '0148009200',
    nik: '1403021205140001',
    kkNumber: '1403021005100001',
    fatherNik: '1403020101800002',
    motherNik: '1403024105830003',
    birthDate: '2014-05-12',
    gender: 'L',
    originSchool: 'SDN 14 Bantan',
    parentName: 'Syamsul Bahri',
    parentPhone: '081276543210',
    address: 'Jl. Parit Tengah',
    pathway: 'Zonasi',
    documents: [],
    status: 'MENUNGGU_VERIFIKASI',
    reviewNote: '',
    createdAt: '2026-06-01T00:00:00Z',
    updatedAt: '2026-06-01T00:00:00Z',
  } as SpmbRegistration);
  assert.equal(maskedReg.nik, '140302******0001');
  assert.equal(maskedReg.kkNumber, '140302******0001');
  assert.equal(maskedReg.fatherNik, '140302******0002');
  assert.equal(maskedReg.motherNik, '140302******0003');

  assert.equal(escapeCsvCell('=CMD()'), '"\'=CMD()"');
  assert.equal(escapeCsvCell('Desa "Muntai"'), '"Desa ""Muntai"""');
});

test('Official announcement letter helpers validate attachment magic bytes, sanitize names, and strip storageName', () => {
  const normalized = normalizeAnnouncementLetterFields({
    letterNumber: '  421.3/048/SMPN8-BTN/XII/2026  ',
    letterUrgency: 'Segera',
    recipient: '  Wali Murid Kelas IX  ',
    isImportant: true,
  });
  assert.equal(normalized.letterNumber, '421.3/048/SMPN8-BTN/XII/2026');
  assert.equal(normalized.letterUrgency, 'Segera');
  assert.equal(normalized.recipient, 'Wali Murid Kelas IX');

  const validPdfB64 = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n').toString('base64');
  const okPdf = validateAnnouncementAttachmentPayload({
    fileName: '../../Surat Edaran PAS "2026".pdf',
    mimeType: 'application/pdf',
    dataBase64: `data:application/pdf;base64,${validPdfB64}`,
  });
  assert.equal(okPdf.valid, true);
  if (okPdf.valid) {
    assert.equal(okPdf.ext, 'pdf');
    assert.equal(okPdf.fileName.includes('..'), true); // sanitized path separators removed
    assert.equal(okPdf.fileName.includes('/'), false);
    assert.equal(okPdf.fileName.includes('"'), false);
  }

  // Spoofed PDF containing HTML/JS must be rejected by magic bytes check
  const spoofedPdf = validateAnnouncementAttachmentPayload({
    fileName: 'edaran.pdf',
    mimeType: 'application/pdf',
    dataBase64: Buffer.from('<script>alert(1)</script>').toString('base64'),
  });
  assert.equal(spoofedPdf.valid, false);

  // SVG / disallowed MIME must be rejected
  const badMime = validateAnnouncementAttachmentPayload({
    fileName: 'surat.svg',
    mimeType: 'image/svg+xml',
    dataBase64: Buffer.from('<svg></svg>').toString('base64'),
  });
  assert.equal(badMime.valid, false);

  assert.equal(sanitizeAnnouncementFileName(''), 'lampiran-surat.pdf');

  const rawAnn: Announcement = {
    id: 'ann-99',
    title: 'Edaran Pembagian Rapor',
    content: 'Pembagian rapor dilaksanakan hari Sabtu.',
    dateLabel: '15 Des 2026',
    isImportant: true,
    letterNumber: '421.3/055/SMPN8-BTN/XII/2026',
    letterUrgency: 'Penting',
    attachment: {
      fileName: 'Surat_Rapor.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 20480,
      storageName: 'ann-99.pdf',
    },
    createdAt: '2026-12-15T08:00:00Z',
  };
  const projected = projectAnnouncementForClient(rawAnn);
  assert.equal('storageName' in (projected.attachment || {}), false);
  assert.equal(projected.attachment?.downloadUrl, '/api/public/announcements/ann-99/attachment');
});

test('SPMB Dapodik Excel (.xlsx) export preserves leading zeros, 16-digit IDs as text, neutralizes formulas, and matches active filters', async () => {
  const sampleRegs: SpmbRegistration[] = [
    {
      id: 'spmb-excel-1',
      registrationNumber: 'SPMB-2026-0001',
      studentName: 'Ahmad Fauzan',
      nisn: '0148009200',
      nik: '1403021205140001',
      kkNumber: '1403021005100001',
      birthPlace: 'Bengkalis',
      birthDate: '2014-05-12',
      gender: 'L',
      religion: 'Islam',
      birthOrder: 2,
      siblingsCount: 3,
      originSchool: 'SDN 14 Bantan',
      originSchoolNpsn: '10401234',
      parentName: 'Syamsul Bahri',
      parentPhone: '081276543210',
      address: '=HYPERLINK("http://evil.test","Jl. Parit Tengah")',
      rt: '02',
      rw: '01',
      village: 'Desa Muntai',
      district: 'Bantan',
      postalCode: '28763',
      residenceType: 'Bersama Orang Tua',
      transportMode: 'Sepeda',
      distanceToSchoolKm: 1.5,
      travelTimeMinutes: 10,
      heightCm: 148,
      weightKg: 40,
      fatherName: 'Syamsul Bahri',
      fatherNik: '1403020101800002',
      fatherBirthYear: '1980',
      fatherEducation: 'SMA / Sederajat',
      fatherOccupation: 'Nelayan',
      fatherIncome: 'Rp 1.000.000 – Rp 1.999.999',
      motherName: 'Rahmawati',
      motherNik: '1403024105830003',
      motherBirthYear: '1983',
      motherEducation: 'SMA / Sederajat',
      motherOccupation: 'Ibu Rumah Tangga / Tidak Bekerja',
      motherIncome: 'Tidak Berpenghasilan',
      pathway: 'Zonasi',
      documents: [
        { kind: 'KK', fileName: 'kk.pdf', sizeBytes: 120000, mimeType: 'application/pdf' },
        { kind: 'AKTA', fileName: 'akta.pdf', sizeBytes: 110000, mimeType: 'application/pdf' },
        { kind: 'SKL', fileName: 'skl.pdf', sizeBytes: 95000, mimeType: 'application/pdf' },
      ],
      status: 'DISETUJUI',
      reviewNote: '+CMD() diverifikasi',
      createdAt: '2026-06-01T00:00:00Z',
      updatedAt: '2026-06-02T00:00:00Z',
    },
    {
      id: 'spmb-excel-2',
      registrationNumber: 'SPMB-2026-0002',
      studentName: 'Siti Aisyah',
      nisn: '0148009201',
      nik: '1403025207140009',
      kkNumber: '1403021005100009',
      birthDate: '2014-07-12',
      gender: 'P',
      originSchool: 'MI Muntai',
      parentName: 'Hasan Basri',
      parentPhone: '082211223344',
      address: 'Dusun Muntai Barat',
      pathway: 'Prestasi',
      documents: [
        { kind: 'KK', fileName: 'kk.pdf', sizeBytes: 100000, mimeType: 'application/pdf' },
      ],
      status: 'MENUNGGU_VERIFIKASI',
      reviewNote: '',
      createdAt: '2026-06-03T00:00:00Z',
      updatedAt: '2026-06-03T00:00:00Z',
    },
  ];

  // Shared filter must match both status and completeness criteria
  const approvedOnly = filterSpmbRegistrations(sampleRegs, {
    status: 'DISETUJUI',
    completeness: 'COMPLETE',
  });
  assert.equal(approvedOnly.length, 1);
  assert.equal(approvedOnly[0].reg.id, 'spmb-excel-1');

  const meta = describeSpmbFilter({ status: 'DISETUJUI', pathway: 'Zonasi' });
  assert.equal(meta.slug, 'Disetujui_Zonasi');
  assert.equal(
    buildSpmbExcelFileName('SMPN 8 Bantan', '2026/2027', meta.slug),
    'Rekap_SPMB_Dapodik_SMPN_8_Bantan_2026_2027_Disetujui_Zonasi.xlsx'
  );

  assert.equal(sanitizeSpreadsheetText('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(sanitizeSpreadsheetText('0148009200'), '0148009200');

  const buffer = await buildSpmbDapodikWorkbookBuffer({
    items: approvedOnly,
    schoolName: 'SMPN 8 Bantan',
    npsn: '10496657',
    academicYear: '2026/2027',
    filterLabel: meta.label,
    exportedBy: 'Operator TU',
  });
  assert.equal(buffer.subarray(0, 2).toString('utf8'), 'PK'); // valid ZIP/XLSX magic signature

  // Round-trip read back with ExcelJS to prove strict text preservation & structure
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(
    buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer
  );
  assert.deepEqual(
    wb.worksheets.map((ws) => ws.name),
    ['Data SPMB Dapodik', 'Ringkasan Rekap']
  );

  const dataSheet = wb.getWorksheet('Data SPMB Dapodik')!;
  const row6 = dataSheet.getRow(6);
  // Col 2: No. Registrasi, Col 3: Nama, Col 7: Catatan Panitia, Col 9: NISN, Col 10: NIK, Col 11: No KK, Col 21: Alamat, Col 22: RT, Col 46: HP
  assert.equal(row6.getCell(2).value, 'SPMB-2026-0001');
  assert.equal(row6.getCell(3).value, 'Ahmad Fauzan');
  assert.equal(row6.getCell(7).value, "'+CMD() diverifikasi");
  assert.equal(row6.getCell(9).value, '0148009200');
  assert.equal(row6.getCell(9).numFmt, '@');
  assert.equal(row6.getCell(10).value, '1403021205140001');
  assert.equal(row6.getCell(10).numFmt, '@');
  assert.equal(row6.getCell(11).value, '1403021005100001');
  assert.equal(row6.getCell(11).numFmt, '@');
  assert.equal(row6.getCell(21).value, '\'=HYPERLINK("http://evil.test","Jl. Parit Tengah")');
  assert.equal(row6.getCell(22).value, '02');
  assert.equal(row6.getCell(22).numFmt, '@');
  assert.equal(row6.getCell(46).value, '081276543210');
  assert.equal(row6.getCell(46).numFmt, '@');

  const summarySheet = wb.getWorksheet('Ringkasan Rekap')!;
  assert.equal(summarySheet.getRow(5).getCell(1).value, 'Disetujui');
  assert.equal(summarySheet.getRow(5).getCell(2).value, 1);
  assert.equal(summarySheet.getRow(8).getCell(2).value, 1);
});

test('unified bulk Excel (.xlsx) import validates signatures, normalizes dates, previews errors, and commits all 6 entities safely', async () => {
  // 1. Magic-byte signature validation rejects non-XLSX payloads
  const fakePayload = Buffer.from('<script>alert(1)</script>').toString('base64');
  const badDecode = decodeAndValidateXlsxBase64(fakePayload);
  assert.equal(badDecode.valid, false);

  // 2. Date normalizer handles ISO, DD/MM/YYYY, and Excel serial dates
  assert.equal(normalizeExcelDateToIso('2026-08-17'), '2026-08-17');
  assert.equal(normalizeExcelDateToIso('17/08/2026'), '2026-08-17');
  assert.equal(normalizeExcelDateToIso(46251), '2026-08-17');
  assert.equal(normalizeExcelDateToIso('bukan-tanggal'), null);

  // Minimal realistic DB fixture covering all 6 modules
  const db: DatabaseSchema = {
    adminClaimed: true,
    settings: {
      schoolName: 'SMP Negeri 8 Bantan',
      npsn: '10496657',
      academicYear: '2026/2027',
    } as unknown as DatabaseSchema['settings'],
    announcements: [],
    events: [],
    cmsRevisions: [],
    teachers: [
      {
        id: 't-seed-1',
        name: 'Dra. Siti Aminah',
        role: 'Guru Matematika',
        subject: 'Matematika',
        badge: 'Guru Mapel',
        category: 'mapel',
        nip: '197801012005012001',
        showNipPublic: true,
        education: 'S1 Pendidikan Matematika',
        photo: '',
      },
      {
        id: 't-seed-2',
        name: 'Budi Santoso, S.Pd',
        role: 'Guru Bahasa Indonesia',
        subject: 'Bahasa Indonesia',
        badge: 'Guru Mapel',
        category: 'mapel',
        nip: '198204052008011002',
        showNipPublic: false,
        education: 'S1 Pendidikan Bahasa Indonesia',
        photo: '',
      },
    ],
    gallery: [],
    mading: [],
    spmbRegistrations: [],
    classrooms: [
      { id: 'cls-7a', name: 'VII-A', gradeLevel: 'VII', homeroomTeacherId: 't-seed-1', homeroomTeacherName: 'Ibu Sari', academicYear: '2026/2027' },
      { id: 'cls-9a', name: 'IX-A', gradeLevel: 'IX', homeroomTeacherId: 't-seed-2', homeroomTeacherName: 'Pak Budi', academicYear: '2026/2027' },
    ],
    students: [
      {
        id: 'stu-seed-1',
        nisn: '0123456789',
        name: 'Aisyah Putri',
        birthDate: '2013-05-10',
        gender: 'P',
        classroomId: 'cls-7a',
        classroomName: 'VII-A',
        parentName: 'Hendra Wijaya',
        parentPhone: '081234567890',
      },
      {
        id: 'stu-seed-2',
        nisn: '0123456790',
        name: 'Muhammad Fajar',
        birthDate: '2013-07-18',
        gender: 'L',
        classroomId: 'cls-7a',
        classroomName: 'VII-A',
        parentName: 'Darmawan',
        parentPhone: '081234567891',
      },
    ],
    schedules: [],
    attendance: [],
    grades: [],
    violationTypes: [
      { id: 'vt-1', code: 'RINGAN-01', label: 'Terlambat Apel Pagi', severity: 'RINGAN', points: 5 },
      { id: 'vt-2', code: 'BERAT-01', label: 'Pelanggaran Berat Tata Tertib', severity: 'BERAT', points: 55 },
    ],
    studentViolations: [],
    financeTransactions: [],
    auditLogs: [],
    pushNotifications: [],
    pushSubscriptions: [],
    staffUsers: [],
    complaints: [],
  };

  let idSeq = 1;
  const createId = (prefix: string) => `${prefix}-test-${idSeq++}`;

  // 3. Round-trip generated templates for all 6 entities
  const entities = ['students', 'grades', 'violations', 'schedules', 'teachers', 'finance'] as const;
  for (const entity of entities) {
    const tpl = await buildImportTemplateWorkbook(entity, db);
    const decoded = decodeAndValidateXlsxBase64(tpl.buffer.toString('base64'));
    assert.equal(decoded.valid, true, `template ${entity} must pass ZIP/XLSX signature check`);

    const parsed = await parseAndValidateImportWorkbook(entity, tpl.buffer, db, 'upsert');
    assert.equal(parsed.valid, true, `template ${entity} must parse cleanly`);
    if (!parsed.valid) continue;

    assert.ok(parsed.bundle.preview.summary.totalRows >= 1, `template ${entity} must have sample rows`);
    assert.equal(
      parsed.bundle.preview.summary.errorCount,
      0,
      `template ${entity} should validate cleanly with 0 errors: ${JSON.stringify(parsed.bundle.preview.rows)}`
    );

    const committed = commitBulkImportOperations({
      entity,
      mode: 'upsert',
      bundle: parsed.bundle,
      db,
      actorName: 'Operator Uji',
      actorRoles: ['SUPER_ADMIN'],
      createId,
    });
    assert.ok(committed.inserted + committed.updated >= 1);
  }

  // Re-importing students template in insert_only mode must skip existing NISNs
  const stuTpl = await buildImportTemplateWorkbook('students', db);
  const stuInsertOnly = await parseAndValidateImportWorkbook('students', stuTpl.buffer, db, 'insert_only');
  assert.equal(stuInsertOnly.valid, true);
  if (stuInsertOnly.valid) {
    assert.equal(stuInsertOnly.bundle.preview.summary.insertCount, 0);
    assert.equal(
      stuInsertOnly.bundle.preview.summary.skipCount,
      stuInsertOnly.bundle.preview.summary.totalRows
    );
  }

  // 4. Error isolation + BK threshold notification trigger on violations import
  const customViolWb = new ExcelJS.Workbook();
  const ws = customViolWb.addWorksheet('Data Import');
  ws.addRow([
    'NISN',
    'Kode / Jenis Pelanggaran',
    'Poin (Opsional / Negatif u/ Pembinaan)',
    'Tanggal (YYYY-MM-DD)',
    'Kronologi',
    'Tindak Lanjut',
  ]);
  ws.addRow([
    '0123456789',
    'BERAT-01',
    55,
    '2026-10-12',
    'Membawa barang terlarang ke sekolah',
    'Pemanggilan orang tua',
  ]);
  ws.addRow(['9999999999', 'RINGAN-01', 5, '2026-10-12', 'NISN tidak ada di DB', '']);
  const violBuf = Buffer.from((await customViolWb.xlsx.writeBuffer()) as ArrayBuffer);

  const violPreview = await parseAndValidateImportWorkbook('violations', violBuf, db, 'upsert');
  assert.equal(violPreview.valid, true);
  if (violPreview.valid) {
    assert.equal(violPreview.bundle.preview.summary.insertCount, 1);
    assert.equal(violPreview.bundle.preview.summary.errorCount, 1);
    assert.match(violPreview.bundle.preview.rows[1].message, /NISN/i);

    const beforeNotifs = db.pushNotifications.length;
    const violCommit = commitBulkImportOperations({
      entity: 'violations',
      mode: 'upsert',
      bundle: violPreview.bundle,
      db,
      actorName: 'Guru BK Uji',
      actorRoles: ['GURU_BK'],
      createId,
    });
    assert.equal(violCommit.inserted, 1);
    assert.equal(violCommit.errors, 1);
    // Crossing >= 50 points must auto-enqueue parent notification
    assert.ok(db.pushNotifications.length > beforeNotifs);
    assert.ok(db.auditLogs.some((log) => log.action === 'IMPOR_XLSX_VIOLATIONS'));
  }
});




