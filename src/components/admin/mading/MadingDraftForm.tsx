import React, { useState } from 'react';
import { Send } from 'lucide-react';
import type { MadingCategory } from '../../../types/public';
import { apiRequest, ApiError } from '../../../lib/api';

interface MadingDraftFormProps {
  token: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isErr?: boolean) => void;
}

export const MadingDraftForm: React.FC<MadingDraftFormProps> = ({
  token,
  onRefresh,
  onNotify,
}) => {
  const [mTitle, setMTitle] = useState('');
  const [mCategory, setMCategory] = useState<MadingCategory>('Kegiatan');
  const [mAuthor, setMAuthor] = useState('');
  const [mClass, setMClass] = useState('IX-A (Pengurus OSIS)');
  const [mBody, setMBody] = useState('');
  const [mPhoto, setMPhoto] = useState('/src/assets/images/scouts_activities_1796560913008.jpg');

  const handleCreateMading = async (submitForReview: boolean) => {
    try {
      await apiRequest('/api/admin/mading', {
        method: 'POST',
        token,
        body: {
          title: mTitle,
          category: mCategory,
          authorStudentName: mAuthor,
          authorClass: mClass,
          body: mBody,
          photo: mPhoto,
          submitForReview,
        },
      });
      setMTitle('');
      setMAuthor('');
      setMBody('');
      await onRefresh();
      onNotify(
        submitForReview
          ? 'Artikel OSIS berhasil diajukan ke antrean kurasi Admin Guru (Gate Moderasi).'
          : 'Draf artikel OSIS disimpan.'
      );
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menyimpan artikel mading.', true);
    }
  };

  return (
    <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-6 space-y-4">
      <div>
        <h2 className="font-heading font-bold text-lg text-ocean">
          Tulis Draf Mading OSIS / Karya Siswa
        </h2>
        <p className="text-xs text-slate-500">
          Pengurus OSIS menulis draf dan mengajukan ke Guru. Tombol publikasi langsung dikunci di sisi server.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <input
          type="text"
          placeholder="Judul artikel / karya mading *"
          value={mTitle}
          onChange={(e) => setMTitle(e.target.value)}
          className="sm:col-span-2 px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
        />
        <select
          value={mCategory}
          onChange={(e) => setMCategory(e.target.value as MadingCategory)}
          className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
        >
          <option value="Kegiatan">Kegiatan</option>
          <option value="Prestasi">Prestasi</option>
          <option value="Literasi">Literasi</option>
          <option value="Opini">Opini</option>
          <option value="Karya Sastra">Karya Sastra</option>
          <option value="Poster Digital">Poster Digital</option>
        </select>
        <select
          value={mPhoto}
          onChange={(e) => setMPhoto(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
        >
          <option value="/src/assets/images/scouts_activities_1796560913008.jpg">
            Foto Pramuka &amp; OSIS
          </option>
          <option value="/src/assets/images/classroom_learning_1796560910012.jpg">
            Foto Pembelajaran Kelas
          </option>
          <option value="/src/assets/images/library_kubuku_1796560916997.jpg">
            Foto Literasi Perpustakaan Digital (SIBI)
          </option>
          <option value="/src/assets/images/hero_smpn8_campus_1796560908416.jpg">
            Foto Halaman Sekolah
          </option>
        </select>
        <input
          type="text"
          placeholder="Nama penulis siswa *"
          value={mAuthor}
          onChange={(e) => setMAuthor(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
        />
        <input
          type="text"
          placeholder="Kelas / Seksi OSIS"
          value={mClass}
          onChange={(e) => setMClass(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
        />
        <textarea
          rows={4}
          placeholder="Tulis isi artikel, liputan, atau karya puisi siswa *"
          value={mBody}
          onChange={(e) => setMBody(e.target.value)}
          className="sm:col-span-2 px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => handleCreateMading(false)}
          className="px-4 py-2.5 rounded-lg border border-slate-300 text-ocean text-xs sm:text-sm font-semibold hover:bg-slate-50 cursor-pointer"
        >
          Simpan sebagai Draf
        </button>
        <button
          type="button"
          onClick={() => handleCreateMading(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-bantan hover:bg-ocean text-white font-heading font-bold text-xs sm:text-sm cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span>Ajukan ke Gate Admin Guru</span>
        </button>
      </div>
    </div>
  );
};
