import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Edit3,
  FileSpreadsheet,
  Image as ImageIcon,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { GalleryItem, MadingArticle, SiteSettings, Teacher, TeacherCategory } from '../../types';
import { apiRequest, ApiError } from '../../lib/api';
import {
  ALLOWED_CMS_IMAGE_MIMES,
  MAX_CMS_IMAGE_BYTES,
  buildMediaLibraryAssets,
} from '../../lib/cmsStudio';
import { ExcelBulkImportModal } from './ExcelBulkImportModal';
import { ImageMediaPicker } from './cms/ImageMediaPicker';
import { compressImageFile, formatBytesCompact } from '../../lib/imageCompressor';

function getTeacherInitials(name: string): string {
  const clean = name.replace(/,.*$/, '').replace(/\b(M|S|H|Drs|Hj)\./g, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'GR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

async function readValidatedImageFile(
  file: File | null,
  onSuccess: (dataUrl: string, note?: string) => void,
  onError: (msg: string) => void
) {
  if (!file) return;
  const rawMime = file.type.toLowerCase();
  const mime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  if (!ALLOWED_CMS_IMAGE_MIMES.includes(mime)) {
    onError('Format foto harus JPG, PNG, atau WebP.');
    return;
  }
  const processed = await compressImageFile(file, { maxWidth: 1280, quality: 0.82 });
  if (processed.size > MAX_CMS_IMAGE_BYTES) {
    onError(
      `Ukuran file foto masih ${formatBytesCompact(processed.size)} (maks. 2 MB).`
    );
    return;
  }
  const note =
    processed !== file && processed.size < file.size
      ? `Foto dikompres otomatis: ${formatBytesCompact(file.size)} → ${formatBytesCompact(processed.size)}.`
      : undefined;
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      onSuccess(reader.result, note);
      onError('');
    }
  };
  reader.readAsDataURL(processed);
}

interface AdminTeachersDirectoryProps {
  token: string;
  settings: SiteSettings;
  teachers: Teacher[];
  gallery?: GalleryItem[];
  mading?: MadingArticle[];
  onRefresh: () => Promise<void>;
}

export const AdminTeachersDirectory: React.FC<AdminTeachersDirectoryProps> = ({
  token,
  settings,
  teachers,
  gallery = [],
  mading = [],
  onRefresh,
}) => {
  const [draftSettings, setDraftSettings] = useState<SiteSettings>(settings);
  const [savingBanner, setSavingBanner] = useState(false);
  const [showGroupBannerEditor, setShowGroupBannerEditor] = useState(false);
  const [showAddTeacher, setShowAddTeacher] = useState(false);
  const [showTeacherImport, setShowTeacherImport] = useState(false);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [teacherCatFilter, setTeacherCatFilter] = useState<'ALL' | TeacherCategory>('ALL');

  const [tName, setTName] = useState('');
  const [tRole, setTRole] = useState('');
  const [tSubject, setTSubject] = useState('');
  const [tBadge, setTBadge] = useState('Guru Mapel');
  const [tCat, setTCat] = useState<TeacherCategory>('mapel');
  const [tNip, setTNip] = useState('');
  const [tShowNip, setTShowNip] = useState(false);
  const [tEdu, setTEdu] = useState('S1 Pendidikan');
  const [tPhoto, setTPhoto] = useState('');

  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [confirmDeleteTeacherId, setConfirmDeleteTeacherId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (!editingTeacher) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditingTeacher(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editingTeacher]);

  const notify = (msg: string, isErr = false) => {
    if (isErr) {
      setErrorMsg(msg);
      setStatusMsg('');
    } else {
      setStatusMsg(msg);
      setErrorMsg('');
    }
  };

  const mediaLibrary = useMemo(
    () => buildMediaLibraryAssets({ settings: draftSettings, gallery, teachers, mading }),
    [draftSettings, gallery, teachers, mading]
  );

  const filteredTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    return teachers.filter((t) => {
      const catOk = teacherCatFilter === 'ALL' || t.category === teacherCatFilter;
      const qOk =
        !q ||
        `${t.name} ${t.role} ${t.subject} ${t.nip} ${t.badge}`.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [teachers, teacherSearch, teacherCatFilter]);

  const handleSaveGroupBanner = async () => {
    setSavingBanner(true);
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        token,
        body: {
          ...settings,
          teachersGroupPhoto: draftSettings.teachersGroupPhoto,
          teachersGroupCaption: draftSettings.teachersGroupCaption,
        },
      });
      setShowGroupBannerEditor(false);
      await onRefresh();
      notify('Foto bersama Majelis Guru berhasil diperbarui.');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal menyimpan foto Majelis Guru.', true);
    } finally {
      setSavingBanner(false);
    }
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/teachers', {
        method: 'POST',
        token,
        body: {
          name: tName,
          role: tRole,
          subject: tSubject,
          badge: tBadge,
          category: tCat,
          nip: tNip,
          showNipPublic: tShowNip,
          education: tEdu,
          photo: tPhoto || undefined,
        },
      });
      setTName('');
      setTRole('');
      setTSubject('');
      setTNip('');
      setTPhoto('');
      setShowAddTeacher(false);
      await onRefresh();
      notify('Profil guru/staf baru berhasil ditambahkan dan disinkronkan ke halaman publik.');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal menambah guru.', true);
    }
  };

  const handleSaveEditTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeacher) return;
    try {
      await apiRequest(`/api/admin/teachers/${editingTeacher.id}`, {
        method: 'PUT',
        token,
        body: {
          name: editingTeacher.name,
          role: editingTeacher.role,
          subject: editingTeacher.subject,
          badge: editingTeacher.badge,
          category: editingTeacher.category,
          nip: editingTeacher.nip,
          showNipPublic: editingTeacher.showNipPublic,
          education: editingTeacher.education,
          photo: editingTeacher.photo ?? '',
        },
      });
      setEditingTeacher(null);
      await onRefresh();
      notify('Profil guru/staf berhasil diperbarui.');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal memperbarui profil guru.', true);
    }
  };

  const handleToggleTeacherNip = async (t: Teacher) => {
    try {
      await apiRequest(`/api/admin/teachers/${t.id}`, {
        method: 'PUT',
        token,
        body: { showNipPublic: !t.showNipPublic },
      });
      await onRefresh();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal mengubah privasi NIP.', true);
    }
  };

  const handleDeleteTeacher = async (id: string) => {
    try {
      await apiRequest(`/api/admin/teachers/${id}`, { method: 'DELETE', token });
      setConfirmDeleteTeacherId(null);
      await onRefresh();
      notify('Profil guru dihapus.');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal menghapus profil guru.', true);
    }
  };

  return (
    <div className="space-y-5 lg:space-y-4">
      {(statusMsg || errorMsg) && (
        <div
          role={errorMsg ? 'alert' : 'status'}
          className={`rounded-xl px-4 py-3 text-xs sm:text-sm flex items-start justify-between gap-3 border ${
            errorMsg
              ? 'bg-red-50 border-red-200 text-crimson'
              : 'bg-emerald-50 border-emerald-200 text-leaf'
          }`}
        >
          <span>{errorMsg || statusMsg}</span>
          <button
            type="button"
            onClick={() => {
              setErrorMsg('');
              setStatusMsg('');
            }}
            aria-label="Tutup pemberitahuan"
            className="text-current opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Banner Foto Bersama Majelis Guru */}
      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-4 sm:p-5 lg:p-4 space-y-4 lg:space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
            <div className="w-full sm:w-44 aspect-[21/9] rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
              <img
                src={
                  draftSettings.teachersGroupPhoto ||
                  '/src/assets/images/majelis_guru_bantan_1796806627143.jpg'
                }
                alt="Foto Bersama Majelis Guru SMPN 8 Bantan"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-[center_28%]"
              />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-bantan">
                Banner Panoramik Halaman Publik
              </div>
              <h2 className="font-heading font-bold text-sm sm:text-base text-ocean mt-0.5 truncate">
                {draftSettings.teachersGroupCaption ||
                  'Majelis Guru & Tenaga Kependidikan SMPN 8 Bantan'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Foto bersama tampil di bagian atas seksi Direktori Guru. Foto per individu pada tabel bersifat opsional.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowGroupBannerEditor((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 hover:border-ocean text-ocean font-semibold text-xs whitespace-nowrap cursor-pointer self-start sm:self-center"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>{showGroupBannerEditor ? 'Tutup Editor Foto' : 'Ganti Foto Majelis'}</span>
          </button>
        </div>

        {showGroupBannerEditor && (
          <div className="pt-4 border-t border-ocean/[0.06] space-y-4">
            <div>
              <label
                htmlFor="majelis-guru-caption"
                className="block text-xs font-semibold text-ocean mb-1.5"
              >
                Judul / Keterangan Banner Majelis Guru
              </label>
              <input
                id="majelis-guru-caption"
                type="text"
                value={draftSettings.teachersGroupCaption || ''}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, teachersGroupCaption: e.target.value })
                }
                placeholder="Majelis Guru & Tenaga Kependidikan SMPN 8 Bantan"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-bantan"
              />
            </div>
            <ImageMediaPicker
              id="majelis-guru-photo"
              label="Pilih Preset, Pustaka Media, Unggah Foto Bersama, atau Tempel URL"
              value={draftSettings.teachersGroupPhoto || ''}
              onChange={(val) =>
                setDraftSettings({ ...draftSettings, teachersGroupPhoto: val })
              }
              onError={(msg) => msg && notify(msg, true)}
              mediaLibrary={mediaLibrary}
            />
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDraftSettings(settings);
                  setShowGroupBannerEditor(false);
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingBanner}
                onClick={handleSaveGroupBanner}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-bantan hover:bg-ocean text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingBanner ? 'Menyimpan...' : 'Simpan Foto Majelis'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Toolbar */}
      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-4 sm:p-5 lg:p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 lg:gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Cari guru atau staf"
              placeholder="Cari nama, jabatan, mapel, NIP..."
              value={teacherSearch}
              onChange={(e) => setTeacherSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-bantan"
            />
          </div>
          <select
            aria-label="Filter kategori guru"
            value={teacherCatFilter}
            onChange={(e) => setTeacherCatFilter(e.target.value as 'ALL' | TeacherCategory)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white"
          >
            <option value="ALL">Semua Kategori ({teachers.length})</option>
            <option value="mapel">Guru Mapel</option>
            <option value="wali">Wali Kelas</option>
            <option value="staf">Staf &amp; Pembina</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowTeacherImport(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-700/30 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-heading font-bold text-xs sm:text-sm whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-leaf" />
            <span>Impor Excel (.xlsx)</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddTeacher((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-bantan hover:bg-ocean text-white font-heading font-bold text-xs sm:text-sm whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{showAddTeacher ? 'Tutup Form Tambah' : 'Tambah Guru / Staf'}</span>
          </button>
        </div>
      </div>

      {showAddTeacher && (
        <form
          onSubmit={handleAddTeacher}
          className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 sm:p-6 lg:p-4 xl:p-5 space-y-4"
        >
          <h2 className="font-heading font-bold text-base text-ocean">
            Tambah Profil Guru / Tenaga Kependidikan
          </h2>
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Nama lengkap & gelar *"
              value={tName}
              onChange={(e) => setTName(e.target.value)}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Jabatan / peran *"
              value={tRole}
              onChange={(e) => setTRole(e.target.value)}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="text"
              placeholder="Mata pelajaran"
              value={tSubject}
              onChange={(e) => setTSubject(e.target.value)}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <select
              value={tCat}
              onChange={(e) => setTCat(e.target.value as TeacherCategory)}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="mapel">Guru Mapel</option>
              <option value="wali">Wali Kelas</option>
              <option value="staf">Staf &amp; Pembina</option>
            </select>
            <input
              type="text"
              placeholder="NIP / NUPTK (opsional)"
              value={tNip}
              onChange={(e) => setTNip(e.target.value)}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono"
            />
            <input
              type="text"
              placeholder="Pendidikan (mis. S1 Pendidikan)"
              value={tEdu}
              onChange={(e) => setTEdu(e.target.value)}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="text"
              placeholder="Label (mis. Wali Kelas)"
              value={tBadge}
              onChange={(e) => setTBadge(e.target.value)}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-lg bg-[#F3F6FA] p-3">
            {tPhoto ? (
              <img
                src={tPhoto}
                alt="Pratinjau foto guru"
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-lg object-cover object-top border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-lg bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] text-ocean font-heading font-bold text-xs flex items-center justify-center shrink-0">
                {getTeacherInitials(tName || 'GR')}
              </div>
            )}
            <div className="flex-1 min-w-[180px]">
              <div className="text-xs font-semibold text-ocean">Foto Profil Individu (Opsional)</div>
              <div className="text-[11px] text-slate-500">
                Jika kosong, sistem menampilkan inisial nama secara rapi di halaman publik.
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-bantan text-bantan hover:bg-blue-50 text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{tPhoto ? 'Ganti Foto' : 'Unggah Foto'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    void readValidatedImageFile(
                      e.target.files?.[0] || null,
                      (url, note) => {
                        setTPhoto(url);
                        if (note) notify(note);
                      },
                      (msg) => msg && notify(msg, true)
                    );
                    e.target.value = '';
                  }}
                />
              </label>
              {tPhoto && (
                <button
                  type="button"
                  onClick={() => setTPhoto('')}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-600 hover:text-crimson text-xs font-semibold cursor-pointer"
                >
                  Hapus
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={tShowNip}
                onChange={(e) => setTShowNip(e.target.checked)}
                className="w-4 h-4 accent-[#165BD8]"
              />
              <span>Tampilkan NIP secara publik di halaman Direktori Guru</span>
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-bantan hover:bg-ocean text-white font-heading font-bold text-xs sm:text-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Simpan Profil Guru</span>
            </button>
          </div>
        </form>
      )}

      {/* Table */}
      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] overflow-hidden">
        <div className="px-5 py-3.5 lg:px-4 lg:py-3 border-b border-ocean/[0.06] flex items-center justify-between">
          <h3 className="font-heading font-bold text-sm sm:text-base text-ocean">
            Daftar Guru &amp; Staf ({filteredTeachers.length} dari {teachers.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-[#E9EFF6]/70 border-b border-ocean/[0.06] text-slate-600">
                <th className="py-2.5 px-4 lg:px-3 w-10">No</th>
                <th className="py-2.5 px-4 lg:px-3">Nama &amp; Gelar</th>
                <th className="py-2.5 px-4 lg:px-3">Jabatan &amp; Mapel</th>
                <th className="py-2.5 px-4 lg:px-3">NIP</th>
                <th className="py-2.5 px-4 lg:px-3">Privasi NIP</th>
                <th className="py-2.5 px-4 lg:px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ocean/[0.06]">
              {filteredTeachers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Tidak ada guru atau staf yang sesuai pencarian.
                  </td>
                </tr>
              ) : (
                filteredTeachers.map((t, index) => (
                  <tr key={t.id} className="hover:bg-[#F3F6FA]/80">
                    <td className="py-2.5 px-4 lg:px-3 font-mono text-xs text-slate-500 tabular-nums">
                      {index + 1}
                    </td>
                    <td className="py-2.5 px-4 lg:px-3">
                      <div className="flex items-center gap-3">
                        {t.photo ? (
                          <img
                            src={t.photo}
                            alt={t.name}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-lg object-cover object-top border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 text-ocean font-heading font-bold text-xs flex items-center justify-center shrink-0">
                            {getTeacherInitials(t.name)}
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-ocean">{t.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {t.badge} · {t.education}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 lg:px-3 text-slate-700">
                      <div>{t.role}</div>
                      {t.subject && <div className="text-[11px] text-slate-500">{t.subject}</div>}
                    </td>
                    <td className="py-2.5 px-4 lg:px-3 font-mono text-xs text-slate-600 tabular-nums">
                      {t.nip || '-'}
                    </td>
                    <td className="py-2.5 px-4 lg:px-3">
                      <button
                        type="button"
                        onClick={() => handleToggleTeacherNip(t)}
                        className={`text-xs font-semibold cursor-pointer hover:underline ${
                          t.showNipPublic ? 'text-leaf' : 'text-slate-500'
                        }`}
                      >
                        {t.showNipPublic ? 'Tampil Publik' : 'Privat Internal'}
                      </button>
                    </td>
                    <td className="py-2.5 px-4 lg:px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingTeacher(t)}
                          aria-label={`Edit profil ${t.name}`}
                          className="p-1.5 rounded-md text-slate-500 hover:text-bantan hover:bg-blue-50 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {confirmDeleteTeacherId === t.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDeleteTeacher(t.id)}
                              className="px-2 py-1 rounded bg-crimson text-white text-[11px] font-bold cursor-pointer"
                            >
                              Yakin?
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteTeacherId(null)}
                              className="px-2 py-1 rounded border border-slate-300 text-slate-600 text-[11px] font-semibold cursor-pointer"
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTeacherId(t.id)}
                            aria-label={`Hapus ${t.name}`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-crimson hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Portal-Mounted Edit Teacher Modal */}
      {editingTeacher &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Edit profil ${editingTeacher.name}`}
            onClick={() => setEditingTeacher(null)}
            className="fixed inset-0 z-[100] bg-ocean/75 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <form
              onSubmit={handleSaveEditTeacher}
              onClick={(e) => e.stopPropagation()}
              className="max-w-lg w-full max-h-[90vh] overflow-y-auto rounded-2xl bg-[#FAFBFD] ring-1 ring-ocean/[0.08] p-6 lg:p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-ocean/[0.06] pb-3">
                <h3 className="font-heading font-bold text-base text-ocean">
                  Edit Profil Guru / Staf
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingTeacher(null)}
                  aria-label="Tutup modal edit guru"
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="edit-t-name" className="block text-xs font-semibold text-ocean mb-1">
                    Nama Lengkap &amp; Gelar *
                  </label>
                  <input
                    id="edit-t-name"
                    type="text"
                    required
                    value={editingTeacher.name}
                    onChange={(e) =>
                      setEditingTeacher({ ...editingTeacher, name: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="edit-t-role" className="block text-xs font-semibold text-ocean mb-1">
                    Jabatan / Peran *
                  </label>
                  <input
                    id="edit-t-role"
                    type="text"
                    required
                    value={editingTeacher.role}
                    onChange={(e) =>
                      setEditingTeacher({ ...editingTeacher, role: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="edit-t-subject" className="block text-xs font-semibold text-ocean mb-1">
                    Mata Pelajaran
                  </label>
                  <input
                    id="edit-t-subject"
                    type="text"
                    value={editingTeacher.subject}
                    onChange={(e) =>
                      setEditingTeacher({ ...editingTeacher, subject: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="edit-t-cat" className="block text-xs font-semibold text-ocean mb-1">
                    Kategori
                  </label>
                  <select
                    id="edit-t-cat"
                    value={editingTeacher.category}
                    onChange={(e) =>
                      setEditingTeacher({
                        ...editingTeacher,
                        category: e.target.value as TeacherCategory,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="mapel">Guru Mapel</option>
                    <option value="wali">Wali Kelas</option>
                    <option value="staf">Staf &amp; Pembina</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-t-badge" className="block text-xs font-semibold text-ocean mb-1">
                    Label Singkat
                  </label>
                  <input
                    id="edit-t-badge"
                    type="text"
                    value={editingTeacher.badge}
                    onChange={(e) =>
                      setEditingTeacher({ ...editingTeacher, badge: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="edit-t-nip" className="block text-xs font-semibold text-ocean mb-1">
                    NIP / NUPTK
                  </label>
                  <input
                    id="edit-t-nip"
                    type="text"
                    value={editingTeacher.nip}
                    onChange={(e) =>
                      setEditingTeacher({ ...editingTeacher, nip: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="edit-t-edu" className="block text-xs font-semibold text-ocean mb-1">
                    Pendidikan Terakhir
                  </label>
                  <input
                    id="edit-t-edu"
                    type="text"
                    value={editingTeacher.education}
                    onChange={(e) =>
                      setEditingTeacher({ ...editingTeacher, education: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 rounded-lg bg-[#F3F6FA] p-3">
                {editingTeacher.photo ? (
                  <img
                    src={editingTeacher.photo}
                    alt={editingTeacher.name}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-lg object-cover object-top border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-lg bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] text-ocean font-heading font-bold text-xs flex items-center justify-center shrink-0">
                    {getTeacherInitials(editingTeacher.name)}
                  </div>
                )}
                <div className="flex-1 min-w-[160px]">
                  <div className="text-xs font-semibold text-ocean">Foto Profil (Opsional)</div>
                  <div className="text-[11px] text-slate-500">JPG/PNG/WebP (Auto-kompres)</div>
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-bantan text-bantan hover:bg-blue-50 text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{editingTeacher.photo ? 'Ganti' : 'Unggah'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        void readValidatedImageFile(
                          e.target.files?.[0] || null,
                          (url, note) => {
                            setEditingTeacher((prev) => (prev ? { ...prev, photo: url } : null));
                            if (note) notify(note);
                          },
                          (msg) => msg && notify(msg, true)
                        );
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {editingTeacher.photo && (
                    <button
                      type="button"
                      onClick={() => setEditingTeacher({ ...editingTeacher, photo: '' })}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-600 hover:text-crimson text-xs font-semibold cursor-pointer"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-ocean cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingTeacher.showNipPublic}
                  onChange={(e) =>
                    setEditingTeacher({ ...editingTeacher, showNipPublic: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#165BD8]"
                />
                <span>Tampilkan NIP secara publik di Direktori Guru</span>
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingTeacher(null)}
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
          </div>,
          document.body
        )}

      <ExcelBulkImportModal
        open={showTeacherImport}
        entity="teachers"
        token={token}
        onClose={() => setShowTeacherImport(false)}
        onImported={async (res) => {
          await onRefresh();
          notify(res.message);
        }}
      />
    </div>
  );
};
