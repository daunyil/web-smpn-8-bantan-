import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { BulkImportEntity } from '../../../types/bulkImport';
import type { Classroom, GradeRecord, Student } from '../../../types/siakad';
import { apiRequest, ApiError } from '../../../lib/api';
import { computeFinalGrade, generateGradesCsvTemplate } from '../../../lib/schoolLogic';

interface SiakadGradesTabProps {
  token: string;
  classrooms: Classroom[];
  students: Student[];
  grades: GradeRecord[];
  studentById: Map<string, Student>;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isErr?: boolean) => void;
  onOpenImport: (entity: BulkImportEntity) => void;
}

export const SiakadGradesTab: React.FC<SiakadGradesTabProps> = ({
  token,
  classrooms,
  students,
  grades,
  studentById,
  onRefresh,
  onNotify,
  onOpenImport,
}) => {
  const [gradeSearch, setGradeSearch] = useState('');
  const [gradeFilterClass, setGradeFilterClass] = useState('ALL');
  const [gradeFilterSubject, setGradeFilterSubject] = useState('ALL');
  const [gradePanel, setGradePanel] = useState<'none' | 'single' | 'csv'>('none');
  const [gStudentId, setGStudentId] = useState(students[0]?.id || '');
  const [gSubject, setGSubject] = useState('Matematika');
  const [gSemester, setGSemester] = useState('Ganjil 2026/2027');
  const [gFormative, setGFormative] = useState(85);
  const [gSummative, setGSummative] = useState(88);
  const [gradeClassId, setGradeClassId] = useState(
    classrooms[3]?.id || classrooms[0]?.id || 'cls-9a'
  );
  const [gradeSubject, setGradeSubject] = useState('Matematika');
  const [gradeSemester, setGradeSemester] = useState('Ganjil 2026/2027');
  const [csvText, setCsvText] = useState('');
  const [editingGrade, setEditingGrade] = useState<GradeRecord | null>(null);
  const [confirmDeleteGradeId, setConfirmDeleteGradeId] = useState<string | null>(null);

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
      onNotify('Nilai siswa berhasil disimpan ke SIAKAD.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menyimpan nilai siswa.', true);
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
      onNotify('Nilai rapor siswa berhasil diperbarui.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal memperbarui nilai siswa.', true);
    }
  };

  const handleDeleteGrade = async (id: string) => {
    try {
      await apiRequest(`/api/admin/grades/${id}`, { method: 'DELETE', token });
      setConfirmDeleteGradeId(null);
      await onRefresh();
      onNotify('Catatan nilai siswa dihapus.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menghapus nilai siswa.', true);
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
      onNotify(
        `Berhasil mengimpor ${res.importedCount} nilai siswa${
          res.errors.length > 0 ? ` (${res.errors.length} baris dilewati: ${res.errors[0]})` : '.'
        }`
      );
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal mengimpor nilai CSV.', true);
    }
  };

  const singleGradePreview = computeFinalGrade(Number(gFormative) || 0, Number(gSummative) || 0);
  const editGradePreview = editingGrade
    ? computeFinalGrade(Number(editingGrade.formative) || 0, Number(editingGrade.summative) || 0)
    : null;

  return (
    <div className="space-y-4">
      {/* Filter & Input Action Toolbar */}
      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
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
            onClick={() => onOpenImport('grades')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-700/30 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-leaf" />
            <span>Impor Excel (.xlsx)</span>
          </button>
          <button
            type="button"
            onClick={() => setGradePanel(gradePanel === 'single' ? 'none' : 'single')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
              gradePanel === 'single' ? 'bg-ocean text-white' : 'bg-bantan hover:bg-ocean text-white'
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
          className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 lg:p-4 xl:p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-bold text-base text-ocean">Input Nilai Satuan Siswa</h2>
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
          className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 lg:p-4 xl:p-5 space-y-4"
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
              <span>Unduh &amp; Isi Template CSV</span>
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
            placeholder={'NISN,Mata Pelajaran,Formatif,Sumatif\n0118001001,Matematika,86,90'}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 font-mono text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-bantan hover:bg-ocean text-white font-heading font-bold text-xs sm:text-sm cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Validasi &amp; Impor Nilai</span>
          </button>
        </form>
      )}

      {/* Full Grades Table */}
      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] overflow-hidden">
        <div className="px-5 py-3.5 lg:px-4 lg:py-3 border-b border-ocean/[0.06] flex items-center justify-between gap-3">
          <h3 className="font-heading font-bold text-sm sm:text-base text-ocean">
            Daftar Nilai Rapor Siswa ({filteredGrades.length} dari {grades.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-[#E9EFF6]/70 border-b border-ocean/[0.06] text-slate-600">
                <th className="py-2.5 px-3.5 w-10">No</th>
                <th className="py-2.5 px-3.5">Siswa &amp; NISN</th>
                <th className="py-2.5 px-3.5">Rombel</th>
                <th className="py-2.5 px-3.5">Mata Pelajaran</th>
                <th className="py-2.5 px-3.5">Semester</th>
                <th className="py-2.5 px-3.5 text-right">Formatif</th>
                <th className="py-2.5 px-3.5 text-right">Sumatif</th>
                <th className="py-2.5 px-3.5 text-right">Nilai Akhir</th>
                <th className="py-2.5 px-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ocean/[0.06]">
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
                        <div className="font-semibold text-ocean">{stu?.name || g.studentId}</div>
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

      {/* Edit Grade Modal */}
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
            className="max-w-md w-full rounded-2xl bg-[#FAFBFD] ring-1 ring-ocean/[0.08] p-6 lg:p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-ocean/[0.06] pb-3">
              <div>
                <h3 className="font-heading font-bold text-base text-ocean">Edit Nilai Siswa</h3>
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
                  onChange={(e) => setEditingGrade({ ...editingGrade, subject: e.target.value })}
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
                  onChange={(e) => setEditingGrade({ ...editingGrade, semester: e.target.value })}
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
            <div className="rounded-lg bg-[#F3F6FA] px-4 py-2.5 flex items-center justify-between text-xs">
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
    </div>
  );
};
