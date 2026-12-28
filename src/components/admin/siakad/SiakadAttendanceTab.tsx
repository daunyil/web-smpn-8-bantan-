import React, { useMemo, useState } from 'react';
import type { AttendanceStatus, Classroom, Student } from '../../../types/siakad';
import { apiRequest, ApiError } from '../../../lib/api';

interface SiakadAttendanceTabProps {
  token: string;
  classrooms: Classroom[];
  students: Student[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isErr?: boolean) => void;
}

export const SiakadAttendanceTab: React.FC<SiakadAttendanceTabProps> = ({
  token,
  classrooms,
  students,
  onRefresh,
  onNotify,
}) => {
  const [attClassId, setAttClassId] = useState(classrooms[0]?.id || 'cls-9a');
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attStatuses, setAttStatuses] = useState<Record<string, AttendanceStatus>>({});

  const studentsInAttClass = useMemo(
    () => students.filter((s) => s.classroomId === attClassId),
    [students, attClassId]
  );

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
      onNotify(
        `Presensi ${res.savedCount} siswa tersimpan (${res.alfaNotified} notifikasi otomatis Alfa dikirim ke orang tua).`
      );
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menyimpan presensi.', true);
    }
  };

  return (
    <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] overflow-hidden">
      <div className="p-5 lg:px-4 lg:py-3 border-b border-ocean/[0.06] flex flex-col sm:flex-row sm:items-end justify-between gap-4 lg:gap-3">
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
            <tr className="bg-[#E9EFF6]/70 border-b border-ocean/[0.06] text-slate-600">
              <th className="py-2.5 px-4 lg:px-3 w-10">No</th>
              <th className="py-2.5 px-4 lg:px-3">NISN</th>
              <th className="py-2.5 px-4 lg:px-3">Nama Siswa</th>
              <th className="py-2.5 px-4 lg:px-3 text-right">Status Kehadiran</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ocean/[0.06]">
            {studentsInAttClass.map((stu, idx) => {
              const cur = attStatuses[stu.id] || 'HADIR';
              return (
                <tr key={stu.id} className="hover:bg-[#F3F6FA]/80">
                  <td className="py-2.5 px-4 lg:px-3 font-mono text-xs text-slate-500 tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-4 lg:px-3 font-mono text-xs text-slate-600 tabular-nums">
                    {stu.nisn}
                  </td>
                  <td className="py-2.5 px-4 lg:px-3 font-semibold text-ocean">{stu.name}</td>
                  <td className="py-2.5 px-4 lg:px-3 text-right">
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

      <div className="p-4 lg:px-4 lg:py-3 border-t border-ocean/[0.06] bg-slate-50/60 flex justify-end">
        <button
          type="button"
          onClick={handleSaveAttendance}
          className="px-6 py-2.5 rounded-lg bg-bantan hover:bg-ocean text-white font-heading font-bold text-sm cursor-pointer"
        >
          Simpan Presensi Kelas
        </button>
      </div>
    </div>
  );
};
