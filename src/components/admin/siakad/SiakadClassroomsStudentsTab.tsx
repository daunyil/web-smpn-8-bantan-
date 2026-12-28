import React, { useMemo, useState } from 'react';
import { Edit3, FileSpreadsheet, Plus, Search, Trash2, X } from 'lucide-react';
import type { BulkImportEntity } from '../../../types/bulkImport';
import type { Classroom, Student, StudentViolation } from '../../../types/siakad';
import { apiRequest, ApiError } from '../../../lib/api';
import { evaluateStudentDiscipline } from '../../../lib/schoolLogic';
import { getDisciplinePointColor } from './siakadHelpers';

interface SiakadClassroomsStudentsTabProps {
  token: string;
  classrooms: Classroom[];
  students: Student[];
  studentViolations: StudentViolation[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isErr?: boolean) => void;
  onOpenImport: (entity: BulkImportEntity) => void;
}

export const SiakadClassroomsStudentsTab: React.FC<SiakadClassroomsStudentsTabProps> = ({
  token,
  classrooms,
  students,
  studentViolations,
  onRefresh,
  onNotify,
  onOpenImport,
}) => {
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

  const pointsByStudentId = useMemo(() => {
    const map = new Map<string, ReturnType<typeof evaluateStudentDiscipline>>();
    for (const s of students) {
      const logs = studentViolations.filter((v) => v.studentId === s.id);
      map.set(s.id, evaluateStudentDiscipline(logs));
    }
    return map;
  }, [students, studentViolations]);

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
      onNotify('Siswa baru ditambahkan ke data induk SIAKAD.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menambah siswa.', true);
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
      onNotify('Data induk siswa berhasil diperbarui.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal memperbarui data siswa.', true);
    }
  };

  const handleDeleteStudent = async (id: string) => {
    try {
      await apiRequest(`/api/admin/students/${id}`, { method: 'DELETE', token });
      setConfirmDeleteStudentId(null);
      await onRefresh();
      onNotify('Data siswa beserta nilai, presensi, dan catatan terkait telah dihapus.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menghapus data siswa.', true);
    }
  };

  return (
    <div className="space-y-4">
      {/* Filter & Action Toolbar */}
      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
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
            onClick={() => onOpenImport('students')}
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
          className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 lg:p-4 xl:p-5 space-y-4"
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
      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] overflow-hidden">
        <div className="px-5 py-3.5 lg:px-4 lg:py-3 border-b border-ocean/[0.06] flex items-center justify-between gap-3">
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
              <tr className="bg-[#E9EFF6]/70 border-b border-ocean/[0.06] text-slate-600">
                <th className="py-2.5 px-3.5 w-10">No</th>
                <th className="py-2.5 px-3.5">NISN</th>
                <th className="py-2.5 px-3.5">Nama Siswa</th>
                <th className="py-2.5 px-3.5 text-center">L/P</th>
                <th className="py-2.5 px-3.5">Rombel</th>
                <th className="py-2.5 px-3.5">Tgl Lahir</th>
                <th className="py-2.5 px-3.5">Orang Tua &amp; WA</th>
                <th className="py-2.5 px-3.5 text-right">Poin BK</th>
                <th className="py-2.5 px-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ocean/[0.06]">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    Tidak ada data siswa yang cocok dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s, idx) => {
                  const pts = pointsByStudentId.get(s.id)?.totalPoints ?? 0;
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
                        <span className={getDisciplinePointColor(pts)}>{pts}</span>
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

      {/* Edit Student Modal */}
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
            className="max-w-lg w-full rounded-2xl bg-[#FAFBFD] ring-1 ring-ocean/[0.08] p-6 lg:p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-ocean/[0.06] pb-3">
              <h3 className="font-heading font-bold text-base text-ocean">Edit Data Induk Siswa</h3>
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
                  onChange={(e) => setEditingStudent({ ...editingStudent, name: e.target.value })}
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
    </div>
  );
};
