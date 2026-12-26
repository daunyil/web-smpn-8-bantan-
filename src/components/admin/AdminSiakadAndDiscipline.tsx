import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AttendanceStatus,
  BulkImportEntity,
  Classroom,
  GradeRecord,
  ScheduleItem,
  Student,
  StudentViolation,
  ViolationSeverity,
  ViolationType,
} from '../../types';
import { apiRequest, ApiError } from '../../lib/api';
import {
  computeFinalGrade,
  evaluateStudentDiscipline,
  generateGradesCsvTemplate,
} from '../../lib/schoolLogic';
import { ExcelBulkImportModal } from './ExcelBulkImportModal';

interface AdminSiakadAndDisciplineProps {
  mode: 'siakad' | 'discipline';
  token: string;
  classrooms: Classroom[];
  students: Student[];
  schedules: ScheduleItem[];
  grades: GradeRecord[];
  violationTypes: ViolationType[];
  studentViolations: StudentViolation[];
  onRefresh: () => Promise<void>;
}

const DAY_ORDER: ScheduleItem['day'][] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export const AdminSiakadAndDiscipline: React.FC<AdminSiakadAndDisciplineProps> = ({
  mode,
  token,
  classrooms,
  students,
  schedules,
  grades,
  violationTypes,
  studentViolations,
  onRefresh,
}) => {
  const [siakadTab, setSiakadTab] = useState<'siswa' | 'nilai' | 'jadwal' | 'presensi'>('siswa');
  const [importEntity, setImportEntity] = useState<BulkImportEntity | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Attendance state
  const [attClassId, setAttClassId] = useState(classrooms[0]?.id || 'cls-9a');
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attStatuses, setAttStatuses] = useState<Record<string, AttendanceStatus>>({});

  // Students filter & CRUD state
  const [stuSearch, setStuSearch] = useState('');
  const [stuClassFilter, setStuClassFilter] = useState('ALL');
  const [stuGenderFilter, setStuGenderFilter] = useState<'ALL' | 'L' | 'P'>('ALL');
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [sNisn, setSNisn] = useState('');
  const [sName, setSName] = useState('');
  const [sDob, setSDob] = useState('2013-06-15');
  const [sGender, setSGender] = useState<'L' | 'P'>('L');
  const [sClassId, setSClassId] = useState(classrooms[0]?.id || 'cls-7a');
  const [sParent, setSParent] = useState('');
  const [sPhone, setSPhone] = useState('');
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [confirmDeleteStudentId, setConfirmDeleteStudentId] = useState<string | null>(null);

  // Grades filter & CRUD state
  const [gradeSearch, setGradeSearch] = useState('');
  const [gradeFilterClass, setGradeFilterClass] = useState('ALL');
  const [gradeFilterSubject, setGradeFilterSubject] = useState('ALL');
  const [gradePanel, setGradePanel] = useState<'none' | 'single' | 'csv'>('none');
  // Single grade form
  const [gStudentId, setGStudentId] = useState(students[0]?.id || '');
  const [gSubject, setGSubject] = useState('Matematika');
  const [gSemester, setGSemester] = useState('Ganjil 2026/2027');
  const [gFormative, setGFormative] = useState(85);
  const [gSummative, setGSummative] = useState(88);
  // CSV grade form
  const [gradeClassId, setGradeClassId] = useState(classrooms[3]?.id || classrooms[0]?.id || 'cls-9a');
  const [gradeSubject, setGradeSubject] = useState('Matematika');
  const [gradeSemester, setGradeSemester] = useState('Ganjil 2026/2027');
  const [csvText, setCsvText] = useState('');
  // Edit/Delete grade
  const [editingGrade, setEditingGrade] = useState<GradeRecord | null>(null);
  const [confirmDeleteGradeId, setConfirmDeleteGradeId] = useState<string | null>(null);

  // Schedule filter & CRUD state
  const [schFilterClass, setSchFilterClass] = useState('ALL');
  const [schFilterDay, setSchFilterDay] = useState<'ALL' | ScheduleItem['day']>('ALL');
  const [schSearch, setSchSearch] = useState('');
  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [schClassId, setSchClassId] = useState(classrooms[0]?.id || 'cls-7a');
  const [schDay, setSchDay] = useState<ScheduleItem['day']>('Senin');
  const [schTime, setSchTime] = useState('07:30 - 09:00');
  const [schSubject, setSchSubject] = useState('');
  const [schTeacher, setSchTeacher] = useState('');
  const [editingSchedule, setEditingSchedule] = useState<ScheduleItem | null>(null);
  const [confirmDeleteScheduleId, setConfirmDeleteScheduleId] = useState<string | null>(null);

  // Violation logging state
  const [vStudentId, setVStudentId] = useState(students[0]?.id || '');
  const [vTypeId, setVTypeId] = useState(violationTypes[0]?.id || '');
  const [vDate, setVDate] = useState(new Date().toISOString().slice(0, 10));
  const [vChronology, setVChronology] = useState('');
  const [vFollowUp, setVFollowUp] = useState('');
  const [isMerit, setIsMerit] = useState(false);
  const [meritPoints, setMeritPoints] = useState(5);

  // Master violation type form
  const [vtCode, setVtCode] = useState('');
  const [vtLabel, setVtLabel] = useState('');
  const [vtSev, setVtSev] = useState<ViolationSeverity>('RINGAN');
  const [vtPoints, setVtPoints] = useState(10);

  const notify = (msg: string, isErr = false) => {
    if (isErr) {
      setErrorMsg(msg);
      setStatusMsg('');
    } else {
      setStatusMsg(msg);
      setErrorMsg('');
    }
  };

  // Precompute discipline points per student
  const pointsByStudentId = useMemo(() => {
    const map = new Map<string, ReturnType<typeof evaluateStudentDiscipline>>();
    for (const s of students) {
      const logs = studentViolations.filter((v) => v.studentId === s.id);
      map.set(s.id, evaluateStudentDiscipline(logs));
    }
    return map;
  }, [students, studentViolations]);

  const studentById = useMemo(() => {
    const map = new Map<string, Student>();
    for (const s of students) map.set(s.id, s);
    return map;
  }, [students]);

  const classroomById = useMemo(() => {
    const map = new Map<string, Classroom>();
    for (const c of classrooms) map.set(c.id, c);
    return map;
  }, [classrooms]);

  const filteredStudents = useMemo(() => {
    const q = stuSearch.trim().toLowerCase();
    return students.filter((s) => {
      const clsOk = stuClassFilter === 'ALL' || s.classroomId === stuClassFilter;
      const genOk = stuGenderFilter === 'ALL' || s.gender === stuGenderFilter;
      const qOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        s.parentName.toLowerCase().includes(q) ||
        s.classroomName.toLowerCase().includes(q);
      return clsOk && genOk && qOk;
    });
  }, [students, stuSearch, stuClassFilter, stuGenderFilter]);

  const uniqueGradeSubjects = useMemo(() => {
    const set = new Set<string>();
    for (const g of grades) set.add(g.subject);
    return Array.from(set).sort();
  }, [grades]);

  const filteredGrades = useMemo(() => {
    const q = gradeSearch.trim().toLowerCase();
    return grades.filter((g) => {
      const stu = studentById.get(g.studentId);
      const clsOk = gradeFilterClass === 'ALL' || stu?.classroomId === gradeFilterClass;
      const subjOk = gradeFilterSubject === 'ALL' || g.subject === gradeFilterSubject;
      const qOk =
        !q ||
        (stu?.name.toLowerCase().includes(q) ?? false) ||
        (stu?.nisn.toLowerCase().includes(q) ?? false) ||
        g.subject.toLowerCase().includes(q) ||
        g.semester.toLowerCase().includes(q);
      return clsOk && subjOk && qOk;
    });
  }, [grades, studentById, gradeSearch, gradeFilterClass, gradeFilterSubject]);

  const filteredSchedules = useMemo(() => {
    const q = schSearch.trim().toLowerCase();
    return schedules
      .filter((sch) => {
        const clsOk = schFilterClass === 'ALL' || sch.classroomId === schFilterClass;
        const dayOk = schFilterDay === 'ALL' || sch.day === schFilterDay;
        const qOk =
          !q ||
          sch.subject.toLowerCase().includes(q) ||
          sch.teacherName.toLowerCase().includes(q) ||
          sch.timeSlot.toLowerCase().includes(q);
        return clsOk && dayOk && qOk;
      })
      .sort((a, b) => {
        const clsA = classroomById.get(a.classroomId)?.name || '';
        const clsB = classroomById.get(b.classroomId)?.name || '';
        if (clsA !== clsB) return clsA.localeCompare(clsB);
        const dayDiff = DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day);
        if (dayDiff !== 0) return dayDiff;
        return a.timeSlot.localeCompare(b.timeSlot);
      });
  }, [schedules, classroomById, schFilterClass, schFilterDay, schSearch]);

  const studentsInAttClass = useMemo(
    () => students.filter((s) => s.classroomId === attClassId),
    [students, attClassId]
  );

  // Handlers: Attendance
  const handleSaveAttendance = async () => {
    if (studentsInAttClass.length === 0) return;
    try {
      const entries = studentsInAttClass.map((s) => ({
        studentId: s.id,
        status: attStatuses[s.id] || 'HADIR',
      }));
      const res = await apiRequest<{ savedCount: number; alfaNotified: number }>(
        '/api/admin/attendance/bulk',
        {
          method: 'POST',
          token,
          body: { classroomId: attClassId, date: attDate, entries },
        }
      );
      await onRefresh();
      notify(
        `Presensi ${res.savedCount} siswa tersimpan (${res.alfaNotified} notifikasi otomatis Alfa dikirim ke orang tua).`
      );
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal menyimpan presensi.', true);
    }
  };

  // Handlers: Students CRUD
  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/students', {
        method: 'POST',
        token,
        body: {
          nisn: sNisn,
          name: sName,
          birthDate: sDob,
          gender: sGender,
          classroomId: sClassId,
          parentName: sParent,
          parentPhone: sPhone,
        },
      });
      setSNisn('');
      setSName('');
      setSParent('');
      setSPhone('');
      setShowAddStudent(false);
      await onRefresh();
      notify('Siswa baru ditambahkan ke data induk SIAKAD.');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal menambah siswa.', true);
    }
  };

  const handleSaveEditStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    try {
      await apiRequest(`/api/admin/students/${editingStudent.id}`, {
        method: 'PUT',
        token,
        body: {
          nisn: editingStudent.nisn,
          name: editingStudent.name,
          birthDate: editingStudent.birthDate,
          gender: editingStudent.gender,
          classroomId: editingStudent.classroomId,
          parentName: editingStudent.parentName,
          parentPhone: editingStudent.parentPhone,
        },
      });
      setEditingStudent(null);
      await onRefresh();
      notify('Data induk siswa berhasil diperbarui.');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal memperbarui data siswa.', true);
    }
  };

  const handleDeleteStudent = async (id: string) => {
    try {
      await apiRequest(`/api/admin/students/${id}`, { method: 'DELETE', token });
      setConfirmDeleteStudentId(null);
      await onRefresh();
      notify('Data siswa beserta nilai, presensi, dan catatan terkait telah dihapus.');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal menghapus data siswa.', true);
    }
  };

  // Handlers: Grades CRUD & CSV
  const handleAddSingleGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/grades', {
        method: 'POST',
        token,
        body: {
          studentId: gStudentId,
          subject: gSubject,
          semester: gSemester,
          formative: Number(gFormative),
          summative: Number(gSummative),
        },
      });
      setGradePanel('none');
      await onRefresh();
      notify('Nilai siswa berhasil disimpan ke SIAKAD.');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal menyimpan nilai siswa.', true);
    }
  };

  const handleSaveEditGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGrade) return;
    try {
      await apiRequest(`/api/admin/grades/${editingGrade.id}`, {
        method: 'PUT',
        token,
        body: {
          subject: editingGrade.subject,
          semester: editingGrade.semester,
          formative: Number(editingGrade.formative),
          summative: Number(editingGrade.summative),
        },
      });
      setEditingGrade(null);
      await onRefresh();
      notify('Nilai rapor siswa berhasil diperbarui.');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal memperbarui nilai siswa.', true);
    }
  };

  const handleDeleteGrade = async (id: string) => {
    try {
      await apiRequest(`/api/admin/grades/${id}`, { method: 'DELETE', token });
      setConfirmDeleteGradeId(null);
      await onRefresh();
      notify('Catatan nilai siswa dihapus.');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal menghapus nilai siswa.', true);
    }
  };

  const handleDownloadTemplate = () => {
    const clsStudents = students.filter((s) => s.classroomId === gradeClassId);
    const csv = generateGradesCsvTemplate(clsStudents, gradeSubject);
    setCsvText(csv);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `template_nilai_${gradeSubject.toLowerCase().replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportGrades = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ importedCount: number; errors: string[] }>(
        '/api/admin/grades/import',
        {
          method: 'POST',
          token,
          body: { csvText, semester: gradeSemester },
        }
      );
      await onRefresh();
      notify(
        `Berhasil mengimpor ${res.importedCount} nilai siswa${
          res.errors.length > 0 ? ` (${res.errors.length} baris dilewati: ${res.errors[0]})` : '.'
        }`
      );
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal mengimpor nilai CSV.', true);
    }
  };

  // Handlers: Schedule CRUD
  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/schedules', {
        method: 'POST',
        token,
        body: {
          classroomId: schClassId,
          day: schDay,
          timeSlot: schTime,
          subject: schSubject,
          teacherName: schTeacher,
        },
      });
      setSchSubject('');
      setSchTeacher('');
      setShowAddSchedule(false);
      await onRefresh();
      notify('Jadwal pelajaran berhasil ditambahkan.');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal menambah jadwal.', true);
    }
  };

  const handleSaveEditSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSchedule) return;
    try {
      await apiRequest(`/api/admin/schedules/${editingSchedule.id}`, {
        method: 'PUT',
        token,
        body: {
          classroomId: editingSchedule.classroomId,
          day: editingSchedule.day,
          timeSlot: editingSchedule.timeSlot,
          subject: editingSchedule.subject,
          teacherName: editingSchedule.teacherName,
        },
      });
      setEditingSchedule(null);
      await onRefresh();
      notify('Jadwal pelajaran berhasil diperbarui.');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal memperbarui jadwal.', true);
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    try {
      await apiRequest(`/api/admin/schedules/${id}`, { method: 'DELETE', token });
      setConfirmDeleteScheduleId(null);
      await onRefresh();
      notify('Jadwal pelajaran dihapus.');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal menghapus jadwal.', true);
    }
  };

  // Handlers: Violations
  const handleLogViolation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ disciplineSummary: { totalPoints: number; label: string } }>(
        '/api/admin/violations',
        {
          method: 'POST',
          token,
          body: {
            studentId: vStudentId,
            violationTypeId: vTypeId,
            date: vDate,
            chronology: vChronology,
            followUpAction: vFollowUp,
            isMeritReduction: isMerit,
            meritPoints,
          },
        }
      );
      setVChronology('');
      setVFollowUp('');
      await onRefresh();
      notify(
        `Catatan kedisiplinan tersimpan & notifikasi otomatis terkirim. Total siswa saat ini: ${res.disciplineSummary.totalPoints} poin (${res.disciplineSummary.label}).`
      );
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal mencatat poin kedisiplinan.', true);
    }
  };

  const handleAddViolationType = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/violation-types', {
        method: 'POST',
        token,
        body: { code: vtCode, label: vtLabel, severity: vtSev, points: vtPoints },
      });
      setVtCode('');
      setVtLabel('');
      await onRefresh();
      notify('Aturan tata tertib baru ditambahkan.');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal menambah tata tertib.', true);
    }
  };

  const studentDisciplineOverview = useMemo(() => {
    return students
      .map((stu) => {
        const logs = studentViolations.filter((v) => v.studentId === stu.id);
        return { student: stu, eval: evaluateStudentDiscipline(logs), count: logs.length };
      })
      .sort((a, b) => b.eval.totalPoints - a.eval.totalPoints);
  }, [students, studentViolations]);

  const singleGradePreview = computeFinalGrade(Number(gFormative) || 0, Number(gSummative) || 0);
  const editGradePreview = editingGrade
    ? computeFinalGrade(Number(editingGrade.formative) || 0, Number(editingGrade.summative) || 0)
    : null;

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-leaf font-medium flex items-center justify-between gap-3"
        >
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg('')}
            aria-label="Tutup pesan status"
            className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-crimson font-medium flex items-center justify-between gap-3"
        >
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg('')}
            aria-label="Tutup pesan kesalahan"
            className="text-red-700 hover:text-red-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {mode === 'siakad' ? (
        <div className="space-y-5">
          {/* Sub-Tab Selector */}
          <div
            role="tablist"
            aria-label="Sub-modul SIAKAD Siswa"
            className="inline-flex flex-wrap gap-1 p-1 bg-slate-200 rounded-lg"
          >
            {(
              [
                ['siswa', `Data Siswa (${students.length})`],
                ['nilai', `Nilai & Impor CSV (${grades.length})`],
                ['jadwal', `Jadwal Pelajaran (${schedules.length})`],
                ['presensi', 'Presensi Harian'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={siakadTab === k}
                onClick={() => setSiakadTab(k)}
                className={`px-4 py-2 rounded-md text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                  siakadTab === k ? 'bg-white text-ocean shadow-xs' : 'text-slate-600 hover:text-ocean'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* =================================================
              TAB 1: DATA INDUK SISWA (TABEL + EDIT + HAPUS)
          ================================================== */}
          {siakadTab === 'siswa' && (
            <div className="space-y-4">
              {/* Filter & Action Toolbar */}
              <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 flex-1">
                  <div className="relative flex-1 min-w-[200px] max-w-xs">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      aria-label="Cari nama siswa, NISN, atau orang tua"
                      placeholder="Cari nama, NISN, orang tua..."
                      value={stuSearch}
                      onChange={(e) => setStuSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-bantan"
                    />
                  </div>
                  <select
                    aria-label="Filter rombel siswa"
                    value={stuClassFilter}
                    onChange={(e) => setStuClassFilter(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white"
                  >
                    <option value="ALL">Semua Rombel</option>
                    {classrooms.map((c) => (
                      <option key={c.id} value={c.id}>
                        Kelas {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter jenis kelamin"
                    value={stuGenderFilter}
                    onChange={(e) => setStuGenderFilter(e.target.value as 'ALL' | 'L' | 'P')}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white"
                  >
                    <option value="ALL">Semua L/P</option>
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setImportEntity('students')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-700/30 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-heading font-bold text-xs sm:text-sm whitespace-nowrap cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-leaf" />
                    <span>Impor Excel (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddStudent((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-bantan hover:bg-ocean text-white font-heading font-bold text-xs sm:text-sm whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{showAddStudent ? 'Tutup Form Tambah' : 'Tambah Siswa'}</span>
                  </button>
                </div>
              </div>

              {showAddStudent && (
                <form
                  onSubmit={handleAddStudent}
                  className="rounded-xl bg-white border border-slate-200 p-5 space-y-4"
                >
                  <h2 className="font-heading font-bold text-base text-ocean">
                    Tambah Data Induk Siswa Baru
                  </h2>
                  <div className="grid sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="NISN (10 digit) *"
                      value={sNisn}
                      onChange={(e) => setSNisn(e.target.value.replace(/\D/g, '').slice(0, 12))}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Nama Lengkap Siswa *"
                      value={sName}
                      onChange={(e) => setSName(e.target.value)}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                    <input
                      type="date"
                      required
                      aria-label="Tanggal lahir siswa baru"
                      value={sDob}
                      onChange={(e) => setSDob(e.target.value)}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                    <select
                      aria-label="Rombel siswa baru"
                      value={sClassId}
                      onChange={(e) => setSClassId(e.target.value)}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {classrooms.map((c) => (
                        <option key={c.id} value={c.id}>
                          Rombel {c.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Jenis kelamin siswa baru"
                      value={sGender}
                      onChange={(e) => setSGender(e.target.value as 'L' | 'P')}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      <option value="L">Laki-laki</option>
                      <option value="P">Perempuan</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Nama Orang Tua / Wali"
                      value={sParent}
                      onChange={(e) => setSParent(e.target.value)}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="No. WA Orang Tua"
                      value={sPhone}
                      onChange={(e) => setSPhone(e.target.value)}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-ocean hover:bg-bantan text-white font-heading font-bold text-xs sm:text-sm cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Simpan Siswa</span>
                    </button>
                  </div>
                </form>
              )}

              {/* High-Density Student Table */}
              <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
                  <h2 className="font-heading font-bold text-sm sm:text-base text-ocean">
                    Tabel Data Induk Siswa ({filteredStudents.length} dari {students.length})
                  </h2>
                  <span className="text-xs text-slate-500">
                    Klik Edit untuk ubah rombel, biodata, atau kontak wali
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-2.5 px-3.5 w-10">No</th>
                        <th className="py-2.5 px-3.5">NISN</th>
                        <th className="py-2.5 px-3.5">Nama Siswa</th>
                        <th className="py-2.5 px-3.5 text-center">L/P</th>
                        <th className="py-2.5 px-3.5">Rombel</th>
                        <th className="py-2.5 px-3.5">Tgl Lahir</th>
                        <th className="py-2.5 px-3.5">Orang Tua & WA</th>
                        <th className="py-2.5 px-3.5 text-right">Poin BK</th>
                        <th className="py-2.5 px-3.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredStudents.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-8 text-center text-slate-500">
                            Tidak ada data siswa yang cocok dengan filter pencarian.
                          </td>
                        </tr>
                      ) : (
                        filteredStudents.map((s, idx) => {
                          const disc = pointsByStudentId.get(s.id);
                          const pts = disc?.totalPoints ?? 0;
                          return (
                            <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                              <td className="py-2.5 px-3.5 font-mono text-xs text-slate-500 tabular-nums">
                                {idx + 1}
                              </td>
                              <td className="py-2.5 px-3.5 font-mono text-xs text-slate-700 tabular-nums">
                                {s.nisn}
                              </td>
                              <td className="py-2.5 px-3.5 font-semibold text-ocean whitespace-nowrap">
                                {s.name}
                              </td>
                              <td className="py-2.5 px-3.5 text-center font-mono text-xs text-slate-600">
                                {s.gender}
                              </td>
                              <td className="py-2.5 px-3.5 font-semibold text-bantan whitespace-nowrap">
                                {s.classroomName}
                              </td>
                              <td className="py-2.5 px-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                                {s.birthDate}
                              </td>
                              <td className="py-2.5 px-3.5 text-slate-600">
                                <span>{s.parentName || '-'}</span>
                                {s.parentPhone && (
                                  <span className="font-mono text-xs text-slate-500">
                                    {' · '}
                                    {s.parentPhone}
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-mono font-bold tabular-nums">
                                <span
                                  className={
                                    pts >= 50
                                      ? 'text-crimson'
                                      : pts >= 25
                                        ? 'text-amber-700'
                                        : 'text-leaf'
                                  }
                                >
                                  {pts}
                                </span>
                              </td>
                              <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setEditingStudent(s)}
                                    aria-label={`Edit siswa ${s.name}`}
                                    className="p-1.5 rounded-md text-slate-500 hover:text-bantan hover:bg-blue-50 cursor-pointer"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                  {confirmDeleteStudentId === s.id ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteStudent(s.id)}
                                        className="px-2 py-1 rounded bg-crimson text-white text-[11px] font-bold cursor-pointer"
                                      >
                                        Yakin?
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteStudentId(null)}
                                        className="px-2 py-1 rounded border border-slate-300 text-slate-600 text-[11px] font-semibold cursor-pointer"
                                      >
                                        Batal
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteStudentId(s.id)}
                                      aria-label={`Hapus siswa ${s.name}`}
                                      className="p-1.5 rounded-md text-slate-400 hover:text-crimson hover:bg-red-50 cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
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
            </div>
          )}

          {/* =================================================
              TAB 2: NILAI SISWA & IMPOR CSV (TABEL LENGKAP + EDIT + HAPUS)
          ================================================== */}
          {siakadTab === 'nilai' && (
            <div className="space-y-4">
              {/* Filter & Input Action Toolbar */}
              <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 flex-1">
                  <div className="relative flex-1 min-w-[180px] max-w-xs">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      aria-label="Cari nilai siswa atau mata pelajaran"
                      placeholder="Cari siswa, NISN, mapel..."
                      value={gradeSearch}
                      onChange={(e) => setGradeSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-bantan"
                    />
                  </div>
                  <select
                    aria-label="Filter rombel nilai"
                    value={gradeFilterClass}
                    onChange={(e) => setGradeFilterClass(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white"
                  >
                    <option value="ALL">Semua Rombel</option>
                    {classrooms.map((c) => (
                      <option key={c.id} value={c.id}>
                        Kelas {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter mata pelajaran nilai"
                    value={gradeFilterSubject}
                    onChange={(e) => setGradeFilterSubject(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white"
                  >
                    <option value="ALL">Semua Mapel</option>
                    {uniqueGradeSubjects.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setImportEntity('grades')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-700/30 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-leaf" />
                    <span>Impor Excel (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setGradePanel(gradePanel === 'single' ? 'none' : 'single')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                      gradePanel === 'single'
                        ? 'bg-ocean text-white'
                        : 'bg-bantan hover:bg-ocean text-white'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Input Nilai Satuan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setGradePanel(gradePanel === 'csv' ? 'none' : 'csv')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-bold whitespace-nowrap cursor-pointer ${
                      gradePanel === 'csv'
                        ? 'border-ocean bg-ocean text-white'
                        : 'border-slate-300 hover:border-ocean text-ocean bg-white'
                    }`}
                  >
                    <Upload className="w-4 h-4" />
                    <span>Impor CSV</span>
                  </button>
                </div>
              </div>

              {/* Collapsible: Input Nilai Satuan */}
              {gradePanel === 'single' && (
                <form
                  onSubmit={handleAddSingleGrade}
                  className="rounded-xl bg-white border border-slate-200 p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading font-bold text-base text-ocean">
                      Input Nilai Satuan Siswa
                    </h2>
                    <span className="text-xs font-mono font-bold text-bantan tabular-nums">
                      Pratinjau Nilai Akhir: {singleGradePreview.finalScore} (Predikat{' '}
                      {singleGradePreview.predicate})
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <select
                      aria-label="Pilih siswa untuk input nilai"
                      value={gStudentId}
                      onChange={(e) => setGStudentId(e.target.value)}
                      className="lg:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.classroomName} · {s.nisn})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      placeholder="Mata Pelajaran *"
                      value={gSubject}
                      onChange={(e) => setGSubject(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                    <input
                      type="number"
                      required
                      min={0}
                      max={100}
                      aria-label="Nilai formatif"
                      placeholder="Formatif (0-100)"
                      value={gFormative}
                      onChange={(e) => setGFormative(Number(e.target.value))}
                      className="px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                    />
                    <input
                      type="number"
                      required
                      min={0}
                      max={100}
                      aria-label="Nilai sumatif"
                      placeholder="Sumatif (0-100)"
                      value={gSummative}
                      onChange={(e) => setGSummative(Number(e.target.value))}
                      className="px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <input
                      type="text"
                      value={gSemester}
                      onChange={(e) => setGSemester(e.target.value)}
                      placeholder="Semester"
                      className="px-3 py-2 rounded-lg border border-slate-300 text-xs w-56"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-lg bg-bantan hover:bg-ocean text-white font-heading font-bold text-xs sm:text-sm cursor-pointer"
                    >
                      Simpan Nilai Siswa
                    </button>
                  </div>
                </form>
              )}

              {/* Collapsible: CSV Bulk Importer */}
              {gradePanel === 'csv' && (
                <form
                  onSubmit={handleImportGrades}
                  className="rounded-xl bg-white border border-slate-200 p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-heading font-bold text-base text-ocean">
                        Impor Nilai Massal (CSV / Excel)
                      </h2>
                      <p className="text-xs text-slate-500">
                        Validasi otomatis NISN siswa dan rentang nilai 0–100 sebelum masuk ke rapor orang tua.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadTemplate}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-bantan text-bantan hover:bg-blue-50 text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Unduh & Isi Template CSV</span>
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3">
                    <select
                      value={gradeClassId}
                      onChange={(e) => setGradeClassId(e.target.value)}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {classrooms.map((c) => (
                        <option key={c.id} value={c.id}>
                          Template Kelas {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={gradeSubject}
                      onChange={(e) => setGradeSubject(e.target.value)}
                      placeholder="Mata Pelajaran"
                      className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                    <input
                      type="text"
                      value={gradeSemester}
                      onChange={(e) => setGradeSemester(e.target.value)}
                      placeholder="Semester"
                      className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>

                  <textarea
                    rows={5}
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    placeholder="NISN,Mata Pelajaran,Formatif,Sumatif&#10;0118001001,Matematika,86,90"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 font-mono text-xs"
                  />

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-bantan hover:bg-ocean text-white font-heading font-bold text-xs sm:text-sm cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Validasi & Impor Nilai</span>
                  </button>
                </form>
              )}

              {/* Full Grades Table */}
              <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
                  <h3 className="font-heading font-bold text-sm sm:text-base text-ocean">
                    Daftar Nilai Rapor Siswa ({filteredGrades.length} dari {grades.length})
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-2.5 px-3.5 w-10">No</th>
                        <th className="py-2.5 px-3.5">Siswa & NISN</th>
                        <th className="py-2.5 px-3.5">Rombel</th>
                        <th className="py-2.5 px-3.5">Mata Pelajaran</th>
                        <th className="py-2.5 px-3.5">Semester</th>
                        <th className="py-2.5 px-3.5 text-right">Formatif</th>
                        <th className="py-2.5 px-3.5 text-right">Sumatif</th>
                        <th className="py-2.5 px-3.5 text-right">Nilai Akhir</th>
                        <th className="py-2.5 px-3.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredGrades.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-8 text-center text-slate-500">
                            Belum ada data nilai yang sesuai filter.
                          </td>
                        </tr>
                      ) : (
                        filteredGrades.map((g, idx) => {
                          const stu = studentById.get(g.studentId);
                          return (
                            <tr key={g.id} className="hover:bg-slate-50/80 transition-colors">
                              <td className="py-2.5 px-3.5 font-mono text-xs text-slate-500 tabular-nums">
                                {idx + 1}
                              </td>
                              <td className="py-2.5 px-3.5">
                                <div className="font-semibold text-ocean">
                                  {stu?.name || g.studentId}
                                </div>
                                <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                                  {stu?.nisn || '-'}
                                </div>
                              </td>
                              <td className="py-2.5 px-3.5 font-semibold text-bantan">
                                {stu?.classroomName || '-'}
                              </td>
                              <td className="py-2.5 px-3.5 text-slate-700 font-medium">{g.subject}</td>
                              <td className="py-2.5 px-3.5 text-xs text-slate-500 whitespace-nowrap">
                                {g.semester}
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-mono tabular-nums">
                                {g.formative}
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-mono tabular-nums">
                                {g.summative}
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-mono font-bold text-bantan tabular-nums whitespace-nowrap">
                                {g.finalScore} ({g.predicate})
                              </td>
                              <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setEditingGrade(g)}
                                    aria-label={`Edit nilai ${g.subject} ${stu?.name || ''}`}
                                    className="p-1.5 rounded-md text-slate-500 hover:text-bantan hover:bg-blue-50 cursor-pointer"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                  {confirmDeleteGradeId === g.id ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteGrade(g.id)}
                                        className="px-2 py-1 rounded bg-crimson text-white text-[11px] font-bold cursor-pointer"
                                      >
                                        Yakin?
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteGradeId(null)}
                                        className="px-2 py-1 rounded border border-slate-300 text-slate-600 text-[11px] font-semibold cursor-pointer"
                                      >
                                        Batal
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteGradeId(g.id)}
                                      aria-label={`Hapus nilai ${g.subject} ${stu?.name || ''}`}
                                      className="p-1.5 rounded-md text-slate-400 hover:text-crimson hover:bg-red-50 cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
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
            </div>
          )}

          {/* =================================================
              TAB 3: JADWAL PELAJARAN (TABEL TERSTRUKTUR + EDIT + HAPUS)
          ================================================== */}
          {siakadTab === 'jadwal' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 flex-1">
                  <div className="relative flex-1 min-w-[180px] max-w-xs">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      aria-label="Cari jadwal mata pelajaran atau guru"
                      placeholder="Cari mapel atau guru pengampu..."
                      value={schSearch}
                      onChange={(e) => setSchSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-bantan"
                    />
                  </div>
                  <select
                    aria-label="Filter rombel jadwal"
                    value={schFilterClass}
                    onChange={(e) => setSchFilterClass(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white"
                  >
                    <option value="ALL">Semua Rombel</option>
                    {classrooms.map((c) => (
                      <option key={c.id} value={c.id}>
                        Kelas {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter hari jadwal"
                    value={schFilterDay}
                    onChange={(e) => setSchFilterDay(e.target.value as 'ALL' | ScheduleItem['day'])}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white"
                  >
                    <option value="ALL">Semua Hari</option>
                    {DAY_ORDER.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setImportEntity('schedules')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-700/30 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-heading font-bold text-xs sm:text-sm whitespace-nowrap cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-leaf" />
                    <span>Impor Excel (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddSchedule((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-bantan hover:bg-ocean text-white font-heading font-bold text-xs sm:text-sm whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{showAddSchedule ? 'Tutup Form' : 'Tambah Jadwal'}</span>
                  </button>
                </div>
              </div>

              {showAddSchedule && (
                <form
                  onSubmit={handleAddSchedule}
                  className="rounded-xl bg-white border border-slate-200 p-5 space-y-4"
                >
                  <h2 className="font-heading font-bold text-base text-ocean">
                    Tambah Jadwal Pelajaran Baru
                  </h2>
                  <div className="grid sm:grid-cols-5 gap-3">
                    <select
                      aria-label="Rombel jadwal baru"
                      value={schClassId}
                      onChange={(e) => setSchClassId(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {classrooms.map((c) => (
                        <option key={c.id} value={c.id}>
                          Kelas {c.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Hari jadwal baru"
                      value={schDay}
                      onChange={(e) => setSchDay(e.target.value as ScheduleItem['day'])}
                      className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {DAY_ORDER.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={schTime}
                      onChange={(e) => setSchTime(e.target.value)}
                      placeholder="07:30 - 09:00"
                      className="px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                    />
                    <input
                      type="text"
                      required
                      value={schSubject}
                      onChange={(e) => setSchSubject(e.target.value)}
                      placeholder="Mata Pelajaran *"
                      className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                    <input
                      type="text"
                      value={schTeacher}
                      onChange={(e) => setSchTeacher(e.target.value)}
                      placeholder="Guru Pengampu"
                      className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ocean hover:bg-bantan text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Simpan Jadwal</span>
                  </button>
                </form>
              )}

              <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200">
                  <h3 className="font-heading font-bold text-sm sm:text-base text-ocean">
                    Tabel Jadwal Pelajaran ({filteredSchedules.length} dari {schedules.length})
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-2.5 px-4">Rombel</th>
                        <th className="py-2.5 px-4">Hari</th>
                        <th className="py-2.5 px-4">Jam Pelajaran</th>
                        <th className="py-2.5 px-4">Mata Pelajaran</th>
                        <th className="py-2.5 px-4">Guru Pengampu</th>
                        <th className="py-2.5 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSchedules.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-500">
                            Tidak ada jadwal pelajaran yang sesuai filter.
                          </td>
                        </tr>
                      ) : (
                        filteredSchedules.map((sch) => {
                          const cls = classroomById.get(sch.classroomId);
                          return (
                            <tr key={sch.id} className="hover:bg-slate-50/80 transition-colors">
                              <td className="py-2.5 px-4 font-bold text-bantan whitespace-nowrap">
                                {cls?.name || sch.classroomId}
                              </td>
                              <td className="py-2.5 px-4 font-semibold text-ocean">{sch.day}</td>
                              <td className="py-2.5 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                                {sch.timeSlot}
                              </td>
                              <td className="py-2.5 px-4 font-semibold text-ocean">{sch.subject}</td>
                              <td className="py-2.5 px-4 text-slate-600">{sch.teacherName}</td>
                              <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setEditingSchedule(sch)}
                                    aria-label={`Edit jadwal ${sch.subject}`}
                                    className="p-1.5 rounded-md text-slate-500 hover:text-bantan hover:bg-blue-50 cursor-pointer"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                  {confirmDeleteScheduleId === sch.id ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteSchedule(sch.id)}
                                        className="px-2 py-1 rounded bg-crimson text-white text-[11px] font-bold cursor-pointer"
                                      >
                                        Yakin?
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteScheduleId(null)}
                                        className="px-2 py-1 rounded border border-slate-300 text-slate-600 text-[11px] font-semibold cursor-pointer"
                                      >
                                        Batal
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteScheduleId(sch.id)}
                                      aria-label={`Hapus jadwal ${sch.subject}`}
                                      className="p-1.5 rounded-md text-slate-400 hover:text-crimson hover:bg-red-50 cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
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
            </div>
          )}

          {/* =================================================
              TAB 4: PRESENSI HARIAN PER ROMBEL (TABULAR)
          ================================================== */}
          {siakadTab === 'presensi' && (
            <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="font-heading font-bold text-base sm:text-lg text-ocean">
                    Input Cepat Presensi Harian per Rombel
                  </h2>
                  <p className="text-xs text-slate-500">
                    Status Alfa secara otomatis mengirim notifikasi push ke portal orang tua.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <select
                    aria-label="Pilih rombel"
                    value={attClassId}
                    onChange={(e) => setAttClassId(e.target.value)}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {classrooms.map((c) => (
                      <option key={c.id} value={c.id}>
                        Kelas {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    aria-label="Tanggal presensi"
                    value={attDate}
                    onChange={(e) => setAttDate(e.target.value)}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2.5 px-4 w-10">No</th>
                      <th className="py-2.5 px-4">NISN</th>
                      <th className="py-2.5 px-4">Nama Siswa</th>
                      <th className="py-2.5 px-4 text-right">Status Kehadiran</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {studentsInAttClass.map((stu, idx) => {
                      const cur = attStatuses[stu.id] || 'HADIR';
                      return (
                        <tr key={stu.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-mono text-xs text-slate-500 tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-xs text-slate-600 tabular-nums">
                            {stu.nisn}
                          </td>
                          <td className="py-2.5 px-4 font-semibold text-ocean">{stu.name}</td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {(['HADIR', 'SAKIT', 'IZIN', 'ALFA'] as const).map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => setAttStatuses({ ...attStatuses, [stu.id]: st })}
                                  className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                                    cur === st
                                      ? st === 'HADIR'
                                        ? 'bg-leaf text-white'
                                        : st === 'ALFA'
                                          ? 'bg-crimson text-white'
                                          : 'bg-amber-600 text-white'
                                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                  }`}
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="p-4 border-t border-slate-200 bg-slate-50/60 flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveAttendance}
                  className="px-6 py-2.5 rounded-lg bg-bantan hover:bg-ocean text-white font-heading font-bold text-sm cursor-pointer"
                >
                  Simpan Presensi Kelas
                </button>
              </div>
            </div>
          )}

          {/* =================================================
              MODALS: EDIT SISWA, EDIT NILAI, EDIT JADWAL
          ================================================== */}
          {editingStudent && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Edit data siswa ${editingStudent.name}`}
              onClick={() => setEditingStudent(null)}
              className="fixed inset-0 z-50 bg-ocean/70 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <form
                onSubmit={handleSaveEditStudent}
                onClick={(e) => e.stopPropagation()}
                className="max-w-lg w-full rounded-2xl bg-white p-6 space-y-4 shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <h3 className="font-heading font-bold text-base text-ocean">
                    Edit Data Induk Siswa
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingStudent(null)}
                    aria-label="Tutup modal edit siswa"
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="edit-s-nisn" className="block text-xs font-semibold text-ocean mb-1">
                      NISN *
                    </label>
                    <input
                      id="edit-s-nisn"
                      type="text"
                      required
                      value={editingStudent.nisn}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          nisn: e.target.value.replace(/\D/g, '').slice(0, 12),
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-s-dob" className="block text-xs font-semibold text-ocean mb-1">
                      Tanggal Lahir *
                    </label>
                    <input
                      id="edit-s-dob"
                      type="date"
                      required
                      value={editingStudent.birthDate}
                      onChange={(e) =>
                        setEditingStudent({ ...editingStudent, birthDate: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="edit-s-name" className="block text-xs font-semibold text-ocean mb-1">
                      Nama Lengkap Siswa *
                    </label>
                    <input
                      id="edit-s-name"
                      type="text"
                      required
                      value={editingStudent.name}
                      onChange={(e) =>
                        setEditingStudent({ ...editingStudent, name: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-s-cls" className="block text-xs font-semibold text-ocean mb-1">
                      Rombel / Kelas *
                    </label>
                    <select
                      id="edit-s-cls"
                      value={editingStudent.classroomId}
                      onChange={(e) =>
                        setEditingStudent({ ...editingStudent, classroomId: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {classrooms.map((c) => (
                        <option key={c.id} value={c.id}>
                          Kelas {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="edit-s-gen" className="block text-xs font-semibold text-ocean mb-1">
                      Jenis Kelamin
                    </label>
                    <select
                      id="edit-s-gen"
                      value={editingStudent.gender}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          gender: e.target.value as 'L' | 'P',
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      <option value="L">Laki-laki</option>
                      <option value="P">Perempuan</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="edit-s-parent" className="block text-xs font-semibold text-ocean mb-1">
                      Nama Orang Tua / Wali
                    </label>
                    <input
                      id="edit-s-parent"
                      type="text"
                      value={editingStudent.parentName}
                      onChange={(e) =>
                        setEditingStudent({ ...editingStudent, parentName: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-s-phone" className="block text-xs font-semibold text-ocean mb-1">
                      No. WA Orang Tua
                    </label>
                    <input
                      id="edit-s-phone"
                      type="text"
                      value={editingStudent.parentPhone}
                      onChange={(e) =>
                        setEditingStudent({ ...editingStudent, parentPhone: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingStudent(null)}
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

          {editingGrade && editGradePreview && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Edit nilai siswa"
              onClick={() => setEditingGrade(null)}
              className="fixed inset-0 z-50 bg-ocean/70 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <form
                onSubmit={handleSaveEditGrade}
                onClick={(e) => e.stopPropagation()}
                className="max-w-md w-full rounded-2xl bg-white p-6 space-y-4 shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <h3 className="font-heading font-bold text-base text-ocean">
                      Edit Nilai Siswa
                    </h3>
                    <div className="text-xs text-slate-500">
                      {studentById.get(editingGrade.studentId)?.name || editingGrade.studentId}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingGrade(null)}
                    aria-label="Tutup modal edit nilai"
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label htmlFor="edit-g-subj" className="block text-xs font-semibold text-ocean mb-1">
                      Mata Pelajaran *
                    </label>
                    <input
                      id="edit-g-subj"
                      type="text"
                      required
                      value={editingGrade.subject}
                      onChange={(e) =>
                        setEditingGrade({ ...editingGrade, subject: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div className="col-span-2">
                    <label htmlFor="edit-g-sem" className="block text-xs font-semibold text-ocean mb-1">
                      Semester
                    </label>
                    <input
                      id="edit-g-sem"
                      type="text"
                      value={editingGrade.semester}
                      onChange={(e) =>
                        setEditingGrade({ ...editingGrade, semester: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-g-form" className="block text-xs font-semibold text-ocean mb-1">
                      Formatif (0–100)
                    </label>
                    <input
                      id="edit-g-form"
                      type="number"
                      min={0}
                      max={100}
                      required
                      value={editingGrade.formative}
                      onChange={(e) =>
                        setEditingGrade({ ...editingGrade, formative: Number(e.target.value) })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-g-sum" className="block text-xs font-semibold text-ocean mb-1">
                      Sumatif (0–100)
                    </label>
                    <input
                      id="edit-g-sum"
                      type="number"
                      min={0}
                      max={100}
                      required
                      value={editingGrade.summative}
                      onChange={(e) =>
                        setEditingGrade({ ...editingGrade, summative: Number(e.target.value) })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-2.5 flex items-center justify-between text-xs">
                  <span className="text-slate-600">Hasil Perhitungan Otomatis</span>
                  <span className="font-mono font-bold text-bantan text-sm tabular-nums">
                    {editGradePreview.finalScore} (Predikat {editGradePreview.predicate})
                  </span>
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingGrade(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 text-xs font-semibold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-bantan hover:bg-ocean text-white text-xs font-bold cursor-pointer"
                  >
                    Simpan Nilai
                  </button>
                </div>
              </form>
            </div>
          )}

          {editingSchedule && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Edit jadwal pelajaran"
              onClick={() => setEditingSchedule(null)}
              className="fixed inset-0 z-50 bg-ocean/70 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <form
                onSubmit={handleSaveEditSchedule}
                onClick={(e) => e.stopPropagation()}
                className="max-w-md w-full rounded-2xl bg-white p-6 space-y-4 shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <h3 className="font-heading font-bold text-base text-ocean">
                    Edit Jadwal Pelajaran
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingSchedule(null)}
                    aria-label="Tutup modal edit jadwal"
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="edit-sch-cls" className="block text-xs font-semibold text-ocean mb-1">
                      Rombel
                    </label>
                    <select
                      id="edit-sch-cls"
                      value={editingSchedule.classroomId}
                      onChange={(e) =>
                        setEditingSchedule({ ...editingSchedule, classroomId: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {classrooms.map((c) => (
                        <option key={c.id} value={c.id}>
                          Kelas {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="edit-sch-day" className="block text-xs font-semibold text-ocean mb-1">
                      Hari
                    </label>
                    <select
                      id="edit-sch-day"
                      value={editingSchedule.day}
                      onChange={(e) =>
                        setEditingSchedule({
                          ...editingSchedule,
                          day: e.target.value as ScheduleItem['day'],
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {DAY_ORDER.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label htmlFor="edit-sch-time" className="block text-xs font-semibold text-ocean mb-1">
                      Jam Pelajaran *
                    </label>
                    <input
                      id="edit-sch-time"
                      type="text"
                      required
                      value={editingSchedule.timeSlot}
                      onChange={(e) =>
                        setEditingSchedule({ ...editingSchedule, timeSlot: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                    />
                  </div>
                  <div className="col-span-2">
                    <label htmlFor="edit-sch-subj" className="block text-xs font-semibold text-ocean mb-1">
                      Mata Pelajaran *
                    </label>
                    <input
                      id="edit-sch-subj"
                      type="text"
                      required
                      value={editingSchedule.subject}
                      onChange={(e) =>
                        setEditingSchedule({ ...editingSchedule, subject: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div className="col-span-2">
                    <label htmlFor="edit-sch-teacher" className="block text-xs font-semibold text-ocean mb-1">
                      Guru Pengampu
                    </label>
                    <input
                      id="edit-sch-teacher"
                      type="text"
                      value={editingSchedule.teacherName}
                      onChange={(e) =>
                        setEditingSchedule({ ...editingSchedule, teacherName: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingSchedule(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 text-xs font-semibold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-bantan hover:bg-ocean text-white text-xs font-bold cursor-pointer"
                  >
                    Simpan Jadwal
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      ) : (
        /* Mode: Poin Pelanggaran & Pembinaan Siswa */
        <div className="space-y-6">
          <div className="grid lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleLogViolation}
              className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-6 space-y-4"
            >
              <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <h2 className="font-heading font-bold text-lg text-ocean">
                    Catat Poin Pelanggaran / Pembinaan Siswa
                  </h2>
                  <p className="text-xs text-slate-500">
                    Data poin bersifat privat (tidak tampil publik) dan otomatis mengirim notifikasi push ke portal orang tua.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setImportEntity('violations')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-700/30 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-heading font-bold text-xs whitespace-nowrap cursor-pointer shrink-0"
                >
                  <FileSpreadsheet className="w-4 h-4 text-leaf" />
                  <span>Impor Excel (.xlsx)</span>
                </button>
              </div>

              <div className="inline-flex p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setIsMerit(false)}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                    !isMerit ? 'bg-white text-crimson shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Catat Pelanggaran (+)
                </button>
                <button
                  type="button"
                  onClick={() => setIsMerit(true)}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                    isMerit ? 'bg-white text-leaf shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Reduksi Pembinaan (-)
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <select
                  value={vStudentId}
                  onChange={(e) => setVStudentId(e.target.value)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.classroomName} · {s.nisn})
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={vDate}
                  onChange={(e) => setVDate(e.target.value)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />

                {!isMerit ? (
                  <select
                    value={vTypeId}
                    onChange={(e) => setVTypeId(e.target.value)}
                    className="sm:col-span-2 px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {violationTypes.map((vt) => (
                      <option key={vt.id} value={vt.id}>
                        [{vt.code} · {vt.severity} · +{vt.points} poin] {vt.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-ocean mb-1">
                      Pengurangan Poin Pembinaan
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={meritPoints}
                      onChange={(e) => setMeritPoints(Number(e.target.value) || 5)}
                      className="w-32 px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                    />
                  </div>
                )}

                <textarea
                  rows={2}
                  required
                  placeholder="Kronologi kejadian / catatan pembinaan *"
                  value={vChronology}
                  onChange={(e) => setVChronology(e.target.value)}
                  className="sm:col-span-2 px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  placeholder="Tindak lanjut pembinaan (mis. konseling wali kelas)"
                  value={vFollowUp}
                  onChange={(e) => setVFollowUp(e.target.value)}
                  className="sm:col-span-2 px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-ocean hover:bg-bantan text-white font-heading font-bold text-xs sm:text-sm cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>Simpan & Kirim Notifikasi Orang Tua</span>
              </button>
            </form>

            {/* Master Tata Tertib */}
            <form
              onSubmit={handleAddViolationType}
              className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-6 space-y-4"
            >
              <h3 className="font-heading font-bold text-base text-ocean">
                Master Tata Tertib ({violationTypes.length})
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Kode (TT-08)"
                  value={vtCode}
                  onChange={(e) => setVtCode(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                />
                <input
                  type="number"
                  required
                  min={1}
                  max={100}
                  value={vtPoints}
                  onChange={(e) => setVtPoints(Number(e.target.value) || 5)}
                  placeholder="Bobot poin"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                />
                <input
                  type="text"
                  required
                  placeholder="Deskripsi jenis pelanggaran"
                  value={vtLabel}
                  onChange={(e) => setVtLabel(e.target.value)}
                  className="col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <select
                  value={vtSev}
                  onChange={(e) => setVtSev(e.target.value as ViolationSeverity)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="RINGAN">Ringan</option>
                  <option value="SEDANG">Sedang</option>
                  <option value="BERAT">Berat</option>
                </select>
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-bantan text-white text-xs font-bold cursor-pointer"
                >
                  Tambah Aturan
                </button>
              </div>

              <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 border-t border-slate-200 pt-2">
                {violationTypes.map((vt) => (
                  <div key={vt.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-mono font-bold text-ocean">{vt.code}</span> · {vt.label}
                    </div>
                    <span className="font-mono font-bold text-crimson shrink-0 tabular-nums">
                      +{vt.points}
                    </span>
                  </div>
                ))}
              </div>
            </form>
          </div>

          {/* Rekap Ambang Batas Pembinaan Siswa */}
          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-200">
              <h3 className="font-heading font-bold text-base text-ocean">
                Monitoring Akumulasi Poin Kedisiplinan Siswa ({studentDisciplineOverview.length} Siswa)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-4">Siswa</th>
                    <th className="py-2.5 px-4">Kelas</th>
                    <th className="py-2.5 px-4 text-right">Catatan</th>
                    <th className="py-2.5 px-4 text-right">Total Poin</th>
                    <th className="py-2.5 px-4">Ambang Tindakan Pembinaan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {studentDisciplineOverview.map((row) => (
                    <tr key={row.student.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-semibold text-ocean">{row.student.name}</td>
                      <td className="py-2.5 px-4 text-slate-600">{row.student.classroomName}</td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                        {row.count}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums">
                        <span
                          className={
                            row.eval.totalPoints >= 50
                              ? 'text-crimson'
                              : row.eval.totalPoints >= 25
                                ? 'text-amber-700'
                                : 'text-leaf'
                          }
                        >
                          {row.eval.totalPoints}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-xs font-semibold text-slate-700">
                        {row.eval.label}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <ExcelBulkImportModal
        open={Boolean(importEntity)}
        entity={importEntity || 'students'}
        token={token}
        onClose={() => setImportEntity(null)}
        onImported={async (res) => {
          await onRefresh();
          notify(res.message);
        }}
      />
    </div>
  );
};
