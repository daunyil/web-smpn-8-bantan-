import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, ShieldAlert } from 'lucide-react';
import type { BulkImportEntity } from '../../../types/bulkImport';
import type {
  Student,
  StudentViolation,
  ViolationSeverity,
  ViolationType,
} from '../../../types/siakad';
import { apiRequest, ApiError } from '../../../lib/api';
import { evaluateStudentDiscipline } from '../../../lib/schoolLogic';
import { getDisciplinePointColor } from './siakadHelpers';

interface DisciplineViolationsTabProps {
  token: string;
  students: Student[];
  violationTypes: ViolationType[];
  studentViolations: StudentViolation[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isErr?: boolean) => void;
  onOpenImport: (entity: BulkImportEntity) => void;
}

export const DisciplineViolationsTab: React.FC<DisciplineViolationsTabProps> = ({
  token,
  students,
  violationTypes,
  studentViolations,
  onRefresh,
  onNotify,
  onOpenImport,
}) => {
  const [vStudentId, setVStudentId] = useState(students[0]?.id || '');
  const [vTypeId, setVTypeId] = useState(violationTypes[0]?.id || '');
  const [vDate, setVDate] = useState(new Date().toISOString().slice(0, 10));
  const [vChronology, setVChronology] = useState('');
  const [vFollowUp, setVFollowUp] = useState('');
  const [isMerit, setIsMerit] = useState(false);
  const [meritPoints, setMeritPoints] = useState(5);

  const [vtCode, setVtCode] = useState('');
  const [vtLabel, setVtLabel] = useState('');
  const [vtSev, setVtSev] = useState<ViolationSeverity>('RINGAN');
  const [vtPoints, setVtPoints] = useState(10);

  const studentDisciplineOverview = useMemo(() => {
    return students
      .map((stu) => {
        const logs = studentViolations.filter((v) => v.studentId === stu.id);
        return { student: stu, eval: evaluateStudentDiscipline(logs), count: logs.length };
      })
      .sort((a, b) => b.eval.totalPoints - a.eval.totalPoints);
  }, [students, studentViolations]);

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
      onNotify(
        `Catatan kedisiplinan tersimpan & notifikasi otomatis terkirim. Total siswa saat ini: ${res.disciplineSummary.totalPoints} poin (${res.disciplineSummary.label}).`
      );
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal mencatat poin kedisiplinan.', true);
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
      onNotify('Aturan tata tertib baru ditambahkan.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menambah tata tertib.', true);
    }
  };

  return (
    <div className="space-y-6 lg:space-y-4">
      <div className="grid lg:grid-cols-12 gap-6 lg:gap-4">
        <form
          onSubmit={handleLogViolation}
          className="lg:col-span-7 rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-6 lg:p-4 xl:p-5 space-y-4"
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
              onClick={() => onOpenImport('violations')}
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
            <span>Simpan &amp; Kirim Notifikasi Orang Tua</span>
          </button>
        </form>

        {/* Master Tata Tertib */}
        <form
          onSubmit={handleAddViolationType}
          className="lg:col-span-5 rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-6 lg:p-4 xl:p-5 space-y-4"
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

          <div className="max-h-56 overflow-y-auto divide-y divide-ocean/[0.06] border-t border-ocean/[0.06] pt-2">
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
      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] overflow-hidden">
        <div className="p-5 lg:px-4 lg:py-3 border-b border-ocean/[0.06]">
          <h3 className="font-heading font-bold text-base text-ocean">
            Monitoring Akumulasi Poin Kedisiplinan Siswa ({studentDisciplineOverview.length} Siswa)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-[#E9EFF6]/70 border-b border-ocean/[0.06] text-slate-600">
                <th className="py-2.5 px-4 lg:px-3">Siswa</th>
                <th className="py-2.5 px-4 lg:px-3">Kelas</th>
                <th className="py-2.5 px-4 lg:px-3 text-right">Catatan</th>
                <th className="py-2.5 px-4 lg:px-3 text-right">Total Poin</th>
                <th className="py-2.5 px-4 lg:px-3">Ambang Tindakan Pembinaan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ocean/[0.06]">
              {studentDisciplineOverview.map((row) => (
                <tr key={row.student.id} className="hover:bg-[#F3F6FA]/80">
                  <td className="py-2.5 px-4 lg:px-3 font-semibold text-ocean">{row.student.name}</td>
                  <td className="py-2.5 px-4 lg:px-3 text-slate-600">{row.student.classroomName}</td>
                  <td className="py-2.5 px-4 lg:px-3 text-right font-mono text-xs text-slate-500 tabular-nums">
                    {row.count}
                  </td>
                  <td className="py-2.5 px-4 lg:px-3 text-right font-mono font-bold tabular-nums">
                    <span className={getDisciplinePointColor(row.eval.totalPoints)}>
                      {row.eval.totalPoints}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 lg:px-3 text-xs font-semibold text-slate-700">
                    {row.eval.label}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
