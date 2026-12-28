import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import type { SiteSettings } from '../../../types/cms';
import type {
  AttendanceRecord,
  Classroom,
  GradeRecord,
  Student,
  StudentViolation,
} from '../../../types/siakad';
import {
  buildClassRecap,
  extractAvailableMonths,
  extractAvailableSemesters,
  formatMonthLabelId,
} from '../../../lib/classRecap';

interface SiakadClassRecapTabProps {
  settings: SiteSettings;
  classrooms: Classroom[];
  students: Student[];
  attendance: AttendanceRecord[];
  grades: GradeRecord[];
  studentViolations: StudentViolation[];
}

export const SiakadClassRecapTab: React.FC<SiakadClassRecapTabProps> = ({
  settings,
  classrooms,
  students,
  attendance,
  grades,
  studentViolations,
}) => {
  const [selectedClassId, setSelectedClassId] = useState(classrooms[0]?.id || '');
  const [selectedMonth, setSelectedMonth] = useState('ALL');
  const [selectedSemester, setSelectedSemester] = useState('ALL');

  const availableMonths = useMemo(() => extractAvailableMonths(attendance), [attendance]);
  const availableSemesters = useMemo(() => extractAvailableSemesters(grades), [grades]);

  const activeClassroom = useMemo(
    () => classrooms.find((c) => c.id === selectedClassId) || classrooms[0] || null,
    [classrooms, selectedClassId]
  );

  const recap = useMemo(
    () =>
      buildClassRecap({
        classroom: activeClassroom,
        students,
        attendance,
        grades,
        violations: studentViolations,
        monthPrefix: selectedMonth,
        semester: selectedSemester,
      }),
    [activeClassroom, students, attendance, grades, studentViolations, selectedMonth, selectedSemester]
  );

  const printedDate = useMemo(
    () =>
      new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    []
  );

  const periodLabel =
    selectedMonth === 'ALL' ? 'Semua Periode Tercatat' : formatMonthLabelId(selectedMonth);
  const semesterLabel = selectedSemester === 'ALL' ? 'Semua Semester' : selectedSemester;

  return (
    <div className="space-y-4">
      {/* Compact 1-Row Publisher Filter Toolbar */}
      <section className="no-print rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-4 flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1">
          <div>
            <label
              htmlFor="recap-class"
              className="block text-[11px] font-semibold text-ocean mb-1"
            >
              Rombel / Kelas
            </label>
            <select
              id="recap-class"
              value={activeClassroom?.id || ''}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-ocean focus:outline-none focus:border-bantan"
            >
              {classrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  Kelas {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="recap-month"
              className="block text-[11px] font-semibold text-ocean mb-1"
            >
              Periode Kehadiran
            </label>
            <select
              id="recap-month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-ocean focus:outline-none focus:border-bantan"
            >
              <option value="ALL">Semua Periode Tercatat</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabelId(m)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="recap-semester"
              className="block text-[11px] font-semibold text-ocean mb-1"
            >
              Semester Nilai
            </label>
            <select
              id="recap-semester"
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-ocean focus:outline-none focus:border-bantan"
            >
              <option value="ALL">Semua Semester</option>
              {availableSemesters.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          disabled={!activeClassroom || recap.studentCount === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-ocean hover:bg-bantan disabled:opacity-50 text-white font-heading font-bold text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <Printer className="w-4 h-4" />
          <span>Cetak Rekap Kelas</span>
        </button>
      </section>

      {/* WYSIWYG Printable Official Recap Sheet */}
      <article className="rounded-2xl bg-white shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 sm:p-7 space-y-5 print:rounded-none print:shadow-none print:ring-0 print:p-0 text-slate-900">
        {/* Kop Surat Resmi */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-ocean pb-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src="/assets/aistudio/image_1eeadee5.png"
              alt={`Logo ${settings.schoolName}`}
              referrerPolicy="no-referrer"
              className="w-12 h-12 sm:w-14 sm:h-14 object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                Pemerintah Kabupaten Bengkalis · Dinas Pendidikan
              </div>
              <h2 className="font-heading font-extrabold text-lg sm:text-xl text-ocean leading-tight">
                {settings.schoolName}
              </h2>
              <p className="text-xs text-slate-600 leading-snug">
                NPSN {settings.npsn} · {settings.address}
              </p>
            </div>
          </div>

          <div className="sm:text-right shrink-0">
            <div className="font-heading font-bold text-sm text-ocean">
              Rekapitulasi Kelas
            </div>
            <div className="text-xs text-slate-600">
              TA {settings.spmbAcademicYear} · Sem. {settings.activeSemester}
            </div>
            <div className="text-[11px] text-slate-500">Dicetak: {printedDate}</div>
          </div>
        </header>

        {/* Class Metadata & Summary Bar */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-lg bg-[#F3F6FA] print:bg-slate-50 print:border print:border-slate-300 px-3.5 py-2.5">
            <div className="text-slate-500">Kelas / Wali Kelas</div>
            <div className="font-heading font-bold text-ocean text-sm mt-0.5">
              {activeClassroom ? `Kelas ${activeClassroom.name}` : '—'}
            </div>
            <div className="text-[11px] text-slate-600 truncate">
              {activeClassroom?.homeroomTeacherName || '—'}
            </div>
          </div>

          <div className="rounded-lg bg-[#F3F6FA] print:bg-slate-50 print:border print:border-slate-300 px-3.5 py-2.5">
            <div className="text-slate-500">Rata-Rata Kehadiran</div>
            <div className="font-mono font-bold text-leaf text-sm mt-0.5 tabular-nums">
              {recap.averageAttendancePercent !== null ? `${recap.averageAttendancePercent}%` : '—'}
            </div>
            <div className="text-[11px] text-slate-600 truncate">{periodLabel}</div>
          </div>

          <div className="rounded-lg bg-[#F3F6FA] print:bg-slate-50 print:border print:border-slate-300 px-3.5 py-2.5">
            <div className="text-slate-500">Rata-Rata Nilai Kelas</div>
            <div className="font-mono font-bold text-bantan text-sm mt-0.5 tabular-nums">
              {recap.classAverageScore !== null ? recap.classAverageScore : '—'}
            </div>
            <div className="text-[11px] text-slate-600 truncate">
              {semesterLabel} ({recap.studentsWithGrades}/{recap.studentCount} siswa)
            </div>
          </div>

          <div className="rounded-lg bg-[#F3F6FA] print:bg-slate-50 print:border print:border-slate-300 px-3.5 py-2.5">
            <div className="text-slate-500">Catatan Kedisiplinan</div>
            <div className="font-mono font-bold text-ocean text-sm mt-0.5 tabular-nums">
              {recap.totalViolations} Kasus
            </div>
            <div className="text-[11px] text-slate-600 truncate">
              {recap.studentsNeedingAttention} siswa perlu pembinaan
            </div>
          </div>
        </section>

        {/* Student Recap Table */}
        {!activeClassroom || recap.studentCount === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-300 rounded-xl">
            Belum ada siswa terdaftar di rombel ini untuk ditampilkan.
          </div>
        ) : (
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-left text-xs border-collapse border border-slate-300">
              <thead>
                <tr className="bg-[#E9EFF6] print:bg-slate-100 text-ocean">
                  <th className="py-2 px-2.5 border border-slate-300 w-9 text-center">No</th>
                  <th className="py-2 px-2.5 border border-slate-300 whitespace-nowrap">NISN</th>
                  <th className="py-2 px-2.5 border border-slate-300">Nama Siswa</th>
                  <th className="py-2 px-2 border border-slate-300 text-center w-9" title="Hadir">
                    H
                  </th>
                  <th className="py-2 px-2 border border-slate-300 text-center w-9" title="Sakit">
                    S
                  </th>
                  <th className="py-2 px-2 border border-slate-300 text-center w-9" title="Izin">
                    I
                  </th>
                  <th className="py-2 px-2 border border-slate-300 text-center w-9" title="Alfa">
                    A
                  </th>
                  <th className="py-2 px-2.5 border border-slate-300 text-right whitespace-nowrap">
                    % Hadir
                  </th>
                  <th className="py-2 px-2.5 border border-slate-300 text-right whitespace-nowrap">
                    Rata Nilai
                  </th>
                  <th className="py-2 px-2.5 border border-slate-300 text-right whitespace-nowrap">
                    Poin BK
                  </th>
                  <th className="py-2 px-2.5 border border-slate-300">Status Pembinaan</th>
                </tr>
              </thead>
              <tbody>
                {recap.rows.map((row, idx) => (
                  <tr
                    key={row.student.id}
                    className={idx % 2 === 1 ? 'bg-slate-50/70 print:bg-slate-50/50' : ''}
                  >
                    <td className="py-2 px-2.5 border border-slate-300 text-center font-mono tabular-nums text-slate-600">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-2.5 border border-slate-300 font-mono tabular-nums whitespace-nowrap text-slate-700">
                      {row.student.nisn}
                    </td>
                    <td className="py-2 px-2.5 border border-slate-300 font-semibold text-ocean">
                      {row.student.name}
                    </td>
                    <td className="py-2 px-2 border border-slate-300 text-center font-mono tabular-nums text-leaf">
                      {row.hadir}
                    </td>
                    <td className="py-2 px-2 border border-slate-300 text-center font-mono tabular-nums text-slate-700">
                      {row.sakit}
                    </td>
                    <td className="py-2 px-2 border border-slate-300 text-center font-mono tabular-nums text-slate-700">
                      {row.izin}
                    </td>
                    <td
                      className={`py-2 px-2 border border-slate-300 text-center font-mono tabular-nums ${
                        row.alfa > 0 ? 'font-bold text-crimson' : 'text-slate-700'
                      }`}
                    >
                      {row.alfa}
                    </td>
                    <td className="py-2 px-2.5 border border-slate-300 text-right font-mono tabular-nums font-semibold">
                      {row.attendancePercent !== null ? `${row.attendancePercent}%` : '—'}
                    </td>
                    <td className="py-2 px-2.5 border border-slate-300 text-right font-mono tabular-nums font-semibold text-bantan">
                      {row.averageScore !== null ? row.averageScore : '—'}
                    </td>
                    <td
                      className={`py-2 px-2.5 border border-slate-300 text-right font-mono tabular-nums font-semibold ${
                        row.disciplinePoints >= 50
                          ? 'text-crimson'
                          : row.disciplinePoints >= 25
                            ? 'text-amber-700'
                            : 'text-leaf'
                      }`}
                    >
                      {row.disciplinePoints}
                    </td>
                    <td className="py-2 px-2.5 border border-slate-300 text-slate-700 whitespace-nowrap">
                      {row.disciplineLabel}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-[#E9EFF6]/70 print:bg-slate-100 font-bold text-ocean">
                  <td
                    colSpan={3}
                    className="py-2 px-2.5 border border-slate-300 text-right"
                  >
                    Total / Rata-Rata Kelas ({recap.studentCount} Siswa)
                  </td>
                  <td className="py-2 px-2 border border-slate-300 text-center font-mono tabular-nums text-leaf">
                    {recap.totalHadir}
                  </td>
                  <td className="py-2 px-2 border border-slate-300 text-center font-mono tabular-nums">
                    {recap.totalSakit}
                  </td>
                  <td className="py-2 px-2 border border-slate-300 text-center font-mono tabular-nums">
                    {recap.totalIzin}
                  </td>
                  <td className="py-2 px-2 border border-slate-300 text-center font-mono tabular-nums text-crimson">
                    {recap.totalAlfa}
                  </td>
                  <td className="py-2 px-2.5 border border-slate-300 text-right font-mono tabular-nums">
                    {recap.averageAttendancePercent !== null
                      ? `${recap.averageAttendancePercent}%`
                      : '—'}
                  </td>
                  <td className="py-2 px-2.5 border border-slate-300 text-right font-mono tabular-nums text-bantan">
                    {recap.classAverageScore !== null ? recap.classAverageScore : '—'}
                  </td>
                  <td
                    colSpan={2}
                    className="py-2 px-2.5 border border-slate-300 text-slate-700 font-normal"
                  >
                    {recap.totalViolations} catatan · {recap.studentsNeedingAttention} perlu pembinaan
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {/* Official Signature Block */}
        <footer className="grid grid-cols-2 gap-8 pt-6 text-xs break-inside-avoid">
          <div className="text-center space-y-14">
            <div>
              Mengetahui,
              <br />
              Kepala {settings.schoolName}
            </div>
            <div className="font-semibold underline">
              {settings.principalName || '________________________'}
            </div>
          </div>
          <div className="text-center space-y-14">
            <div>
              Bantan, {printedDate}
              <br />
              Wali Kelas {activeClassroom?.name || '—'}
            </div>
            <div className="font-semibold underline">
              {activeClassroom?.homeroomTeacherName || '________________________'}
            </div>
          </div>
        </footer>
      </article>
    </div>
  );
};
