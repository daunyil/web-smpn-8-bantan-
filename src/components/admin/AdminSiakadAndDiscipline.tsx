import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type { BulkImportEntity } from '../../types/bulkImport';
import type { SiteSettings } from '../../types/cms';
import type {
  AttendanceRecord,
  Classroom,
  GradeRecord,
  ScheduleItem,
  Student,
  StudentViolation,
  ViolationType,
} from '../../types/siakad';
import { ExcelBulkImportModal } from './ExcelBulkImportModal';
import { SiakadClassroomsStudentsTab } from './siakad/SiakadClassroomsStudentsTab';
import { SiakadGradesTab } from './siakad/SiakadGradesTab';
import { SiakadScheduleTab } from './siakad/SiakadScheduleTab';
import { SiakadAttendanceTab } from './siakad/SiakadAttendanceTab';
import { SiakadClassRecapTab } from './siakad/SiakadClassRecapTab';
import { DisciplineViolationsTab } from './siakad/DisciplineViolationsTab';

interface AdminSiakadAndDisciplineProps {
  mode: 'siakad' | 'discipline';
  token: string;
  settings: SiteSettings;
  classrooms: Classroom[];
  students: Student[];
  schedules: ScheduleItem[];
  attendance: AttendanceRecord[];
  grades: GradeRecord[];
  violationTypes: ViolationType[];
  studentViolations: StudentViolation[];
  onRefresh: () => Promise<void>;
}

export const AdminSiakadAndDiscipline: React.FC<AdminSiakadAndDisciplineProps> = ({
  mode,
  token,
  settings,
  classrooms,
  students,
  schedules,
  attendance,
  grades,
  violationTypes,
  studentViolations,
  onRefresh,
}) => {
  const [siakadTab, setSiakadTab] = useState<'siswa' | 'nilai' | 'jadwal' | 'presensi' | 'rekap'>(
    'siswa'
  );
  const [importEntity, setImportEntity] = useState<BulkImportEntity | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const notify = (msg: string, isErr = false) => {
    if (isErr) {
      setErrorMsg(msg);
      setStatusMsg('');
    } else {
      setStatusMsg(msg);
      setErrorMsg('');
    }
  };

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

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div
          role="status"
          className="rounded-xl bg-emerald-500/[0.08] px-4 py-3 text-sm text-leaf font-medium flex items-center justify-between gap-3"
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
          className="rounded-xl bg-crimson/[0.08] px-4 py-3 text-sm text-crimson font-medium flex items-center justify-between gap-3"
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
          <div
            role="tablist"
            aria-label="Sub-modul SIAKAD Siswa"
            className="no-print flex overflow-x-auto sm:inline-flex sm:flex-wrap gap-1 p-1 bg-slate-200 rounded-lg max-w-full"
          >
            {(
              [
                ['siswa', `Data Siswa (${students.length})`],
                ['nilai', `Nilai & Impor CSV (${grades.length})`],
                ['jadwal', `Jadwal Pelajaran (${schedules.length})`],
                ['presensi', 'Presensi Harian'],
                ['rekap', 'Rekap Cetak'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={siakadTab === k}
                onClick={() => setSiakadTab(k)}
                className={`px-4 py-2 rounded-md text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  siakadTab === k ? 'bg-white text-ocean shadow-xs' : 'text-slate-600 hover:text-ocean'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {siakadTab === 'siswa' && (
            <SiakadClassroomsStudentsTab
              token={token}
              classrooms={classrooms}
              students={students}
              studentViolations={studentViolations}
              onRefresh={onRefresh}
              onNotify={notify}
              onOpenImport={setImportEntity}
            />
          )}
          {siakadTab === 'nilai' && (
            <SiakadGradesTab
              token={token}
              classrooms={classrooms}
              students={students}
              grades={grades}
              studentById={studentById}
              onRefresh={onRefresh}
              onNotify={notify}
              onOpenImport={setImportEntity}
            />
          )}
          {siakadTab === 'jadwal' && (
            <SiakadScheduleTab
              token={token}
              classrooms={classrooms}
              schedules={schedules}
              classroomById={classroomById}
              onRefresh={onRefresh}
              onNotify={notify}
              onOpenImport={setImportEntity}
            />
          )}
          {siakadTab === 'presensi' && (
            <SiakadAttendanceTab
              token={token}
              classrooms={classrooms}
              students={students}
              onRefresh={onRefresh}
              onNotify={notify}
            />
          )}
          {siakadTab === 'rekap' && (
            <SiakadClassRecapTab
              settings={settings}
              classrooms={classrooms}
              students={students}
              attendance={attendance}
              grades={grades}
              studentViolations={studentViolations}
            />
          )}
        </div>
      ) : (
        <DisciplineViolationsTab
          token={token}
          students={students}
          violationTypes={violationTypes}
          studentViolations={studentViolations}
          onRefresh={onRefresh}
          onNotify={notify}
          onOpenImport={setImportEntity}
        />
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
