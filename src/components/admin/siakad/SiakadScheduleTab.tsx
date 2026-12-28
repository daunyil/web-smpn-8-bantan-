import React, { useMemo, useState } from 'react';
import { Edit3, FileSpreadsheet, Plus, Search, Trash2, X } from 'lucide-react';
import type { BulkImportEntity } from '../../../types/bulkImport';
import type { Classroom, ScheduleItem } from '../../../types/siakad';
import { apiRequest, ApiError } from '../../../lib/api';
import { DAY_ORDER } from './siakadHelpers';

interface SiakadScheduleTabProps {
  token: string;
  classrooms: Classroom[];
  schedules: ScheduleItem[];
  classroomById: Map<string, Classroom>;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isErr?: boolean) => void;
  onOpenImport: (entity: BulkImportEntity) => void;
}

export const SiakadScheduleTab: React.FC<SiakadScheduleTabProps> = ({
  token,
  classrooms,
  schedules,
  classroomById,
  onRefresh,
  onNotify,
  onOpenImport,
}) => {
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
      onNotify('Jadwal pelajaran berhasil ditambahkan.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menambah jadwal.', true);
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
      onNotify('Jadwal pelajaran berhasil diperbarui.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal memperbarui jadwal.', true);
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    try {
      await apiRequest(`/api/admin/schedules/${id}`, { method: 'DELETE', token });
      setConfirmDeleteScheduleId(null);
      await onRefresh();
      onNotify('Jadwal pelajaran dihapus.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menghapus jadwal.', true);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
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
            onClick={() => onOpenImport('schedules')}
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
          className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 lg:p-4 xl:p-5 space-y-4"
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

      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] overflow-hidden">
        <div className="px-5 py-3.5 lg:px-4 lg:py-3 border-b border-ocean/[0.06]">
          <h3 className="font-heading font-bold text-sm sm:text-base text-ocean">
            Tabel Jadwal Pelajaran ({filteredSchedules.length} dari {schedules.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-[#E9EFF6]/70 border-b border-ocean/[0.06] text-slate-600">
                <th className="py-2.5 px-4 lg:px-3">Rombel</th>
                <th className="py-2.5 px-4 lg:px-3">Hari</th>
                <th className="py-2.5 px-4 lg:px-3">Jam Pelajaran</th>
                <th className="py-2.5 px-4 lg:px-3">Mata Pelajaran</th>
                <th className="py-2.5 px-4 lg:px-3">Guru Pengampu</th>
                <th className="py-2.5 px-4 lg:px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ocean/[0.06]">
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
                      <td className="py-2.5 px-4 lg:px-3 font-bold text-bantan whitespace-nowrap">
                        {cls?.name || sch.classroomId}
                      </td>
                      <td className="py-2.5 px-4 lg:px-3 font-semibold text-ocean">{sch.day}</td>
                      <td className="py-2.5 px-4 lg:px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {sch.timeSlot}
                      </td>
                      <td className="py-2.5 px-4 lg:px-3 font-semibold text-ocean">{sch.subject}</td>
                      <td className="py-2.5 px-4 lg:px-3 text-slate-600">{sch.teacherName}</td>
                      <td className="py-2.5 px-4 lg:px-3 text-right whitespace-nowrap">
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

      {/* Edit Schedule Modal */}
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
            className="max-w-md w-full rounded-2xl bg-[#FAFBFD] ring-1 ring-ocean/[0.08] p-6 lg:p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-ocean/[0.06] pb-3">
              <h3 className="font-heading font-bold text-base text-ocean">Edit Jadwal Pelajaran</h3>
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
  );
};
