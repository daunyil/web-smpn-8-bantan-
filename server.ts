import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  checkRateLimit,
  createSession,
  getSessionFromHeader,
  hasAnyRole,
  hashPassword,
  revokeSession,
  timingSafeEqualString,
  verifyPassword,
} from './server/auth';
import {
  appendAuditLog,
  deleteAnnouncementAttachmentFile,
  getAnnouncementAttachmentPath,
  loadDb,
  saveAnnouncementAttachmentFile,
  saveDb,
} from './server/db';
import { buildSpmbDapodikWorkbookBuffer } from './server/spmbExcel';
import {
  BULK_IMPORT_REGISTRY,
  buildImportTemplateWorkbook,
  commitBulkImportOperations,
  decodeAndValidateXlsxBase64,
  isValidBulkImportEntity,
  parseAndValidateImportWorkbook,
} from './server/excelBulkImport';
import {
  advanceAcademicYear,
  buildSpmbExcelFileName,
  computeFinalGrade,
  describeSpmbFilter,
  evaluateStudentDiscipline,
  filterSpmbRegistrations,
  generateComplaintTicketCode,
  generateRegistrationNumber,
  isSafeHttpUrl,
  isSafeImageSource,
  normalizeAnnouncementLetterFields,
  normalizeComplaintTicketCode,
  parseGradesCsv,
  projectAnnouncementForClient,
  projectComplaintForPublic,
  projectSpmbForPublicStatus,
  sanitizeAnnouncementFileName,
  shiftIsoDateByYears,
  shiftScheduleYears,
  sortSchoolEvents,
  summarizeFinanceForPublic,
  validateAnnouncementAttachmentPayload,
  validateComplaintSubmission,
  validateDapodikSpmbSubmission,
  validateMadingTransition,
  validateSpmbDocuments,
} from './src/lib/schoolLogic';
import {
  diffSiteSettings,
  moveItemInArray,
  normalizeSectionOrder,
} from './src/lib/cmsStudio';
import type {
  AcademicSemester,
  AttendanceStatus,
  ComplaintStatus,
  FinanceType,
  MadingCategory,
  MadingStatus,
  PublicBootstrapPayload,
  PushSegment,
  SchoolComplaint,
  SchoolEvent,
  SchoolEventCategory,
  SpmbPathway,
  SpmbStatus,
  StaffRole,
  StudentPortalResponse,
  TeacherCategory,
  ViolationSeverity,
} from './src/types';

const PORT = Number(process.env.PORT) || 3000;
const FISCAL_YEAR = 2026;

function getClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  // =========================================================================
  // 1. PUBLIC ENDPOINTS (Landing Page, SPMB, Parent Portal, Push Subscribe)
  // =========================================================================

  app.get('/api/public/bootstrap', (_req, res) => {
    const db = loadDb();
    const publicTeachers = db.teachers.map((t) => ({
      ...t,
      nip: t.showNipPublic ? t.nip : '',
    }));

    const publishedMading = db.mading
      .filter((m) => m.status === 'PUBLISHED')
      .sort((a, b) => (b.approvedAt || b.createdAt).localeCompare(a.approvedAt || a.createdAt));

    const payload: PublicBootstrapPayload = {
      settings: db.settings,
      announcements: db.announcements.map(projectAnnouncementForClient),
      events: sortSchoolEvents(db.events || []),
      teachers: publicTeachers,
      gallery: db.gallery,
      mading: publishedMading,
      classrooms: db.classrooms,
      financePublic: summarizeFinanceForPublic(db.financeTransactions, FISCAL_YEAR),
      notificationsPublic: db.pushNotifications
        .filter((n) => n.segment === 'SEMUA' || n.segment === 'ORANG_TUA')
        .filter((n) => !n.targetStudentId)
        .slice(0, 8),
      stats: {
        studentsCount: Math.max(db.settings.dapodikStudentTotal, db.students.length),
        teachersCount: db.teachers.length,
        rombelCount: db.classrooms.length,
        establishedYear: db.settings.establishedYear,
      },
    };
    res.json(payload);
  });

  // Public Official Announcement Attachment Download / Inline Preview
  app.get('/api/public/announcements/:id/attachment', (req, res) => {
    const db = loadDb();
    const ann = db.announcements.find((a) => a.id === req.params.id);
    if (!ann?.attachment?.storageName) {
      return res.status(404).json({ error: 'Lampiran surat resmi tidak ditemukan.' });
    }
    const filePath = getAnnouncementAttachmentPath(ann.attachment.storageName);
    if (!filePath) {
      return res.status(404).json({ error: 'Lampiran surat resmi tidak valid.' });
    }
    const safeName = sanitizeAnnouncementFileName(ann.attachment.fileName);
    const forceDownload = req.query.download === '1' || ann.attachment.mimeType === 'application/pdf';
    res.setHeader('Content-Type', ann.attachment.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `${forceDownload ? 'attachment' : 'inline'}; filename="${safeName}"`
    );
    return res.sendFile(filePath, (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ error: 'Berkas lampiran surat tidak ditemukan di penyimpanan.' });
      }
    });
  });

  app.post('/api/public/push-subscribe', (req, res) => {
    const db = loadDb();
    const { deviceLabel, segment, studentNisn } = req.body ?? {};
    const validSegments: PushSegment[] = [
      'SEMUA',
      'ORANG_TUA',
      'GURU',
      'OSIS',
      'KELAS_VII',
      'KELAS_VIII',
      'KELAS_IX',
    ];
    const safeSegment: PushSegment = validSegments.includes(segment) ? segment : 'ORANG_TUA';
    const sub = {
      id: createId('sub'),
      deviceLabel: String(deviceLabel || 'Perangkat Browser').slice(0, 80),
      segment: safeSegment,
      studentNisn: studentNisn ? String(studentNisn).trim().slice(0, 20) : undefined,
      subscribedAt: new Date().toISOString(),
    };
    db.pushSubscriptions.unshift(sub);
    saveDb(db);
    res.status(201).json({ ok: true, subscription: sub, totalSubscribers: db.pushSubscriptions.length });
  });

  app.post('/api/public/spmb/register', (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`spmb:${ip}`, 15, 10 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak percobaan pendaftaran. Coba beberapa menit lagi.' });
    }

    const db = loadDb();
    const body = (req.body ?? {}) as Record<string, unknown>;
    const dapodikValidation = validateDapodikSpmbSubmission(body);
    if (!dapodikValidation.valid) {
      return res.status(400).json({ error: dapodikValidation.error });
    }

    const documents = Array.isArray(body.documents) ? body.documents : [];
    const docValidation = validateSpmbDocuments(documents);
    if (!docValidation.valid) {
      return res.status(400).json({ error: docValidation.errors.join(' ') });
    }

    const yearMatch = String(db.settings.spmbAcademicYear || '').match(/^(\d{4})/);
    const regYear = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();
    const regNumber = generateRegistrationNumber(regYear, db.spmbRegistrations.length);
    const now = new Date().toISOString();
    const record = {
      id: createId('spmb'),
      registrationNumber: regNumber,
      ...dapodikValidation.data,
      documents,
      status: 'MENUNGGU_VERIFIKASI' as SpmbStatus,
      reviewNote: 'Pendaftaran standar Dapodik berhasil diterima sistem. Menunggu verifikasi berkas oleh panitia SPMB SMPN 8 Bantan.',
      createdAt: now,
      updatedAt: now,
    };

    db.spmbRegistrations.unshift(record);
    saveDb(db);
    res.status(201).json({ registration: record });
  });

  app.get('/api/public/spmb/status/:regNumber', (req, res) => {
    const db = loadDb();
    const query = String(req.params.regNumber || '').trim().toUpperCase();
    const found = db.spmbRegistrations.find(
      (r) => r.registrationNumber.toUpperCase() === query || r.nisn === query
    );
    if (!found) {
      return res.status(404).json({
        error: 'Nomor registrasi atau NISN tidak ditemukan. Periksa kembali nomor bukti pendaftaran Anda.',
      });
    }
    res.json({ registration: projectSpmbForPublicStatus(found) });
  });

  // Passwordless Parent/Student Portal Lookup (NISN + Tanggal Lahir Anak)
  app.post('/api/portal/student-lookup', (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`portal:${ip}`, 30, 10 * 60 * 1000)) {
      return res.status(429).json({
        error: 'Terlalu banyak percobaan pencarian. Silakan tunggu beberapa menit atau hubungi Wali Kelas.',
      });
    }

    const { nisn, birthDate } = req.body ?? {};
    const cleanNisn = String(nisn || '').trim();
    const cleanBirthDate = String(birthDate || '').trim();

    if (!cleanNisn || !cleanBirthDate) {
      return res.status(400).json({ error: 'Masukkan NISN dan Tanggal Lahir anak dengan lengkap.' });
    }

    const db = loadDb();
    const student = db.students.find(
      (s) => s.nisn === cleanNisn && s.birthDate === cleanBirthDate
    );

    if (!student) {
      return res.status(404).json({
        error:
          'Data siswa tidak cocok. Pastikan NISN dan Tanggal Lahir anak sesuai data sekolah, atau hubungi TU via WhatsApp.',
      });
    }

    const classroom = db.classrooms.find((c) => c.id === student.classroomId) || null;
    const schedules = db.schedules.filter((s) => s.classroomId === student.classroomId);
    const attRecords = db.attendance
      .filter((a) => a.studentId === student.id)
      .sort((a, b) => b.date.localeCompare(a.date));

    const hadir = attRecords.filter((a) => a.status === 'HADIR').length;
    const sakit = attRecords.filter((a) => a.status === 'SAKIT').length;
    const izin = attRecords.filter((a) => a.status === 'IZIN').length;
    const alfa = attRecords.filter((a) => a.status === 'ALFA').length;
    const totalDays = attRecords.length;
    const percentage = totalDays > 0 ? Math.round((hadir / totalDays) * 100) : 100;

    const grades = db.grades.filter((g) => g.studentId === student.id);
    const averageScore =
      grades.length > 0
        ? Math.round((grades.reduce((acc, g) => acc + g.finalScore, 0) / grades.length) * 10) / 10
        : 0;

    const violations = db.studentViolations
      .filter((v) => v.studentId === student.id)
      .sort((a, b) => b.date.localeCompare(a.date));

    const disciplineSummary = evaluateStudentDiscipline(violations);

    const gradeSegment: PushSegment =
      classroom?.gradeLevel === 'VII'
        ? 'KELAS_VII'
        : classroom?.gradeLevel === 'VIII'
          ? 'KELAS_VIII'
          : 'KELAS_IX';

    const notifications = db.pushNotifications
      .filter(
        (n) =>
          n.targetStudentId === student.id ||
          (!n.targetStudentId &&
            (n.segment === 'SEMUA' || n.segment === 'ORANG_TUA' || n.segment === gradeSegment))
      )
      .slice(0, 10);

    const response: StudentPortalResponse = {
      student,
      classroom,
      schedules,
      attendanceSummary: {
        hadir,
        sakit,
        izin,
        alfa,
        percentage,
        recent: attRecords.slice(0, 10),
      },
      grades,
      averageScore,
      violations,
      disciplineSummary,
      notifications,
    };

    res.json(response);
  });

  // Public Complaint & Aspiration Submission (Rate-Limited)
  app.post('/api/public/complaints', (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`complaint-submit:${ip}`, 10, 15 * 60 * 1000)) {
      return res.status(429).json({
        error: 'Terlalu banyak pengiriman laporan dalam waktu singkat. Silakan tunggu beberapa menit.',
      });
    }

    const validation = validateComplaintSubmission(req.body ?? {});
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const db = loadDb();
    if (!Array.isArray(db.complaints)) db.complaints = [];
    const now = new Date().toISOString();
    const ticketCode = generateComplaintTicketCode(
      new Date().getFullYear(),
      db.complaints.map((c) => c.ticketCode)
    );

    const record: SchoolComplaint = {
      id: createId('cmp'),
      ticketCode,
      ...validation.data,
      status: 'BARU',
      adminResponse: '',
      createdAt: now,
      updatedAt: now,
    };

    db.complaints.unshift(record);
    saveDb(db);
    res.status(201).json({ ticket: projectComplaintForPublic(record) });
  });

  // Public Complaint Ticket Status Lookup (PII-Stripped & Rate-Limited)
  app.get('/api/public/complaints/track', (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`complaint-track:${ip}`, 30, 10 * 60 * 1000)) {
      return res.status(429).json({
        error: 'Terlalu banyak percobaan pelacakan kode tiket. Silakan coba beberapa menit lagi.',
      });
    }

    const code = normalizeComplaintTicketCode(String(req.query.ticket || ''));
    if (!code || code.length < 6 || code.length > 24) {
      return res.status(400).json({ error: 'Masukkan kode tiket yang valid (contoh: ADU-2026-001).' });
    }

    const db = loadDb();
    const found = (db.complaints || []).find(
      (c) => normalizeComplaintTicketCode(c.ticketCode) === code
    );
    if (!found) {
      return res.status(404).json({
        error: `Kode tiket "${code}" tidak ditemukan. Periksa kembali penulisan kode atau hubungi TU SMPN 8 Bantan.`,
      });
    }

    res.json({ ticket: projectComplaintForPublic(found) });
  });

  // =========================================================================
  // 2. AUTHENTICATION (First-Run Admin Claim + Scrypt Staff Login + Bearer)
  // =========================================================================

  app.get('/api/auth/status', (_req, res) => {
    const db = loadDb();
    const envConfigured = getEnvAdminPasscode().length > 0;
    const adminUser = db.staffUsers.find((u) => u.username === 'admin');
    const claimed = db.adminClaimed || Boolean(adminUser?.passwordHash) || envConfigured;
    res.json({
      adminClaimed: claimed,
      envPasscodeConfigured: envConfigured,
    });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    const db = loadDb();
    const envConfigured = getEnvAdminPasscode().length > 0;
    const adminUser = db.staffUsers.find((u) => u.username === 'admin');

    if (envConfigured || db.adminClaimed || (adminUser && adminUser.passwordHash)) {
      return res.status(409).json({
        error: 'Kata sandi Super Admin sudah ditetapkan. Silakan masuk menggunakan form login.',
      });
    }

    const { displayName, password } = req.body ?? {};
    const cleanPass = String(password || '');
    if (cleanPass.length < 6) {
      return res.status(400).json({ error: 'Kata sandi minimal 6 karakter.' });
    }

    const hash = hashPassword(cleanPass);
    if (adminUser) {
      adminUser.passwordHash = hash;
      if (displayName?.trim()) adminUser.displayName = String(displayName).trim();
    } else {
      db.staffUsers.unshift({
        id: 'usr-admin',
        username: 'admin',
        displayName: String(displayName || 'Super Admin SMPN 8 Bantan').trim(),
        roles: ['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'BENDAHARA', 'ADMIN_GURU', 'GURU_BK', 'OSIS'],
        passwordHash: hash,
        active: true,
        createdAt: new Date().toISOString(),
      });
    }
    db.adminClaimed = true;
    const activeAdmin = db.staffUsers.find((u) => u.username === 'admin')!;
    appendAuditLog(db, {
      actorName: activeAdmin.displayName,
      actorRoles: activeAdmin.roles,
      module: 'Autentikasi',
      action: 'KLAIM_SUPER_ADMIN',
      detail: 'Aktivasi kata sandi Super Admin perdana berhasil.',
    });
    saveDb(db);

    const session = createSession(activeAdmin);
    res.status(201).json({
      token: session.token,
      user: {
        id: activeAdmin.id,
        username: activeAdmin.username,
        displayName: activeAdmin.displayName,
        roles: activeAdmin.roles,
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`login:${ip}`, 25, 10 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak percobaan masuk. Tunggu beberapa menit.' });
    }

    const { username, password } = req.body ?? {};
    const cleanUser = String(username || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    if (!cleanUser || !cleanPass) {
      return res.status(400).json({ error: 'Username dan kata sandi wajib diisi.' });
    }

    const db = loadDb();
    const user = db.staffUsers.find((u) => u.username.toLowerCase() === cleanUser && u.active);
    if (!user) {
      return res.status(401).json({ error: 'Username atau kata sandi tidak sesuai.' });
    }

    const envPasscode = getEnvAdminPasscode();
    let valid = false;

    if (user.username === 'admin' && envPasscode.length > 0) {
      // Configured process.env.ADMIN_PASSCODE always overrides any claimed fallback hash
      valid = timingSafeEqualString(cleanPass, envPasscode);
    } else if (user.passwordHash) {
      valid = verifyPassword(cleanPass, user.passwordHash);
    }

    if (!valid) {
      return res.status(401).json({ error: 'Username atau kata sandi tidak sesuai.' });
    }

    const session = createSession(user);
    res.json({
      token: session.token,
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        roles: user.roles,
      },
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    revokeSession(req.headers.authorization);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const session = getSessionFromHeader(req.headers.authorization);
    if (!session) {
      return res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir.' });
    }
    res.json({
      user: {
        id: session.userId,
        username: session.username,
        displayName: session.displayName,
        roles: session.roles,
      },
    });
  });

  // =========================================================================
  // 3. PROTECTED ADMIN & STAFF MIDDLEWARE
  // =========================================================================

  function requireStaff(allowedRoles?: StaffRole[]): express.RequestHandler {
    return (req, res, next) => {
      const session = getSessionFromHeader(req.headers.authorization);
      if (!session) {
        return res.status(401).json({ error: 'Silakan masuk terlebih dahulu ke Dashboard Admin.' });
      }
      if (allowedRoles && !hasAnyRole(session.roles, allowedRoles)) {
        return res.status(403).json({
          error: 'Peran akun Anda tidak memiliki izin untuk melakukan tindakan ini.',
        });
      }
      (req as express.Request & { staffSession: typeof session }).staffSession = session;
      next();
    };
  }

  function getStaff(req: express.Request) {
    return (req as express.Request & { staffSession: ReturnType<typeof getSessionFromHeader> })
      .staffSession!;
  }

  // =========================================================================
  // 4. PROTECTED ADMIN API ROUTES (All 4 PRD Phases Integrated)
  // =========================================================================

  app.get('/api/admin/bootstrap', requireStaff(), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const canViewFinanceInternal = hasAnyRole(staff.roles, ['BENDAHARA', 'KEPALA_SEKOLAH']);
    const canViewComplaints = hasAnyRole(staff.roles, ['KEPALA_SEKOLAH', 'ADMIN_GURU', 'GURU_BK']);
    const canViewSpmb = hasAnyRole(staff.roles, ['KEPALA_SEKOLAH', 'ADMIN_GURU']);
    const canViewSiakad = hasAnyRole(staff.roles, ['KEPALA_SEKOLAH', 'ADMIN_GURU', 'GURU_BK']);
    const canViewUsers = hasAnyRole(staff.roles, ['SUPER_ADMIN']);
    const isOsisOnly = staff.roles.length === 1 && staff.roles[0] === 'OSIS';
    const financeSummary = summarizeFinanceForPublic(db.financeTransactions, FISCAL_YEAR);

    const latestAttDate =
      db.attendance.length > 0
        ? [...db.attendance].sort((a, b) => b.date.localeCompare(a.date))[0].date
        : new Date().toISOString().slice(0, 10);
    const todayAttendance = db.attendance.filter((a) => a.date === latestAttDate);
    const presentToday = todayAttendance.filter((a) => a.status === 'HADIR').length;
    const attendancePercent =
      todayAttendance.length > 0 ? Math.round((presentToday / todayAttendance.length) * 100) : 100;

    res.json({
      user: {
        id: staff.userId,
        username: staff.username,
        displayName: staff.displayName,
        roles: staff.roles,
      },
      kpis: {
        studentsCount: Math.max(db.settings.dapodikStudentTotal, db.students.length),
        siakadStudentsCount: db.students.length,
        teachersCount: db.teachers.length,
        attendancePercent,
        latestAttDate,
        spmbTotal: canViewSpmb ? db.spmbRegistrations.length : 0,
        spmbPending: canViewSpmb
          ? db.spmbRegistrations.filter((r) => r.status === 'MENUNGGU_VERIFIKASI').length
          : 0,
        madingPending: db.mading.filter((m) => m.status === 'PENDING_REVIEW').length,
        complaintsOpen: canViewComplaints
          ? (db.complaints || []).filter((c) => c.status === 'BARU').length
          : 0,
        violationsCount: canViewSiakad ? db.studentViolations.length : 0,
        financeBalance: isOsisOnly ? 0 : financeSummary.currentBalance,
        pushSubscribers: isOsisOnly ? 0 : db.pushSubscriptions.length,
      },
      settings: db.settings,
      announcements: db.announcements.map(projectAnnouncementForClient),
      events: sortSchoolEvents(db.events || []),
      teachers: db.teachers,
      gallery: db.gallery,
      mading: db.mading,
      spmbRegistrations: canViewSpmb ? db.spmbRegistrations : [],
      complaints: canViewComplaints ? db.complaints || [] : [],
      classrooms: canViewSiakad ? db.classrooms : [],
      students: canViewSiakad ? db.students : [],
      schedules: canViewSiakad ? db.schedules : [],
      attendance: canViewSiakad ? db.attendance : [],
      grades: canViewSiakad ? db.grades : [],
      violationTypes: canViewSiakad ? db.violationTypes : [],
      studentViolations: canViewSiakad ? db.studentViolations : [],
      financeSummary,
      financeTransactions: canViewFinanceInternal ? db.financeTransactions : [],
      auditLogs: isOsisOnly ? [] : db.auditLogs.slice(0, 50),
      pushNotifications: isOsisOnly ? [] : db.pushNotifications,
      staffUsers: canViewUsers
        ? db.staffUsers.map(({ id, username, displayName, roles, active, createdAt }) => ({
            id,
            username,
            displayName,
            roles,
            active,
            createdAt,
          }))
        : [],
      cmsRevisions: hasAnyRole(staff.roles, ['SUPER_ADMIN', 'KEPALA_SEKOLAH'])
        ? (db.cmsRevisions || []).slice(0, 25)
        : [],
    });
  });

  // --- Pengaduan & Aspirasi Management (RBAC Protected) ---
  const VALID_COMPLAINT_STATUSES: ComplaintStatus[] = ['BARU', 'DIPROSES', 'SELESAI'];

  app.put(
    '/api/admin/complaints/:id',
    requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU', 'GURU_BK']),
    (req, res) => {
      const staff = getStaff(req);
      const db = loadDb();
      if (!Array.isArray(db.complaints)) db.complaints = [];
      const idx = db.complaints.findIndex((c) => c.id === req.params.id);
      if (idx === -1) {
        return res.status(404).json({ error: 'Laporan pengaduan tidak ditemukan.' });
      }
      const existing = db.complaints[idx];
      const { status, adminResponse } = req.body ?? {};
      const nextStatus: ComplaintStatus = VALID_COMPLAINT_STATUSES.includes(status)
        ? status
        : existing.status;
      const nextResponse =
        adminResponse !== undefined ? String(adminResponse || '').trim().slice(0, 1500) : existing.adminResponse;

      if (nextStatus === 'SELESAI' && nextResponse.length < 5) {
        return res.status(400).json({
          error: 'Tuliskan tanggapan resmi sekolah minimal 5 karakter sebelum menandai tiket Selesai.',
        });
      }

      const now = new Date().toISOString();
      const responseUpdated = nextResponse !== existing.adminResponse && nextResponse.length > 0;
      db.complaints[idx] = {
        ...existing,
        status: nextStatus,
        adminResponse: nextResponse,
        respondedBy: responseUpdated || (nextResponse && !existing.respondedBy) ? staff.displayName : existing.respondedBy,
        respondedAt: responseUpdated || (nextResponse && !existing.respondedAt) ? now : existing.respondedAt,
        updatedAt: now,
      };

      appendAuditLog(db, {
        actorName: staff.displayName,
        actorRoles: staff.roles,
        module: 'Pengaduan',
        action: 'TINDAK_LANJUT_TIKET',
        detail: `Memperbarui tiket ${existing.ticketCode} ke status ${nextStatus}.`,
      });
      saveDb(db);
      res.json({ complaint: db.complaints[idx] });
    }
  );

  app.delete(
    '/api/admin/complaints/:id',
    requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH']),
    (req, res) => {
      const staff = getStaff(req);
      const db = loadDb();
      if (!Array.isArray(db.complaints)) db.complaints = [];
      const existing = db.complaints.find((c) => c.id === req.params.id);
      if (!existing) {
        return res.status(404).json({ error: 'Laporan pengaduan tidak ditemukan.' });
      }
      db.complaints = db.complaints.filter((c) => c.id !== req.params.id);
      appendAuditLog(db, {
        actorName: staff.displayName,
        actorRoles: staff.roles,
        module: 'Pengaduan',
        action: 'HAPUS_TIKET',
        detail: `Menghapus tiket pengaduan ${existing.ticketCode} ("${existing.subject}").`,
      });
      saveDb(db);
      res.json({ ok: true });
    }
  );

  // --- CMS Settings & Revision Snapshots ---
  const MAX_CMS_REVISIONS = 25;

  app.put('/api/admin/settings', requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const patch = req.body ?? {};

    const urlFields = ['mapsUrl', 'spmbPortalUrl', 'kubukuUrl'] as const;
    for (const field of urlFields) {
      if (patch[field] && !isSafeHttpUrl(String(patch[field]))) {
        return res.status(400).json({ error: `URL pada kolom ${field} harus diawali http:// atau https://.` });
      }
    }

    const imageFields = ['heroImage', 'principalPhoto', 'teachersGroupPhoto'] as const;
    for (const imgField of imageFields) {
      if (patch[imgField] && !isSafeImageSource(String(patch[imgField]))) {
        return res.status(400).json({
          error: `Sumber gambar pada kolom ${imgField} tidak valid. Gunakan aset sekolah, gambar JPG/PNG/WebP (maks. 2 MB), atau tautan https://.`,
        });
      }
    }

    const sanitizedMissions = Array.isArray(patch.missions)
      ? patch.missions
          .filter((m: { title?: string; description?: string }) => m && String(m.title || '').trim())
          .map((m: { title: string; description?: string }) => ({
            title: String(m.title).trim(),
            description: String(m.description || '').trim(),
          }))
      : db.settings.missions;

    const validSemesters: AcademicSemester[] = ['Ganjil', 'Genap'];
    const safeSemester: AcademicSemester = validSemesters.includes(patch.activeSemester)
      ? patch.activeSemester
      : db.settings.activeSemester || 'Ganjil';

    const previousSnapshot = structuredClone(db.settings);
    const nextSettings = {
      ...db.settings,
      ...patch,
      activeSemester: safeSemester,
      sections: {
        ...db.settings.sections,
        ...(patch.sections || {}),
      },
      sectionOrder: normalizeSectionOrder(
        patch.sectionOrder !== undefined ? patch.sectionOrder : db.settings.sectionOrder
      ),
      missions: sanitizedMissions.length > 0 ? sanitizedMissions : db.settings.missions,
      showPantunCorner:
        typeof patch.showPantunCorner === 'boolean'
          ? patch.showPantunCorner
          : db.settings.showPantunCorner !== false,
      featuredPantun:
        patch.featuredPantun !== undefined
          ? String(patch.featuredPantun).slice(0, 500)
          : db.settings.featuredPantun || '',
    };

    const diff = diffSiteSettings(previousSnapshot, nextSettings);
    if (!Array.isArray(db.cmsRevisions)) db.cmsRevisions = [];
    if (diff.changedFields.length > 0) {
      db.cmsRevisions.unshift({
        id: createId('rev'),
        createdAt: new Date().toISOString(),
        actorName: staff.displayName,
        actorRoles: staff.roles,
        summary: diff.summary,
        changedFields: diff.changedFields,
        snapshot: previousSnapshot,
      });
      if (db.cmsRevisions.length > MAX_CMS_REVISIONS) {
        db.cmsRevisions = db.cmsRevisions.slice(0, MAX_CMS_REVISIONS);
      }
    }

    db.settings = nextSettings;
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'CMS',
      action: 'PERBARUI_PENGATURAN',
      detail:
        diff.changedFields.length > 0
          ? `Memperbarui pengaturan portal (${diff.changedFields.join(', ')}).`
          : `Menyimpan ulang pengaturan portal tanpa perubahan bidang.`,
    });
    saveDb(db);
    res.json({
      settings: db.settings,
      revisionCount: db.cmsRevisions.length,
      cmsRevisions: db.cmsRevisions.slice(0, MAX_CMS_REVISIONS),
    });
  });

  app.get('/api/admin/cms/revisions', requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH']), (_req, res) => {
    const db = loadDb();
    res.json({ revisions: (db.cmsRevisions || []).slice(0, MAX_CMS_REVISIONS) });
  });

  app.post(
    '/api/admin/cms/revisions/:id/restore',
    requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH']),
    (req, res) => {
      const staff = getStaff(req);
      const db = loadDb();
      if (!Array.isArray(db.cmsRevisions)) db.cmsRevisions = [];
      const target = db.cmsRevisions.find((r) => r.id === req.params.id);
      if (!target) {
        return res.status(404).json({ error: 'Snapshot riwayat versi tidak ditemukan.' });
      }

      const previousSnapshot = structuredClone(db.settings);
      const restoredSettings = {
        ...structuredClone(target.snapshot),
        sectionOrder: normalizeSectionOrder(target.snapshot.sectionOrder),
      };
      const diff = diffSiteSettings(previousSnapshot, restoredSettings);

      // Always keep a snapshot of the state prior to restore so restore itself is undoable
      db.cmsRevisions.unshift({
        id: createId('rev'),
        createdAt: new Date().toISOString(),
        actorName: staff.displayName,
        actorRoles: staff.roles,
        summary: `Cadangan otomatis sebelum pemulihan (${diff.changedFields.join(', ') || 'Pengaturan'})`,
        changedFields: diff.changedFields,
        snapshot: previousSnapshot,
      });
      if (db.cmsRevisions.length > MAX_CMS_REVISIONS) {
        db.cmsRevisions = db.cmsRevisions.slice(0, MAX_CMS_REVISIONS);
      }

      db.settings = restoredSettings;
      appendAuditLog(db, {
        actorName: staff.displayName,
        actorRoles: staff.roles,
        module: 'CMS',
        action: 'PULIHKAN_VERSI_CMS',
        detail: `Memulihkan versi pengaturan portal dari ${target.createdAt} (${target.summary}).`,
      });
      saveDb(db);
      res.json({
        settings: db.settings,
        cmsRevisions: db.cmsRevisions.slice(0, MAX_CMS_REVISIONS),
      });
    }
  );

  // --- Announcements (Official School Letter Mode + Optional Attachment) ---
  app.post('/api/admin/announcements', requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const { title, content, dateLabel, isImportant, letterNumber, letterUrgency, recipient, attachmentUpload } =
      req.body ?? {};
    if (!title?.trim()) return res.status(400).json({ error: 'Judul / perihal pengumuman wajib diisi.' });

    const id = createId('ann');
    let savedAttachment:
      | {
          fileName: string;
          mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
          sizeBytes: number;
          storageName: string;
        }
      | undefined;

    if (attachmentUpload && typeof attachmentUpload === 'object') {
      const checked = validateAnnouncementAttachmentPayload(attachmentUpload);
      if (!checked.valid) {
        return res.status(400).json({ error: checked.error });
      }
      const storageName = `${id}.${checked.ext}`;
      saveAnnouncementAttachmentFile(storageName, checked.bytes);
      savedAttachment = {
        fileName: checked.fileName,
        mimeType: checked.mimeType,
        sizeBytes: checked.sizeBytes,
        storageName,
      };
    }

    const importantFlag = Boolean(isImportant ?? true);
    const letterMeta = normalizeAnnouncementLetterFields({
      letterNumber,
      letterUrgency,
      recipient,
      isImportant: importantFlag,
    });

    const item = {
      id,
      title: String(title).trim(),
      content: String(content || '').trim(),
      dateLabel: String(
        dateLabel ||
          new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
      ).trim(),
      isImportant: importantFlag,
      ...letterMeta,
      ...(savedAttachment ? { attachment: savedAttachment } : {}),
      createdAt: new Date().toISOString(),
    };
    db.announcements.unshift(item);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'CMS',
      action: 'TAMBAH_PENGUMUMAN',
      detail: `Menambahkan surat pengumuman: "${item.title}"${item.letterNumber ? ` (${item.letterNumber})` : ''}.`,
    });
    saveDb(db);
    res.status(201).json({ announcement: projectAnnouncementForClient(item) });
  });

  app.put('/api/admin/announcements/:id', requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const idx = db.announcements.findIndex((a) => a.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Pengumuman tidak ditemukan.' });
    const {
      title,
      content,
      dateLabel,
      isImportant,
      letterNumber,
      letterUrgency,
      recipient,
      attachmentUpload,
      removeAttachment,
    } = req.body ?? {};
    if (title !== undefined && !String(title).trim()) {
      return res.status(400).json({ error: 'Judul / perihal pengumuman wajib diisi.' });
    }
    const existing = db.announcements[idx];
    let nextAttachment = existing.attachment;

    if (attachmentUpload && typeof attachmentUpload === 'object') {
      const checked = validateAnnouncementAttachmentPayload(attachmentUpload);
      if (!checked.valid) {
        return res.status(400).json({ error: checked.error });
      }
      if (existing.attachment?.storageName) {
        deleteAnnouncementAttachmentFile(existing.attachment.storageName);
      }
      const storageName = `${existing.id}-${Date.now()}.${checked.ext}`;
      saveAnnouncementAttachmentFile(storageName, checked.bytes);
      nextAttachment = {
        fileName: checked.fileName,
        mimeType: checked.mimeType,
        sizeBytes: checked.sizeBytes,
        storageName,
      };
    } else if (removeAttachment === true) {
      if (existing.attachment?.storageName) {
        deleteAnnouncementAttachmentFile(existing.attachment.storageName);
      }
      nextAttachment = undefined;
    }

    const nextImportant = isImportant !== undefined ? Boolean(isImportant) : existing.isImportant;
    const letterMeta = normalizeAnnouncementLetterFields({
      letterNumber: letterNumber !== undefined ? letterNumber : existing.letterNumber,
      letterUrgency: letterUrgency !== undefined ? letterUrgency : existing.letterUrgency,
      recipient: recipient !== undefined ? recipient : existing.recipient,
      isImportant: nextImportant,
    });

    const updated = {
      ...existing,
      title: title !== undefined ? String(title).trim() : existing.title,
      content: content !== undefined ? String(content).trim() : existing.content,
      dateLabel:
        dateLabel !== undefined && String(dateLabel).trim()
          ? String(dateLabel).trim()
          : existing.dateLabel,
      isImportant: nextImportant,
      letterNumber: letterMeta.letterNumber,
      letterUrgency: letterMeta.letterUrgency,
      recipient: letterMeta.recipient,
      attachment: nextAttachment,
    };
    if (!updated.letterNumber) delete updated.letterNumber;
    if (!updated.recipient) delete updated.recipient;
    if (!updated.attachment) delete updated.attachment;

    db.announcements[idx] = updated;
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'CMS',
      action: 'UBAH_PENGUMUMAN',
      detail: `Memperbarui surat pengumuman: "${updated.title}".`,
    });
    saveDb(db);
    res.json({ announcement: projectAnnouncementForClient(updated) });
  });

  app.delete('/api/admin/announcements/:id', requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const existing = db.announcements.find((a) => a.id === req.params.id);
    if (!existing) return res.status(404).json({ error: 'Pengumuman tidak ditemukan.' });
    if (existing.attachment?.storageName) {
      deleteAnnouncementAttachmentFile(existing.attachment.storageName);
    }
    db.announcements = db.announcements.filter((a) => a.id !== req.params.id);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'CMS',
      action: 'HAPUS_PENGUMUMAN',
      detail: `Menghapus pengumuman: "${existing.title}".`,
    });
    saveDb(db);
    res.json({ ok: true });
  });

  app.post('/api/admin/announcements/:id/pin', requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const idx = db.announcements.findIndex((a) => a.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Pengumuman tidak ditemukan.' });
    const [picked] = db.announcements.splice(idx, 1);
    picked.isImportant = true;
    db.announcements.unshift(picked);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'CMS',
      action: 'SEMATKAN_PENGUMUMAN',
      detail: `Menjadikan pengumuman utama di Hero: "${picked.title}".`,
    });
    saveDb(db);
    res.json({
      announcement: projectAnnouncementForClient(picked),
      announcements: db.announcements.map(projectAnnouncementForClient),
    });
  });

  app.post('/api/admin/announcements/:id/move', requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const direction = req.body?.direction === 'up' ? 'up' : req.body?.direction === 'down' ? 'down' : null;
    if (!direction) return res.status(400).json({ error: 'Arah perpindahan tidak valid.' });
    const idx = db.announcements.findIndex((a) => a.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Pengumuman tidak ditemukan.' });
    const moved = moveItemInArray(db.announcements, idx, direction);
    if (moved !== db.announcements) {
      db.announcements = moved;
      appendAuditLog(db, {
        actorName: staff.displayName,
        actorRoles: staff.roles,
        module: 'CMS',
        action: 'URUTKAN_PENGUMUMAN',
        detail: `Menggeser urutan pengumuman "${db.announcements[direction === 'up' ? idx - 1 : idx + 1]?.title || req.params.id}" ke ${direction === 'up' ? 'atas' : 'bawah'}.`,
      });
      saveDb(db);
    }
    res.json({ announcements: db.announcements.map(projectAnnouncementForClient) });
  });

  // --- School Events / Agenda Tahunan CRUD ---
  const VALID_EVENT_CATEGORIES: SchoolEventCategory[] = ['Akademik', 'SPMB', 'Kesiswaan', 'Hari Besar', 'Rapat'];
  const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  app.post('/api/admin/events', requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const { title, category, startDate, endDate, location, description, isPinned, isAnnual, academicYear } =
      req.body ?? {};
    if (!title?.trim()) return res.status(400).json({ error: 'Judul event/agenda wajib diisi.' });
    const cleanStart = String(startDate || '').trim();
    if (!ISO_DATE_RE.test(cleanStart)) {
      return res.status(400).json({ error: 'Tanggal mulai harus menggunakan format YYYY-MM-DD.' });
    }
    const cleanEnd = endDate ? String(endDate).trim() : '';
    if (cleanEnd && !ISO_DATE_RE.test(cleanEnd)) {
      return res.status(400).json({ error: 'Tanggal selesai harus menggunakan format YYYY-MM-DD.' });
    }
    if (cleanEnd && cleanEnd < cleanStart) {
      return res.status(400).json({ error: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.' });
    }
    const eventItem: SchoolEvent = {
      id: createId('evt'),
      title: String(title).trim(),
      category: VALID_EVENT_CATEGORIES.includes(category) ? category : 'Akademik',
      startDate: cleanStart,
      ...(cleanEnd ? { endDate: cleanEnd } : {}),
      location: String(location || 'SMPN 8 Bantan, Desa Muntai').trim(),
      description: String(description || '').trim(),
      isPinned: Boolean(isPinned),
      isAnnual: Boolean(isAnnual),
      academicYear: String(academicYear || db.settings.spmbAcademicYear || '2026/2027').trim(),
      createdAt: new Date().toISOString(),
    };
    if (!Array.isArray(db.events)) db.events = [];
    db.events.unshift(eventItem);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'Agenda & Event',
      action: 'TAMBAH_EVENT',
      detail: `Menambahkan agenda sekolah: "${eventItem.title}" (${eventItem.startDate}).`,
    });
    saveDb(db);
    res.status(201).json({ event: eventItem });
  });

  app.put('/api/admin/events/:id', requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    if (!Array.isArray(db.events)) db.events = [];
    const idx = db.events.findIndex((ev) => ev.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Agenda sekolah tidak ditemukan.' });
    const existing = db.events[idx];
    const { title, category, startDate, endDate, location, description, isPinned, isAnnual, academicYear } =
      req.body ?? {};
    if (title !== undefined && !String(title).trim()) {
      return res.status(400).json({ error: 'Judul event/agenda tidak boleh kosong.' });
    }
    const nextStart = startDate !== undefined ? String(startDate).trim() : existing.startDate;
    if (!ISO_DATE_RE.test(nextStart)) {
      return res.status(400).json({ error: 'Tanggal mulai harus menggunakan format YYYY-MM-DD.' });
    }
    let nextEnd = existing.endDate;
    if (endDate !== undefined) {
      const cleanEnd = String(endDate || '').trim();
      if (cleanEnd && !ISO_DATE_RE.test(cleanEnd)) {
        return res.status(400).json({ error: 'Tanggal selesai harus menggunakan format YYYY-MM-DD.' });
      }
      if (cleanEnd && cleanEnd < nextStart) {
        return res.status(400).json({ error: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.' });
      }
      nextEnd = cleanEnd || undefined;
    }
    db.events[idx] = {
      ...existing,
      title: title !== undefined ? String(title).trim() : existing.title,
      category: VALID_EVENT_CATEGORIES.includes(category) ? category : existing.category,
      startDate: nextStart,
      endDate: nextEnd,
      location: location !== undefined ? String(location).trim() : existing.location,
      description: description !== undefined ? String(description).trim() : existing.description,
      isPinned: isPinned !== undefined ? Boolean(isPinned) : existing.isPinned,
      isAnnual: isAnnual !== undefined ? Boolean(isAnnual) : existing.isAnnual,
      academicYear:
        academicYear !== undefined && String(academicYear).trim()
          ? String(academicYear).trim()
          : existing.academicYear,
    };
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'Agenda & Event',
      action: 'UBAH_EVENT',
      detail: `Memperbarui agenda sekolah: "${db.events[idx].title}".`,
    });
    saveDb(db);
    res.json({ event: db.events[idx] });
  });

  app.delete('/api/admin/events/:id', requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    if (!Array.isArray(db.events)) db.events = [];
    const existing = db.events.find((ev) => ev.id === req.params.id);
    if (!existing) return res.status(404).json({ error: 'Agenda sekolah tidak ditemukan.' });
    db.events = db.events.filter((ev) => ev.id !== req.params.id);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'Agenda & Event',
      action: 'HAPUS_EVENT',
      detail: `Menghapus agenda sekolah: "${existing.title}".`,
    });
    saveDb(db);
    res.json({ ok: true });
  });

  app.post('/api/admin/events/rollover', requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    if (!Array.isArray(db.events)) db.events = [];
    const sourceAcademicYear = String(req.body?.sourceAcademicYear || db.settings.spmbAcademicYear || '2026/2027').trim();
    const targetAcademicYear = String(req.body?.targetAcademicYear || advanceAcademicYear(sourceAcademicYear, 1)).trim();
    const srcStartMatch = sourceAcademicYear.match(/(\d{4})/);
    const tgtStartMatch = targetAcademicYear.match(/(\d{4})/);
    const rawDelta =
      srcStartMatch && tgtStartMatch ? Number(tgtStartMatch[1]) - Number(srcStartMatch[1]) : 1;
    const deltaYears = rawDelta >= 1 && rawDelta <= 10 ? rawDelta : 1;

    const annualCandidates = db.events.filter(
      (ev) => ev.isAnnual && ev.academicYear === sourceAcademicYear
    );
    const created: SchoolEvent[] = [];
    for (const src of annualCandidates) {
      const shiftedTitle = shiftScheduleYears(src.title, deltaYears);
      const shiftedStart = shiftIsoDateByYears(src.startDate, deltaYears);
      const alreadyExists = db.events.some(
        (ev) => ev.academicYear === targetAcademicYear && ev.startDate === shiftedStart && ev.title === shiftedTitle
      );
      if (alreadyExists) continue;
      const cloned: SchoolEvent = {
        id: createId('evt'),
        title: shiftedTitle,
        category: src.category,
        startDate: shiftedStart,
        ...(src.endDate ? { endDate: shiftIsoDateByYears(src.endDate, deltaYears) } : {}),
        location: src.location,
        description: shiftScheduleYears(src.description, deltaYears),
        isPinned: src.isPinned,
        isAnnual: true,
        academicYear: targetAcademicYear,
        createdAt: new Date().toISOString(),
      };
      db.events.push(cloned);
      created.push(cloned);
    }

    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'Agenda & Event',
      action: 'SALIN_AGENDA_TAHUNAN',
      detail: `Menyalin ${created.length} agenda tahunan dari ${sourceAcademicYear} ke ${targetAcademicYear}.`,
    });
    saveDb(db);
    res.status(201).json({ addedCount: created.length, targetAcademicYear, created });
  });

  // --- Teachers CRUD ---
  app.post('/api/admin/teachers', requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const { name, role, subject, badge, category, nip, showNipPublic, education, photo } = req.body ?? {};
    if (!name?.trim() || !role?.trim()) {
      return res.status(400).json({ error: 'Nama dan jabatan guru wajib diisi.' });
    }
    const cleanPhoto = photo ? String(photo).trim() : '';
    if (cleanPhoto && !isSafeImageSource(cleanPhoto)) {
      return res.status(400).json({
        error: 'Sumber foto guru tidak valid. Gunakan gambar JPG/PNG/WebP (maks. 2 MB) atau tautan https://.',
      });
    }
    const validCat: TeacherCategory[] = ['mapel', 'wali', 'staf'];
    const teacher = {
      id: createId('tch'),
      name: String(name).trim(),
      role: String(role).trim(),
      subject: String(subject || '-').trim(),
      badge: String(badge || 'Guru Mapel').trim(),
      category: (validCat.includes(category) ? category : 'mapel') as TeacherCategory,
      nip: String(nip || '').trim(),
      showNipPublic: Boolean(showNipPublic),
      education: String(education || 'S1 Pendidikan').trim(),
      ...(cleanPhoto ? { photo: cleanPhoto } : {}),
    };
    db.teachers.push(teacher);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'Guru & Staf',
      action: 'TAMBAH_GURU',
      detail: `Menambahkan profil pendidik: ${teacher.name}.`,
    });
    saveDb(db);
    res.status(201).json({ teacher });
  });

  app.put('/api/admin/teachers/:id', requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const idx = db.teachers.findIndex((t) => t.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Data guru tidak ditemukan.' });
    const existing = db.teachers[idx];
    const { name, role, subject, badge, category, nip, showNipPublic, education, photo } = req.body ?? {};
    let nextPhoto = existing.photo;
    if (photo !== undefined) {
      const cleanPhoto = String(photo || '').trim();
      if (cleanPhoto && !isSafeImageSource(cleanPhoto)) {
        return res.status(400).json({
          error: 'Sumber foto guru tidak valid. Gunakan gambar JPG/PNG/WebP (maks. 2 MB) atau tautan https://.',
        });
      }
      nextPhoto = cleanPhoto || undefined;
    }
    const validCat: TeacherCategory[] = ['mapel', 'wali', 'staf'];
    db.teachers[idx] = {
      ...existing,
      name: name !== undefined && String(name).trim() ? String(name).trim() : existing.name,
      role: role !== undefined && String(role).trim() ? String(role).trim() : existing.role,
      subject: subject !== undefined ? String(subject).trim() : existing.subject,
      badge: badge !== undefined && String(badge).trim() ? String(badge).trim() : existing.badge,
      category: validCat.includes(category) ? category : existing.category,
      nip: nip !== undefined ? String(nip).trim() : existing.nip,
      showNipPublic: showNipPublic !== undefined ? Boolean(showNipPublic) : existing.showNipPublic,
      education: education !== undefined && String(education).trim() ? String(education).trim() : existing.education,
      photo: nextPhoto,
    };
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'Guru & Staf',
      action: 'UBAH_GURU',
      detail: `Memperbarui profil pendidik: ${db.teachers[idx].name}.`,
    });
    saveDb(db);
    res.json({ teacher: db.teachers[idx] });
  });

  app.delete('/api/admin/teachers/:id', requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const existing = db.teachers.find((t) => t.id === req.params.id);
    if (!existing) return res.status(404).json({ error: 'Data guru tidak ditemukan.' });
    db.teachers = db.teachers.filter((t) => t.id !== req.params.id);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'Guru & Staf',
      action: 'HAPUS_GURU',
      detail: `Menghapus profil pendidik: ${existing.name}.`,
    });
    saveDb(db);
    res.json({ ok: true });
  });

  // --- Gallery CRUD ---
  app.post('/api/admin/gallery', requireStaff(['SUPER_ADMIN', 'ADMIN_GURU', 'KEPALA_SEKOLAH']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const { title, description, category, photo } = req.body ?? {};
    if (!title?.trim()) return res.status(400).json({ error: 'Judul foto galeri wajib diisi.' });
    const safePhoto =
      typeof photo === 'string' && isSafeImageSource(photo)
        ? photo.trim()
        : '/src/assets/images/hero_smpn8_campus_1796560908416.jpg';
    const item = {
      id: createId('gal'),
      title: String(title).trim(),
      description: String(description || '').trim(),
      category: String(category || 'Kegiatan').trim(),
      photo: safePhoto,
      createdAt: new Date().toISOString(),
    };
    db.gallery.unshift(item);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'CMS Galeri',
      action: 'TAMBAH_GALERI',
      detail: `Menambahkan foto galeri: "${item.title}".`,
    });
    saveDb(db);
    res.status(201).json({ item });
  });

  app.put('/api/admin/gallery/:id', requireStaff(['SUPER_ADMIN', 'ADMIN_GURU', 'KEPALA_SEKOLAH']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const idx = db.gallery.findIndex((g) => g.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Foto galeri tidak ditemukan.' });
    const { title, description, category, photo } = req.body ?? {};
    const existing = db.gallery[idx];
    const nextTitle = title !== undefined ? String(title).trim() : existing.title;
    if (!nextTitle) return res.status(400).json({ error: 'Judul foto galeri wajib diisi.' });
    if (photo !== undefined && String(photo).trim() && !isSafeImageSource(String(photo))) {
      return res.status(400).json({
        error: 'Sumber foto galeri tidak valid. Gunakan aset sekolah, gambar JPG/PNG/WebP (maks. 2 MB), atau tautan https://.',
      });
    }
    db.gallery[idx] = {
      ...existing,
      title: nextTitle,
      description: description !== undefined ? String(description).trim() : existing.description,
      category: category !== undefined ? String(category).trim() || 'Kegiatan' : existing.category,
      photo:
        photo !== undefined && String(photo).trim() ? String(photo).trim() : existing.photo,
    };
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'CMS Galeri',
      action: 'EDIT_GALERI',
      detail: `Memperbarui foto galeri: "${db.gallery[idx].title}".`,
    });
    saveDb(db);
    res.json({ item: db.gallery[idx] });
  });

  app.delete('/api/admin/gallery/:id', requireStaff(['SUPER_ADMIN', 'ADMIN_GURU', 'KEPALA_SEKOLAH']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const existing = db.gallery.find((g) => g.id === req.params.id);
    db.gallery = db.gallery.filter((g) => g.id !== req.params.id);
    if (existing) {
      appendAuditLog(db, {
        actorName: staff.displayName,
        actorRoles: staff.roles,
        module: 'CMS Galeri',
        action: 'HAPUS_GALERI',
        detail: `Menghapus foto galeri: "${existing.title}".`,
      });
    }
    saveDb(db);
    res.json({ ok: true });
  });

  // --- Mading OSIS & Strict Server-Side Admin Guru Gate ---
  app.post('/api/admin/mading', requireStaff(['OSIS', 'ADMIN_GURU', 'KEPALA_SEKOLAH', 'SUPER_ADMIN']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const { title, category, excerpt, body, authorStudentName, authorClass, photo, submitForReview } =
      req.body ?? {};

    if (!title?.trim() || !body?.trim() || !authorStudentName?.trim()) {
      return res.status(400).json({ error: 'Judul, isi artikel, dan nama penulis siswa wajib diisi.' });
    }

    const allowedCategories: MadingCategory[] = [
      'Prestasi',
      'Literasi',
      'Kegiatan',
      'Opini',
      'Karya Sastra',
      'Poster Digital',
    ];
    const safeCat: MadingCategory = allowedCategories.includes(category) ? category : 'Kegiatan';
    const safePhoto =
      typeof photo === 'string' && photo.startsWith('/src/assets/images/')
        ? photo
        : '/src/assets/images/scouts_activities_1796560913008.jpg';

    const status: MadingStatus = submitForReview ? 'PENDING_REVIEW' : 'DRAFT';
    const now = new Date().toISOString();
    const article = {
      id: createId('mad'),
      title: String(title).trim(),
      category: safeCat,
      excerpt: String(excerpt || String(body).slice(0, 140)).trim(),
      body: String(body).trim(),
      authorStudentName: String(authorStudentName).trim(),
      authorClass: String(authorClass || 'OSIS SMPN 8 Bantan').trim(),
      submittedByUserId: staff.userId,
      photo: safePhoto,
      status,
      createdAt: now,
      updatedAt: now,
      reviews: submitForReview
        ? [
            {
              id: createId('rev'),
              reviewerName: staff.displayName,
              action: 'SUBMITTED' as const,
              note: 'Diajukan untuk kurasi Admin Guru / Pembina OSIS.',
              timestamp: now,
            },
          ]
        : [],
    };

    db.mading.unshift(article);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'Mading OSIS',
      action: submitForReview ? 'AJUKAN_MADING' : 'SIMPAN_DRAF_MADING',
      detail: `Artikel "${article.title}" berstatus ${status}.`,
    });
    saveDb(db);
    res.status(201).json({ article });
  });

  app.post(
    '/api/admin/mading/:id/transition',
    requireStaff(['OSIS', 'ADMIN_GURU', 'KEPALA_SEKOLAH', 'SUPER_ADMIN']),
    (req, res) => {
      const staff = getStaff(req);
      const db = loadDb();
      const article = db.mading.find((m) => m.id === req.params.id);
      if (!article) return res.status(404).json({ error: 'Artikel mading tidak ditemukan.' });

      const { targetStatus, revisionNote, title, body, excerpt } = req.body ?? {};
      const check = validateMadingTransition({
        actorRoles: staff.roles,
        currentStatus: article.status,
        targetStatus,
        revisionNote,
      });

      if (!check.allowed) {
        return res.status(403).json({ error: check.reason });
      }

      if (title?.trim()) article.title = String(title).trim();
      if (body?.trim()) article.body = String(body).trim();
      if (excerpt?.trim()) article.excerpt = String(excerpt).trim();

      const now = new Date().toISOString();
      article.status = targetStatus;
      article.updatedAt = now;

      if (targetStatus === 'PUBLISHED') {
        article.approvedByName = staff.displayName;
        article.approvedAt = now;
        article.revisionNote = undefined;
        article.reviews.unshift({
          id: createId('rev'),
          reviewerName: staff.displayName,
          action: 'APPROVED',
          note: String(revisionNote || 'Disetujui dan ditayangkan oleh Admin Guru.').trim(),
          timestamp: now,
        });
      } else if (targetStatus === 'REVISION_NEEDED') {
        article.revisionNote = String(revisionNote).trim();
        article.reviews.unshift({
          id: createId('rev'),
          reviewerName: staff.displayName,
          action: 'REVISION_REQUESTED',
          note: String(revisionNote).trim(),
          timestamp: now,
        });
      } else if (targetStatus === 'PENDING_REVIEW') {
        article.reviews.unshift({
          id: createId('rev'),
          reviewerName: staff.displayName,
          action: 'SUBMITTED',
          note: 'Diajukan kembali untuk kurasi Admin Guru.',
          timestamp: now,
        });
      } else if (targetStatus === 'ARCHIVED') {
        article.reviews.unshift({
          id: createId('rev'),
          reviewerName: staff.displayName,
          action: 'ARCHIVED',
          note: String(revisionNote || 'Diarsipkan dari publikasi publik.').trim(),
          timestamp: now,
        });
      }

      appendAuditLog(db, {
        actorName: staff.displayName,
        actorRoles: staff.roles,
        module: 'Mading OSIS',
        action: `STATUS_${targetStatus}`,
        detail: `Mengubah status artikel "${article.title}" menjadi ${targetStatus}.`,
      });
      saveDb(db);
      res.json({ article });
    }
  );

  // --- SPMB Verification & Dapodik Excel (.xlsx) Export ---
  app.get(
    '/api/admin/spmb/export-xlsx',
    requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']),
    async (req, res) => {
      try {
        const staff = getStaff(req);
        const db = loadDb();

        const validStatuses: ('ALL' | SpmbStatus)[] = [
          'ALL',
          'MENUNGGU_VERIFIKASI',
          'DISETUJUI',
          'REVISI_BERKAS',
        ];
        const validPathways: ('ALL' | SpmbPathway)[] = [
          'ALL',
          'Zonasi',
          'Afirmasi',
          'Prestasi',
          'Perpindahan Orang Tua',
        ];
        const validCompleteness = ['ALL', 'COMPLETE', 'INCOMPLETE'] as const;

        const rawStatus = String(req.query.status || 'ALL') as 'ALL' | SpmbStatus;
        const rawPathway = String(req.query.pathway || 'ALL') as 'ALL' | SpmbPathway;
        const rawComp = String(req.query.completeness || 'ALL') as 'ALL' | 'COMPLETE' | 'INCOMPLETE';
        const search = String(req.query.q || '').trim().slice(0, 100);

        const criteria = {
          search,
          status: validStatuses.includes(rawStatus) ? rawStatus : ('ALL' as const),
          pathway: validPathways.includes(rawPathway) ? rawPathway : ('ALL' as const),
          completeness: validCompleteness.includes(rawComp) ? rawComp : ('ALL' as const),
        };

        const filteredItems = filterSpmbRegistrations(db.spmbRegistrations, criteria);
        if (filteredItems.length === 0) {
          return res.status(400).json({
            error: 'Tidak ada data pendaftar SPMB yang sesuai filter untuk diekspor ke Excel.',
          });
        }

        const filterMeta = describeSpmbFilter(criteria);
        const fileName = buildSpmbExcelFileName(
          db.settings.schoolName,
          db.settings.spmbAcademicYear,
          filterMeta.slug
        );

        const buffer = await buildSpmbDapodikWorkbookBuffer({
          items: filteredItems,
          schoolName: db.settings.schoolName,
          npsn: db.settings.npsn,
          academicYear: db.settings.spmbAcademicYear,
          filterLabel: filterMeta.label,
          exportedBy: staff.displayName,
        });

        appendAuditLog(db, {
          actorName: staff.displayName,
          actorRoles: staff.roles,
          module: 'SPMB',
          action: 'EKSPOR_EXCEL_DAPODIK',
          detail: `Mengekspor ${filteredItems.length} data pendaftar SPMB ke Excel (${filterMeta.label}).`,
        });
        saveDb(db);

        res.setHeader(
          'Content-Type',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'no-store');
        res.send(buffer);
      } catch (err) {
        console.error('Failed to generate SPMB Excel export:', err);
        res.status(500).json({ error: 'Gagal menyiapkan berkas Excel SPMB. Silakan coba lagi.' });
      }
    }
  );

  // --- Unified Bulk Excel (.xlsx) Import Engine (6 High-Volume Modules, Strict Per-Entity RBAC) ---
  app.get('/api/admin/import/:entity/template', requireStaff(), async (req, res) => {
    try {
      const entityParam = String(req.params.entity || '').trim().toLowerCase();
      if (!isValidBulkImportEntity(entityParam)) {
        return res.status(404).json({ error: 'Modul impor Excel tidak dikenali.' });
      }
      const staff = getStaff(req);
      const cfg = BULK_IMPORT_REGISTRY[entityParam];
      if (!hasAnyRole(staff.roles, cfg.allowedRoles)) {
        return res.status(403).json({
          error: `Peran Anda tidak diizinkan mengunduh template impor ${cfg.label}.`,
        });
      }

      const db = loadDb();
      const { buffer, fileName } = await buildImportTemplateWorkbook(entityParam, db);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store');
      res.send(buffer);
    } catch (err) {
      console.error('Failed to generate Excel import template:', err);
      res.status(500).json({ error: 'Gagal membuat template Excel (.xlsx).' });
    }
  });

  app.post('/api/admin/import/:entity/preview', requireStaff(), async (req, res) => {
    try {
      const entityParam = String(req.params.entity || '').trim().toLowerCase();
      if (!isValidBulkImportEntity(entityParam)) {
        return res.status(404).json({ error: 'Modul impor Excel tidak dikenali.' });
      }
      const staff = getStaff(req);
      const cfg = BULK_IMPORT_REGISTRY[entityParam];
      if (!hasAnyRole(staff.roles, cfg.allowedRoles)) {
        return res.status(403).json({
          error: `Peran Anda tidak memiliki hak impor Excel untuk modul ${cfg.label}.`,
        });
      }

      const decoded = decodeAndValidateXlsxBase64(req.body?.dataBase64);
      if (!decoded.valid) {
        return res.status(400).json({ error: decoded.error });
      }

      const mode = req.body?.mode === 'insert_only' ? 'insert_only' : 'upsert';
      const db = loadDb();
      const parsed = await parseAndValidateImportWorkbook(entityParam, decoded.buffer, db, mode);
      if (!parsed.valid) {
        return res.status(400).json({ error: parsed.error });
      }

      res.json(parsed.bundle.preview);
    } catch (err) {
      console.error('Failed to preview Excel import:', err);
      res.status(500).json({ error: 'Gagal memvalidasi berkas Excel (.xlsx).' });
    }
  });

  app.post('/api/admin/import/:entity/commit', requireStaff(), async (req, res) => {
    try {
      const entityParam = String(req.params.entity || '').trim().toLowerCase();
      if (!isValidBulkImportEntity(entityParam)) {
        return res.status(404).json({ error: 'Modul impor Excel tidak dikenali.' });
      }
      const staff = getStaff(req);
      const cfg = BULK_IMPORT_REGISTRY[entityParam];
      if (!hasAnyRole(staff.roles, cfg.allowedRoles)) {
        return res.status(403).json({
          error: `Peran Anda tidak memiliki hak impor Excel untuk modul ${cfg.label}.`,
        });
      }

      const decoded = decodeAndValidateXlsxBase64(req.body?.dataBase64);
      if (!decoded.valid) {
        return res.status(400).json({ error: decoded.error });
      }

      const mode = req.body?.mode === 'insert_only' ? 'insert_only' : 'upsert';
      const db = loadDb();
      const parsed = await parseAndValidateImportWorkbook(entityParam, decoded.buffer, db, mode);
      if (!parsed.valid) {
        return res.status(400).json({ error: parsed.error });
      }
      if (parsed.bundle.preview.summary.validCount === 0) {
        return res.status(400).json({
          error: 'Tidak ada baris valid untuk disimpan. Perbaiki baris galat pada berkas Excel Anda.',
        });
      }

      const result = commitBulkImportOperations({
        entity: entityParam,
        mode,
        bundle: parsed.bundle,
        db,
        actorName: staff.displayName,
        actorRoles: staff.roles,
        createId,
      });
      saveDb(db);
      res.json(result);
    } catch (err) {
      console.error('Failed to commit Excel import:', err);
      res.status(500).json({ error: 'Gagal menyimpan data impor Excel (.xlsx).' });
    }
  });

  app.patch(
    '/api/admin/spmb/:id/status',
    requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']),
    (req, res) => {
      const staff = getStaff(req);
      const db = loadDb();
      const reg = db.spmbRegistrations.find((r) => r.id === req.params.id);
      if (!reg) return res.status(404).json({ error: 'Data pendaftar SPMB tidak ditemukan.' });

      const { status, reviewNote } = req.body ?? {};
      const allowed: SpmbStatus[] = ['MENUNGGU_VERIFIKASI', 'DISETUJUI', 'REVISI_BERKAS'];
      if (!allowed.includes(status)) {
        return res.status(400).json({ error: 'Status verifikasi SPMB tidak valid.' });
      }
      if (status === 'REVISI_BERKAS' && (!reviewNote || String(reviewNote).trim().length < 5)) {
        return res.status(400).json({ error: 'Mohon isi catatan berkas yang perlu diperbaiki.' });
      }

      reg.status = status;
      reg.reviewNote = String(reviewNote || 'Berkas telah diverifikasi oleh panitia SPMB.').trim();
      reg.updatedAt = new Date().toISOString();

      appendAuditLog(db, {
        actorName: staff.displayName,
        actorRoles: staff.roles,
        module: 'SPMB',
        action: `VERIFIKASI_${status}`,
        detail: `Memperbarui status ${reg.registrationNumber} (${reg.studentName}) menjadi ${status}.`,
      });

      db.pushNotifications.unshift({
        id: createId('push'),
        title: `Update Status SPMB: ${reg.registrationNumber}`,
        message: `Berkas pendaftaran atas nama ${reg.studentName} berstatus ${status.replace('_', ' ')}. ${reg.reviewNote}`,
        segment: 'ORANG_TUA',
        triggerType: 'AUTO_SPMB',
        sentBy: staff.displayName,
        sentAt: new Date().toISOString(),
        deliveredCount: 1,
      });

      saveDb(db);
      res.json({ registration: reg });
    }
  );

  // --- SIAKAD: Students, Schedules, Attendance, Grades ---
  app.post('/api/admin/students', requireStaff(['SUPER_ADMIN', 'ADMIN_GURU', 'GURU_BK']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const { nisn, name, birthDate, gender, classroomId, parentName, parentPhone } = req.body ?? {};
    if (!nisn?.trim() || !name?.trim() || !birthDate?.trim() || !classroomId) {
      return res.status(400).json({ error: 'NISN, Nama, Tanggal Lahir, dan Rombel wajib diisi.' });
    }
    if (db.students.some((s) => s.nisn === String(nisn).trim())) {
      return res.status(409).json({ error: 'NISN tersebut sudah terdaftar.' });
    }
    const cls = db.classrooms.find((c) => c.id === classroomId);
    if (!cls) return res.status(400).json({ error: 'Rombel tidak ditemukan.' });

    const student = {
      id: createId('stu'),
      nisn: String(nisn).trim(),
      name: String(name).trim(),
      birthDate: String(birthDate).trim(),
      gender: (gender === 'P' ? 'P' : 'L') as 'L' | 'P',
      classroomId: cls.id,
      classroomName: cls.name,
      parentName: String(parentName || '-').trim(),
      parentPhone: String(parentPhone || '-').trim(),
    };
    db.students.push(student);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'SIAKAD',
      action: 'TAMBAH_SISWA',
      detail: `Menambahkan siswa ${student.name} (${student.nisn}) ke rombel ${cls.name}.`,
    });
    saveDb(db);
    res.status(201).json({ student });
  });

  app.put('/api/admin/students/:id', requireStaff(['SUPER_ADMIN', 'ADMIN_GURU', 'GURU_BK']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const idx = db.students.findIndex((s) => s.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Data siswa tidak ditemukan.' });

    const existing = db.students[idx];
    const { nisn, name, birthDate, gender, classroomId, parentName, parentPhone } = req.body ?? {};
    const cleanNisn = nisn !== undefined ? String(nisn).trim() : existing.nisn;
    const cleanName = name !== undefined ? String(name).trim() : existing.name;
    const cleanBirthDate = birthDate !== undefined ? String(birthDate).trim() : existing.birthDate;

    if (!cleanNisn || !cleanName || !cleanBirthDate) {
      return res.status(400).json({ error: 'NISN, Nama, dan Tanggal Lahir wajib diisi.' });
    }
    if (db.students.some((s) => s.id !== existing.id && s.nisn === cleanNisn)) {
      return res.status(409).json({ error: 'NISN tersebut sudah digunakan oleh siswa lain.' });
    }

    const targetClassId = classroomId || existing.classroomId;
    const cls = db.classrooms.find((c) => c.id === targetClassId);
    if (!cls) return res.status(400).json({ error: 'Rombel tidak ditemukan.' });

    const updated = {
      ...existing,
      nisn: cleanNisn,
      name: cleanName,
      birthDate: cleanBirthDate,
      gender: (gender === 'P' ? 'P' : gender === 'L' ? 'L' : existing.gender) as 'L' | 'P',
      classroomId: cls.id,
      classroomName: cls.name,
      parentName: parentName !== undefined ? String(parentName).trim() || '-' : existing.parentName,
      parentPhone: parentPhone !== undefined ? String(parentPhone).trim() || '-' : existing.parentPhone,
    };
    db.students[idx] = updated;

    // Keep denormalized studentName & classroomName consistent in violation logs
    for (const v of db.studentViolations) {
      if (v.studentId === updated.id) {
        v.studentName = updated.name;
        v.classroomName = updated.classroomName;
      }
    }

    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'SIAKAD',
      action: 'UBAH_SISWA',
      detail: `Memperbarui data siswa ${updated.name} (${updated.nisn} · ${updated.classroomName}).`,
    });
    saveDb(db);
    res.json({ student: updated });
  });

  app.delete('/api/admin/students/:id', requireStaff(['SUPER_ADMIN', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const existing = db.students.find((s) => s.id === req.params.id);
    if (!existing) return res.status(404).json({ error: 'Data siswa tidak ditemukan.' });

    db.students = db.students.filter((s) => s.id !== existing.id);
    db.attendance = db.attendance.filter((a) => a.studentId !== existing.id);
    db.grades = db.grades.filter((g) => g.studentId !== existing.id);
    db.studentViolations = db.studentViolations.filter((v) => v.studentId !== existing.id);

    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'SIAKAD',
      action: 'HAPUS_SISWA',
      detail: `Menghapus data induk siswa ${existing.name} (${existing.nisn}) beserta catatan terkait.`,
    });
    saveDb(db);
    res.json({ ok: true });
  });

  app.post('/api/admin/attendance/bulk', requireStaff(['SUPER_ADMIN', 'ADMIN_GURU', 'GURU_BK']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const { classroomId, date, entries } = req.body ?? {};
    if (!classroomId || !date || !Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({ error: 'Rombel, tanggal, dan daftar presensi wajib diisi.' });
    }
    const validStatuses: AttendanceStatus[] = ['HADIR', 'SAKIT', 'IZIN', 'ALFA'];

    let alfaCount = 0;
    for (const entry of entries) {
      const status: AttendanceStatus = validStatuses.includes(entry.status) ? entry.status : 'HADIR';
      const existingIdx = db.attendance.findIndex(
        (a) => a.studentId === entry.studentId && a.date === date
      );
      const record = {
        id: existingIdx >= 0 ? db.attendance[existingIdx].id : createId('att'),
        studentId: String(entry.studentId),
        classroomId: String(classroomId),
        date: String(date),
        status,
        note: entry.note ? String(entry.note).trim() : undefined,
        recordedBy: staff.displayName,
      };
      if (existingIdx >= 0) db.attendance[existingIdx] = record;
      else db.attendance.unshift(record);

      if (status === 'ALFA') {
        alfaCount += 1;
        const student = db.students.find((s) => s.id === entry.studentId);
        if (student) {
          db.pushNotifications.unshift({
            id: createId('push'),
            title: `Info Kehadiran: ${student.name} (Alfa)`,
            message: `Pada tanggal ${date}, ${student.name} (${student.classroomName}) tercatat tidak hadir tanpa keterangan. Mohon konfirmasi kepada Wali Kelas.`,
            segment: 'ORANG_TUA',
            triggerType: 'AUTO_ATTENDANCE',
            targetStudentId: student.id,
            sentBy: staff.displayName,
            sentAt: new Date().toISOString(),
            deliveredCount: 1,
          });
        }
      }
    }

    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'SIAKAD Presensi',
      action: 'INPUT_PRESENSI',
      detail: `Mencatat presensi ${entries.length} siswa tanggal ${date} (${alfaCount} Alfa).`,
    });
    saveDb(db);
    res.json({ ok: true, savedCount: entries.length, alfaNotified: alfaCount });
  });

  app.post('/api/admin/grades/import', requireStaff(['SUPER_ADMIN', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const { csvText, semester } = req.body ?? {};
    const validNisnSet = new Set(db.students.map((s) => s.nisn));
    const parsed = parseGradesCsv(String(csvText || ''), validNisnSet);

    if (parsed.rows.length === 0) {
      return res.status(400).json({
        error: 'Tidak ada baris nilai valid yang dapat diimpor.',
        details: parsed.errors,
      });
    }

    const semLabel = String(semester || 'Ganjil 2026/2027').trim();
    const today = new Date().toISOString().slice(0, 10);

    for (const row of parsed.rows) {
      const stu = db.students.find((s) => s.nisn === row.nisn);
      if (!stu) continue;
      const { finalScore, predicate } = computeFinalGrade(row.formative, row.summative);
      const existingIdx = db.grades.findIndex(
        (g) =>
          g.studentId === stu.id &&
          g.subject.toLowerCase() === row.subject.toLowerCase() &&
          g.semester === semLabel
      );
      const gradeRec = {
        id: existingIdx >= 0 ? db.grades[existingIdx].id : createId('grd'),
        studentId: stu.id,
        subject: row.subject,
        semester: semLabel,
        formative: row.formative,
        summative: row.summative,
        finalScore,
        predicate,
        updatedAt: today,
      };
      if (existingIdx >= 0) db.grades[existingIdx] = gradeRec;
      else db.grades.push(gradeRec);
    }

    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'SIAKAD Nilai',
      action: 'IMPOR_NILAI_CSV',
      detail: `Berhasil mengimpor ${parsed.rows.length} entri nilai (${parsed.errors.length} baris dilewati).`,
    });
    saveDb(db);
    res.json({ importedCount: parsed.rows.length, errors: parsed.errors });
  });

  app.post('/api/admin/grades', requireStaff(['SUPER_ADMIN', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const { studentId, subject, semester, formative, summative } = req.body ?? {};
    const stu = db.students.find((s) => s.id === studentId);
    if (!stu) return res.status(404).json({ error: 'Siswa tidak ditemukan.' });
    if (!subject?.trim()) return res.status(400).json({ error: 'Mata pelajaran wajib diisi.' });
    const f = Number(formative);
    const sm = Number(summative);
    if (!Number.isFinite(f) || !Number.isFinite(sm) || f < 0 || f > 100 || sm < 0 || sm > 100) {
      return res.status(400).json({ error: 'Nilai formatif dan sumatif harus antara 0 sampai 100.' });
    }
    const semLabel = String(semester || 'Ganjil 2026/2027').trim();
    const { finalScore, predicate } = computeFinalGrade(f, sm);
    const today = new Date().toISOString().slice(0, 10);

    const existingIdx = db.grades.findIndex(
      (g) =>
        g.studentId === stu.id &&
        g.subject.toLowerCase() === String(subject).trim().toLowerCase() &&
        g.semester === semLabel
    );
    const record = {
      id: existingIdx >= 0 ? db.grades[existingIdx].id : createId('grd'),
      studentId: stu.id,
      subject: String(subject).trim(),
      semester: semLabel,
      formative: f,
      summative: sm,
      finalScore,
      predicate,
      updatedAt: today,
    };
    if (existingIdx >= 0) db.grades[existingIdx] = record;
    else db.grades.unshift(record);

    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'SIAKAD Nilai',
      action: 'SIMPAN_NILAI',
      detail: `Menyimpan nilai ${record.subject} untuk ${stu.name} (Akhir: ${finalScore} / ${predicate}).`,
    });
    saveDb(db);
    res.status(201).json({ grade: record });
  });

  app.put('/api/admin/grades/:id', requireStaff(['SUPER_ADMIN', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const idx = db.grades.findIndex((g) => g.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Entri nilai tidak ditemukan.' });
    const existing = db.grades[idx];
    const { subject, semester, formative, summative } = req.body ?? {};
    const f = formative !== undefined ? Number(formative) : existing.formative;
    const sm = summative !== undefined ? Number(summative) : existing.summative;
    if (!Number.isFinite(f) || !Number.isFinite(sm) || f < 0 || f > 100 || sm < 0 || sm > 100) {
      return res.status(400).json({ error: 'Nilai formatif dan sumatif harus antara 0 sampai 100.' });
    }
    const { finalScore, predicate } = computeFinalGrade(f, sm);
    const updated = {
      ...existing,
      subject: subject !== undefined && String(subject).trim() ? String(subject).trim() : existing.subject,
      semester: semester !== undefined && String(semester).trim() ? String(semester).trim() : existing.semester,
      formative: f,
      summative: sm,
      finalScore,
      predicate,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    db.grades[idx] = updated;
    const stu = db.students.find((s) => s.id === updated.studentId);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'SIAKAD Nilai',
      action: 'UBAH_NILAI',
      detail: `Memperbarui nilai ${updated.subject} (${stu?.name || updated.studentId}) menjadi ${finalScore} (${predicate}).`,
    });
    saveDb(db);
    res.json({ grade: updated });
  });

  app.delete('/api/admin/grades/:id', requireStaff(['SUPER_ADMIN', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const existing = db.grades.find((g) => g.id === req.params.id);
    if (!existing) return res.status(404).json({ error: 'Entri nilai tidak ditemukan.' });
    db.grades = db.grades.filter((g) => g.id !== existing.id);
    const stu = db.students.find((s) => s.id === existing.studentId);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'SIAKAD Nilai',
      action: 'HAPUS_NILAI',
      detail: `Menghapus nilai ${existing.subject} milik ${stu?.name || existing.studentId}.`,
    });
    saveDb(db);
    res.json({ ok: true });
  });

  app.post('/api/admin/schedules', requireStaff(['SUPER_ADMIN', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const { classroomId, day, timeSlot, subject, teacherName } = req.body ?? {};
    const validDays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const;
    if (!classroomId || !validDays.includes(day) || !timeSlot?.trim() || !subject?.trim()) {
      return res.status(400).json({ error: 'Rombel, hari, jam, dan mata pelajaran wajib diisi.' });
    }
    const item = {
      id: createId('sch'),
      classroomId: String(classroomId),
      day,
      timeSlot: String(timeSlot).trim(),
      subject: String(subject).trim(),
      teacherName: String(teacherName || '-').trim(),
    };
    db.schedules.push(item);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'SIAKAD Jadwal',
      action: 'TAMBAH_JADWAL',
      detail: `Menambahkan jadwal ${item.subject} (${item.day} ${item.timeSlot}).`,
    });
    saveDb(db);
    res.status(201).json({ schedule: item });
  });

  app.put('/api/admin/schedules/:id', requireStaff(['SUPER_ADMIN', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const idx = db.schedules.findIndex((s) => s.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Jadwal tidak ditemukan.' });
    const existing = db.schedules[idx];
    const { classroomId, day, timeSlot, subject, teacherName } = req.body ?? {};
    const validDays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const;
    const updated = {
      ...existing,
      classroomId: classroomId ? String(classroomId) : existing.classroomId,
      day: validDays.includes(day) ? day : existing.day,
      timeSlot: timeSlot !== undefined && String(timeSlot).trim() ? String(timeSlot).trim() : existing.timeSlot,
      subject: subject !== undefined && String(subject).trim() ? String(subject).trim() : existing.subject,
      teacherName: teacherName !== undefined ? String(teacherName).trim() || '-' : existing.teacherName,
    };
    db.schedules[idx] = updated;
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'SIAKAD Jadwal',
      action: 'UBAH_JADWAL',
      detail: `Memperbarui jadwal ${updated.subject} (${updated.day} ${updated.timeSlot}).`,
    });
    saveDb(db);
    res.json({ schedule: updated });
  });

  app.delete('/api/admin/schedules/:id', requireStaff(['SUPER_ADMIN', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const existing = db.schedules.find((s) => s.id === req.params.id);
    if (!existing) return res.status(404).json({ error: 'Jadwal tidak ditemukan.' });
    db.schedules = db.schedules.filter((s) => s.id !== existing.id);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'SIAKAD Jadwal',
      action: 'HAPUS_JADWAL',
      detail: `Menghapus jadwal ${existing.subject} (${existing.day} ${existing.timeSlot}).`,
    });
    saveDb(db);
    res.json({ ok: true });
  });

  // --- Discipline / Violation Points ---
  app.post('/api/admin/violation-types', requireStaff(['SUPER_ADMIN', 'GURU_BK', 'KEPALA_SEKOLAH']), (req, res) => {
    const db = loadDb();
    const { code, label, severity, points } = req.body ?? {};
    if (!code?.trim() || !label?.trim() || !Number.isFinite(Number(points))) {
      return res.status(400).json({ error: 'Kode, deskripsi pelanggaran, dan bobot poin wajib diisi.' });
    }
    const allowedSev: ViolationSeverity[] = ['RINGAN', 'SEDANG', 'BERAT'];
    const vt = {
      id: createId('vt'),
      code: String(code).trim().toUpperCase(),
      label: String(label).trim(),
      severity: (allowedSev.includes(severity) ? severity : 'RINGAN') as ViolationSeverity,
      points: Math.max(1, Math.min(100, Math.round(Number(points)))),
    };
    db.violationTypes.push(vt);
    saveDb(db);
    res.status(201).json({ violationType: vt });
  });

  app.post('/api/admin/violations', requireStaff(['SUPER_ADMIN', 'GURU_BK', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const { studentId, violationTypeId, date, chronology, followUpAction, isMeritReduction, meritPoints } =
      req.body ?? {};

    const student = db.students.find((s) => s.id === studentId);
    if (!student) return res.status(404).json({ error: 'Siswa tidak ditemukan.' });
    if (!chronology?.trim()) return res.status(400).json({ error: 'Kronologi kejadian/pembinaan wajib diisi.' });

    let label = 'Pembinaan & Pengurangan Poin Perilaku Positif';
    let severity: ViolationSeverity = 'RINGAN';
    let points = -Math.abs(Number(meritPoints || 5));

    if (!isMeritReduction) {
      const vt = db.violationTypes.find((t) => t.id === violationTypeId);
      if (!vt) return res.status(400).json({ error: 'Jenis pelanggaran tata tertib harus dipilih.' });
      label = vt.label;
      severity = vt.severity;
      points = vt.points;
    }

    const record = {
      id: createId('sv'),
      studentId: student.id,
      studentName: student.name,
      classroomName: student.classroomName,
      violationTypeId: isMeritReduction ? 'MERIT' : String(violationTypeId),
      violationLabel: label,
      severity,
      points,
      date: String(date || new Date().toISOString().slice(0, 10)),
      chronology: String(chronology).trim(),
      followUpAction: String(followUpAction || 'Pendampingan oleh Guru BK / Wali Kelas.').trim(),
      recordedBy: staff.displayName,
      createdAt: new Date().toISOString(),
    };

    db.studentViolations.unshift(record);

    const evalSummary = evaluateStudentDiscipline(
      db.studentViolations.filter((v) => v.studentId === student.id)
    );

    db.pushNotifications.unshift({
      id: createId('push'),
      title: isMeritReduction
        ? `Apresiasi Pembinaan: ${student.name}`
        : `Catatan Kedisiplinan: ${student.name} (+${points} poin)`,
      message: `${label}. Total akumulasi saat ini: ${evalSummary.totalPoints} poin (${evalSummary.label}).`,
      segment: 'ORANG_TUA',
      triggerType: 'AUTO_VIOLATION',
      targetStudentId: student.id,
      sentBy: staff.displayName,
      sentAt: new Date().toISOString(),
      deliveredCount: 1,
    });

    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'Poin Pelanggaran',
      action: isMeritReduction ? 'PEMBINAAN_REDUKSI' : 'CATAT_PELANGGARAN',
      detail: `${student.name} (${student.classroomName}): ${label} (${points > 0 ? `+${points}` : points} poin).`,
    });
    saveDb(db);
    res.status(201).json({ record, disciplineSummary: evalSummary });
  });

  // --- Finance & Audit Trail (Restricted to Bendahara, Kepala Sekolah, Super Admin) ---
  app.post('/api/admin/finance', requireStaff(['SUPER_ADMIN', 'BENDAHARA', 'KEPALA_SEKOLAH']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const { date, quarter, type, category, description, amount, receiptCode } = req.body ?? {};
    const numAmount = Number(amount);
    if (!date || !category?.trim() || !description?.trim() || !Number.isFinite(numAmount) || numAmount <= 0) {
      return res.status(400).json({ error: 'Tanggal, pos anggaran, uraian, dan nominal (> 0) wajib diisi.' });
    }
    const validTypes: FinanceType[] = ['PEMASUKAN', 'PENGELUARAN'];
    const safeType: FinanceType = validTypes.includes(type) ? type : 'PENGELUARAN';
    const validQuarters = ['TW 1', 'TW 2', 'TW 3', 'TW 4'] as const;
    const safeQuarter = validQuarters.includes(quarter) ? quarter : 'TW 4';

    const tx = {
      id: createId('fin'),
      date: String(date),
      quarter: safeQuarter,
      fiscalYear: FISCAL_YEAR,
      type: safeType,
      category: String(category).trim(),
      description: String(description).trim(),
      amount: Math.round(numAmount),
      receiptCode: String(receiptCode || `KW-${Date.now().toString().slice(-5)}`).trim(),
      createdBy: staff.displayName,
      createdAt: new Date().toISOString(),
    };

    db.financeTransactions.unshift(tx);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'Keuangan',
      action: `TAMBAH_${safeType}`,
      detail: `${tx.category}: ${tx.description} (Rp${tx.amount.toLocaleString('id-ID')}) [${tx.receiptCode}].`,
    });
    saveDb(db);
    res.status(201).json({
      transaction: tx,
      financeSummary: summarizeFinanceForPublic(db.financeTransactions, FISCAL_YEAR),
    });
  });

  app.delete('/api/admin/finance/:id', requireStaff(['SUPER_ADMIN', 'BENDAHARA', 'KEPALA_SEKOLAH']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const existing = db.financeTransactions.find((f) => f.id === req.params.id);
    if (!existing) return res.status(404).json({ error: 'Transaksi tidak ditemukan.' });

    db.financeTransactions = db.financeTransactions.filter((f) => f.id !== req.params.id);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'Keuangan',
      action: 'HAPUS_TRANSAKSI',
      detail: `Menghapus entri "${existing.description}" senilai Rp${existing.amount.toLocaleString('id-ID')}.`,
    });
    saveDb(db);
    res.json({ ok: true });
  });

  // --- Push Notification Broadcast ---
  app.post('/api/admin/push/broadcast', requireStaff(['SUPER_ADMIN', 'KEPALA_SEKOLAH', 'ADMIN_GURU']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const { title, message, segment } = req.body ?? {};
    if (!title?.trim() || !message?.trim()) {
      return res.status(400).json({ error: 'Judul dan isi pengumuman push wajib diisi.' });
    }
    const validSegments: PushSegment[] = [
      'SEMUA',
      'ORANG_TUA',
      'GURU',
      'OSIS',
      'KELAS_VII',
      'KELAS_VIII',
      'KELAS_IX',
    ];
    const safeSegment: PushSegment = validSegments.includes(segment) ? segment : 'SEMUA';
    const matchingSubs = db.pushSubscriptions.filter(
      (s) => safeSegment === 'SEMUA' || s.segment === safeSegment || s.segment === 'SEMUA'
    ).length;

    const record = {
      id: createId('push'),
      title: String(title).trim(),
      message: String(message).trim(),
      segment: safeSegment,
      triggerType: 'MANUAL' as const,
      sentBy: staff.displayName,
      sentAt: new Date().toISOString(),
      deliveredCount: Math.max(matchingSubs, db.pushSubscriptions.length),
    };

    db.pushNotifications.unshift(record);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'Notifikasi Push',
      action: 'BROADCAST_PUSH',
      detail: `Mengirim pengumuman "${record.title}" ke segmen ${safeSegment}.`,
    });
    saveDb(db);
    res.status(201).json({ notification: record });
  });

  // --- Multi-Role Staff User Management ---
  app.post('/api/admin/users', requireStaff(['SUPER_ADMIN']), (req, res) => {
    const staff = getStaff(req);
    const db = loadDb();
    const { username, displayName, password, roles } = req.body ?? {};
    const cleanUsername = String(username || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    if (!cleanUsername || !displayName?.trim() || cleanPass.length < 6) {
      return res.status(400).json({ error: 'Username, nama tampilan, dan kata sandi (min. 6 karakter) wajib diisi.' });
    }
    if (db.staffUsers.some((u) => u.username.toLowerCase() === cleanUsername)) {
      return res.status(409).json({ error: 'Username tersebut sudah digunakan.' });
    }
    const validRoles: StaffRole[] = [
      'SUPER_ADMIN',
      'KEPALA_SEKOLAH',
      'BENDAHARA',
      'ADMIN_GURU',
      'GURU_BK',
      'OSIS',
    ];
    const filteredRoles = Array.isArray(roles)
      ? roles.filter((r): r is StaffRole => validRoles.includes(r))
      : [];
    if (filteredRoles.length === 0) {
      return res.status(400).json({ error: 'Pilih minimal satu peran untuk akun ini.' });
    }

    const newUser = {
      id: createId('usr'),
      username: cleanUsername,
      displayName: String(displayName).trim(),
      roles: filteredRoles,
      passwordHash: hashPassword(cleanPass),
      active: true,
      createdAt: new Date().toISOString(),
    };
    db.staffUsers.push(newUser);
    appendAuditLog(db, {
      actorName: staff.displayName,
      actorRoles: staff.roles,
      module: 'Pengguna & RBAC',
      action: 'TAMBAH_AKUN',
      detail: `Membuat akun "${newUser.username}" (${newUser.roles.join(', ')}).`,
    });
    saveDb(db);

    res.status(201).json({
      user: {
        id: newUser.id,
        username: newUser.username,
        displayName: newUser.displayName,
        roles: newUser.roles,
        active: newUser.active,
        createdAt: newUser.createdAt,
      },
    });
  });

  // =========================================================================
  // 5. VITE DEV MIDDLEWARE / PRODUCTION STATIC SERVING
  // =========================================================================

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Portal SMPN 8 Bantan berjalan pada http://localhost:${PORT}`);
  });
}

startServer();
