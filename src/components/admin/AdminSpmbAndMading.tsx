import React, { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  FileSpreadsheet,
  Loader2,
  Printer,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import type {
  MadingArticle,
  MadingCategory,
  SiteSettings,
  SpmbPathway,
  SpmbRegistration,
  SpmbStatus,
  StaffRole,
} from '../../types';
import { apiDownloadBlob, apiRequest, ApiError } from '../../lib/api';
import {
  evaluateSpmbCompleteness,
  filterSpmbRegistrations,
} from '../../lib/schoolLogic';

interface AdminSpmbAndMadingProps {
  mode: 'spmb' | 'mading';
  token: string;
  userRoles: StaffRole[];
  settings?: SiteSettings;
  spmbRegistrations: SpmbRegistration[];
  madingArticles: MadingArticle[];
  onRefresh: () => Promise<void>;
}

export const AdminSpmbAndMading: React.FC<AdminSpmbAndMadingProps> = ({
  mode,
  token,
  userRoles,
  settings,
  spmbRegistrations,
  madingArticles,
  onRefresh,
}) => {
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // SPMB filters, inspector modal & review notes
  const [spmbSearch, setSpmbSearch] = useState('');
  const [spmbFilter, setSpmbFilter] = useState<'ALL' | SpmbStatus>('ALL');
  const [spmbPathwayFilter, setSpmbPathwayFilter] = useState<'ALL' | SpmbPathway>('ALL');
  const [spmbCompFilter, setSpmbCompFilter] = useState<'ALL' | 'COMPLETE' | 'INCOMPLETE'>('ALL');
  const [spmbNotes, setSpmbNotes] = useState<Record<string, string>>({});
  const [inspectingId, setInspectingId] = useState<string | null>(null);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Mading OSIS authoring form
  const [mTitle, setMTitle] = useState('');
  const [mCategory, setMCategory] = useState<MadingCategory>('Kegiatan');
  const [mAuthor, setMAuthor] = useState('');
  const [mClass, setMClass] = useState('IX-A (Pengurus OSIS)');
  const [mBody, setMBody] = useState('');
  const [mPhoto, setMPhoto] = useState('/src/assets/images/scouts_activities_1796560913008.jpg');
  const [revisionInputs, setRevisionInputs] = useState<Record<string, string>>({});

  const isGateKeeper =
    userRoles.includes('SUPER_ADMIN') ||
    userRoles.includes('ADMIN_GURU') ||
    userRoles.includes('KEPALA_SEKOLAH');

  const notify = (msg: string, isErr = false) => {
    if (isErr) {
      setErrorMsg(msg);
      setStatusMsg('');
    } else {
      setStatusMsg(msg);
      setErrorMsg('');
    }
  };

  // Precompute completeness for every SPMB applicant
  const spmbWithMeta = useMemo(
    () =>
      spmbRegistrations.map((reg) => ({
        reg,
        comp: evaluateSpmbCompleteness(reg.documents),
      })),
    [spmbRegistrations]
  );

  const spmbSummary = useMemo(() => {
    let complete = 0;
    let incomplete = 0;
    let pending = 0;
    let approved = 0;
    for (const item of spmbWithMeta) {
      if (item.comp.isComplete) complete++;
      else incomplete++;
      if (item.reg.status === 'MENUNGGU_VERIFIKASI') pending++;
      if (item.reg.status === 'DISETUJUI') approved++;
    }
    return {
      total: spmbWithMeta.length,
      complete,
      incomplete,
      pending,
      approved,
    };
  }, [spmbWithMeta]);

  const filteredSpmb = useMemo(
    () =>
      filterSpmbRegistrations(spmbRegistrations, {
        search: spmbSearch,
        status: spmbFilter,
        pathway: spmbPathwayFilter,
        completeness: spmbCompFilter,
      }),
    [spmbRegistrations, spmbSearch, spmbFilter, spmbPathwayFilter, spmbCompFilter]
  );

  const inspectingItem = useMemo(
    () => spmbWithMeta.find((item) => item.reg.id === inspectingId) || null,
    [spmbWithMeta, inspectingId]
  );

  const handleSpmbDecision = async (id: string, status: SpmbStatus) => {
    try {
      await apiRequest(`/api/admin/spmb/${id}/status`, {
        method: 'PATCH',
        token,
        body: {
          status,
          reviewNote:
            spmbNotes[id] ||
            (status === 'DISETUJUI'
              ? 'Berkas persyaratan telah diverifikasi lengkap oleh panitia SPMB.'
              : ''),
        },
      });
      await onRefresh();
      notify(`Status pendaftar diperbarui menjadi ${status.replace('_', ' ')}.`);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal memperbarui status SPMB.', true);
    }
  };

  const handleExportSpmbExcel = async () => {
    if (filteredSpmb.length === 0 || exportingExcel) return;
    setExportingExcel(true);
    try {
      const params = new URLSearchParams();
      if (spmbSearch.trim()) params.set('q', spmbSearch.trim());
      if (spmbFilter !== 'ALL') params.set('status', spmbFilter);
      if (spmbPathwayFilter !== 'ALL') params.set('pathway', spmbPathwayFilter);
      if (spmbCompFilter !== 'ALL') params.set('completeness', spmbCompFilter);

      const queryStr = params.toString();
      const url = `/api/admin/spmb/export-xlsx${queryStr ? `?${queryStr}` : ''}`;
      const { blob, fileName } = await apiDownloadBlob(url, token);

      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = fileName || 'Rekap_SPMB_Dapodik_SMPN8_Bantan.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);

      notify(
        `Berhasil mengunduh ${filteredSpmb.length} data pendaftar SPMB siap Dapodik (${a.download}).`
      );
      await onRefresh();
    } catch (err) {
      notify(
        err instanceof ApiError ? err.message : 'Gagal mengekspor data SPMB ke Excel (.xlsx).',
        true
      );
    } finally {
      setExportingExcel(false);
    }
  };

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
      notify(
        submitForReview
          ? 'Artikel OSIS berhasil diajukan ke antrean kurasi Admin Guru (Gate Moderasi).'
          : 'Draf artikel OSIS disimpan.'
      );
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Gagal menyimpan artikel mading.', true);
    }
  };

  const handleMadingTransition = async (
    articleId: string,
    targetStatus: MadingArticle['status']
  ) => {
    try {
      await apiRequest(`/api/admin/mading/${articleId}/transition`, {
        method: 'POST',
        token,
        body: {
          targetStatus,
          revisionNote: revisionInputs[articleId] || undefined,
        },
      });
      await onRefresh();
      notify(`Status artikel mading berhasil diubah menjadi ${targetStatus}.`);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Transisi status mading ditolak.', true);
    }
  };

  const pendingQueue = madingArticles.filter((m) => m.status === 'PENDING_REVIEW');

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-leaf font-medium flex items-center justify-between gap-3 no-print"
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
          className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-crimson font-medium flex items-center justify-between gap-3 no-print"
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

      {mode === 'spmb' ? (
        <div className="space-y-5">
          {/* Summary Strip Kelengkapan SPMB */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 no-print">
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <div className="text-xs text-slate-500">Total Pendaftar</div>
              <div className="font-mono text-2xl font-bold text-ocean mt-1 tabular-nums">
                {spmbSummary.total}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {spmbSummary.approved} Disetujui panitia
              </div>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <div className="text-xs text-slate-500">Berkas Wajib Lengkap (3/3)</div>
              <div className="font-mono text-2xl font-bold text-leaf mt-1 tabular-nums">
                {spmbSummary.complete}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">KK, Akta & SKL terlampir</div>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <div className="text-xs text-slate-500">Berkas Belum Lengkap</div>
              <div
                className={`font-mono text-2xl font-bold mt-1 tabular-nums ${
                  spmbSummary.incomplete > 0 ? 'text-crimson' : 'text-leaf'
                }`}
              >
                {spmbSummary.incomplete}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Perlu pengecekan / revisi</div>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-4">
              <div className="text-xs text-slate-500">Menunggu Verifikasi</div>
              <div className="font-mono text-2xl font-bold text-amber-700 mt-1 tabular-nums">
                {spmbSummary.pending}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Antrean panitia aktif</div>
            </div>
          </div>

          {/* Search, Filter & Export Toolbar */}
          <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3 no-print">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  aria-label="Cari pendaftar SPMB"
                  placeholder="Cari No. Reg, nama, NISN, SD..."
                  value={spmbSearch}
                  onChange={(e) => setSpmbSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-bantan"
                />
              </div>
              <select
                aria-label="Filter status verifikasi SPMB"
                value={spmbFilter}
                onChange={(e) => setSpmbFilter(e.target.value as 'ALL' | SpmbStatus)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white"
              >
                <option value="ALL">Semua Status</option>
                <option value="MENUNGGU_VERIFIKASI">Menunggu Verifikasi</option>
                <option value="DISETUJUI">Disetujui</option>
                <option value="REVISI_BERKAS">Perlu Revisi</option>
              </select>
              <select
                aria-label="Filter kelengkapan berkas SPMB"
                value={spmbCompFilter}
                onChange={(e) =>
                  setSpmbCompFilter(e.target.value as 'ALL' | 'COMPLETE' | 'INCOMPLETE')
                }
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white"
              >
                <option value="ALL">Semua Kelengkapan</option>
                <option value="COMPLETE">Berkas Lengkap (3/3)</option>
                <option value="INCOMPLETE">Berkas Belum Lengkap</option>
              </select>
              <select
                aria-label="Filter jalur SPMB"
                value={spmbPathwayFilter}
                onChange={(e) => setSpmbPathwayFilter(e.target.value as 'ALL' | SpmbPathway)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white"
              >
                <option value="ALL">Semua Jalur</option>
                <option value="Zonasi">Zonasi</option>
                <option value="Afirmasi">Afirmasi</option>
                <option value="Prestasi">Prestasi</option>
                <option value="Perpindahan Orang Tua">Perpindahan Orang Tua</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportSpmbExcel}
              disabled={exportingExcel || filteredSpmb.length === 0}
              title={
                filteredSpmb.length === 0
                  ? 'Tidak ada data pendaftar yang cocok dengan filter aktif'
                  : `Unduh ${filteredSpmb.length} data pendaftar sesuai filter aktif ke Excel (.xlsx)`
              }
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-leaf hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {exportingExcel ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <FileSpreadsheet className="w-4 h-4 shrink-0" />
              )}
              <span className="tabular-nums">
                {exportingExcel
                  ? 'Menyiapkan Excel...'
                  : `Ekspor Excel Dapodik (${filteredSpmb.length})`}
              </span>
            </button>
          </div>

          {/* Structured SPMB Verification Table */}
          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden no-print">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <h2 className="font-heading font-bold text-sm sm:text-base text-ocean">
                Tabel Pendaftar & Kelengkapan Berkas SPMB ({filteredSpmb.length} dari{' '}
                {spmbRegistrations.length})
              </h2>
              <span className="text-xs text-slate-500">
                Klik Periksa Berkas untuk melihat checklist & verifikasi
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-3.5">No. Registrasi</th>
                    <th className="py-2.5 px-3.5">Calon Siswa & NISN</th>
                    <th className="py-2.5 px-3.5">Asal SD/MI</th>
                    <th className="py-2.5 px-3.5">Jalur</th>
                    <th className="py-2.5 px-3.5">Kelengkapan Berkas</th>
                    <th className="py-2.5 px-3.5">Status</th>
                    <th className="py-2.5 px-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSpmb.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        Tidak ada data pendaftar SPMB yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    filteredSpmb.map(({ reg, comp }) => (
                      <tr key={reg.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3.5 font-mono text-xs font-semibold text-bantan tabular-nums whitespace-nowrap">
                          {reg.registrationNumber}
                        </td>
                        <td className="py-2.5 px-3.5">
                          <div className="font-semibold text-ocean">{reg.studentName}</div>
                          <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                            NISN {reg.nisn}
                            {reg.nik ? ` · NIK ${reg.nik}` : ''}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {reg.motherName ? `Ibu: ${reg.motherName}` : reg.parentName}
                          </div>
                        </td>
                        <td className="py-2.5 px-3.5 text-slate-700">{reg.originSchool}</td>
                        <td className="py-2.5 px-3.5 font-medium text-ocean whitespace-nowrap">
                          {reg.pathway}
                        </td>
                        <td className="py-2.5 px-3.5">
                          {comp.isComplete ? (
                            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-leaf">
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              <span className="font-mono tabular-nums">
                                Lengkap ({comp.requiredAttached}/{comp.requiredTotal})
                              </span>
                            </div>
                          ) : (
                            <div className="space-y-0.5">
                              <div className="inline-flex items-center gap-1 text-xs font-semibold text-crimson">
                                <XCircle className="w-3.5 h-3.5 shrink-0" />
                                <span className="font-mono tabular-nums">
                                  Kurang ({comp.requiredAttached}/{comp.requiredTotal})
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Belum ada: {comp.missingRequiredLabels.join(', ')}
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                          <span
                            className={`text-xs font-bold ${
                              reg.status === 'DISETUJUI'
                                ? 'text-leaf'
                                : reg.status === 'REVISI_BERKAS'
                                  ? 'text-crimson'
                                  : 'text-amber-700'
                            }`}
                          >
                            {reg.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setInspectingId(reg.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-bantan hover:bg-ocean text-white text-xs font-bold cursor-pointer"
                          >
                            <FileSearch className="w-3.5 h-3.5" />
                            <span>Periksa Berkas</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Modal Inspeksi Kelengkapan & Verifikasi Berkas SPMB */}
          {inspectingItem && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Pemeriksaan berkas ${inspectingItem.reg.studentName}`}
              onClick={() => setInspectingId(null)}
              className="fixed inset-0 z-50 bg-ocean/75 backdrop-blur-xs flex items-center justify-center p-4 print:static print:bg-white print:p-0"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="max-w-3xl w-full max-h-[92vh] overflow-y-auto rounded-2xl bg-white shadow-2xl print:max-h-none print:shadow-none print:rounded-none"
              >
                {/* Modal Header */}
                <div className="px-6 py-4 bg-ocean text-white flex items-center justify-between gap-4 no-print">
                  <div className="flex items-center gap-2.5">
                    <ClipboardCheck className="w-5 h-5 text-gold shrink-0" />
                    <div>
                      <h3 className="font-heading font-bold text-base">
                        Pemeriksaan Kelengkapan Berkas SPMB
                      </h3>
                      <div className="text-xs text-blue-200 font-mono tabular-nums">
                        {inspectingItem.reg.registrationNumber} · Jalur {inspectingItem.reg.pathway}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectingId(null)}
                    aria-label="Tutup modal pemeriksaan berkas"
                    className="p-1.5 rounded-lg hover:bg-white/15 text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Print-Only Kop Surat Header */}
                <div className="hidden print:flex items-center justify-between border-b-2 border-ocean pb-4 mb-4">
                  <div className="flex items-center gap-3">
                    <img
                      src="/assets/aistudio/image_1eeadee5.png"
                      alt="Logo SMPN 8 Bantan"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 object-contain"
                    />
                    <div>
                      <div className="text-[11px] font-bold uppercase text-slate-600">
                        Pemerintah Kabupaten Bengkalis · Dinas Pendidikan
                      </div>
                      <div className="font-heading font-extrabold text-lg text-ocean">
                        {settings?.schoolName || 'SMPN 8 Bantan'}
                      </div>
                      <div className="text-xs text-slate-600">
                        NPSN {settings?.npsn || '10496657'} · {settings?.address || 'Desa Muntai, Kec. Bantan'}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500">Bukti Verifikasi SPMB</div>
                    <div className="font-mono font-bold text-base text-bantan">
                      {inspectingItem.reg.registrationNumber}
                    </div>
                  </div>
                </div>

                <div className="p-6 space-y-5 print:p-0">
                  {/* Biodata Lengkap Standar Dapodik (F-PD) */}
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 sm:p-5 space-y-4 text-xs sm:text-sm">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                      <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-ocean">
                        Data Identitas Calon Peserta Didik (Standar Dapodik F-PD)
                      </h4>
                      <span className="font-mono text-[11px] font-semibold text-bantan">
                        Jalur {inspectingItem.reg.pathway}
                      </span>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      <div>
                        <div className="text-[11px] text-slate-500">Nama Lengkap</div>
                        <div className="font-bold text-ocean">{inspectingItem.reg.studentName}</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">NISN / Jenis Kelamin</div>
                        <div className="font-mono font-semibold text-ocean tabular-nums">
                          {inspectingItem.reg.nisn} ({inspectingItem.reg.gender === 'L' ? 'Laki-laki' : 'Perempuan'})
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Tempat, Tanggal Lahir</div>
                        <div className="font-medium text-ocean">
                          {inspectingItem.reg.birthPlace
                            ? `${inspectingItem.reg.birthPlace}, ${inspectingItem.reg.birthDate}`
                            : inspectingItem.reg.birthDate}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">NIK Siswa (16 Digit)</div>
                        <div className="font-mono font-semibold text-ocean tabular-nums">
                          {inspectingItem.reg.nik || '—'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Nomor Kartu Keluarga (KK)</div>
                        <div className="font-mono font-semibold text-ocean tabular-nums">
                          {inspectingItem.reg.kkNumber || '—'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Agama · Anak ke / Saudara</div>
                        <div className="font-medium text-ocean">
                          {inspectingItem.reg.religion || '—'}
                          {inspectingItem.reg.birthOrder ? ` · Anak ke-${inspectingItem.reg.birthOrder}` : ''}
                          {inspectingItem.reg.siblingsCount !== undefined
                            ? ` (${inspectingItem.reg.siblingsCount} sdr)`
                            : ''}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Asal Sekolah (SD/MI) &amp; NPSN</div>
                        <div className="font-semibold text-ocean">
                          {inspectingItem.reg.originSchool}
                          {inspectingItem.reg.originSchoolNpsn ? (
                            <span className="block font-mono text-[11px] font-normal text-slate-500">
                              NPSN {inspectingItem.reg.originSchoolNpsn}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Tempat Tinggal &amp; Transportasi</div>
                        <div className="font-medium text-ocean">
                          {inspectingItem.reg.residenceType || '—'}
                          {inspectingItem.reg.transportMode
                            ? ` · ${inspectingItem.reg.transportMode}`
                            : ''}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Data Periodik (TB/BB · Jarak)</div>
                        <div className="font-mono text-xs text-ocean tabular-nums">
                          {inspectingItem.reg.heightCm ? `${inspectingItem.reg.heightCm} cm` : '—'} /{' '}
                          {inspectingItem.reg.weightKg ? `${inspectingItem.reg.weightKg} kg` : '—'}
                          {inspectingItem.reg.distanceToSchoolKm !== undefined
                            ? ` · ${inspectingItem.reg.distanceToSchoolKm} km`
                            : ''}
                          {inspectingItem.reg.travelTimeMinutes
                            ? ` (${inspectingItem.reg.travelTimeMinutes} mnt)`
                            : ''}
                        </div>
                      </div>
                      <div className="sm:col-span-2 lg:col-span-3">
                        <div className="text-[11px] text-slate-500">Alamat Lengkap Sesuai KK</div>
                        <div className="text-slate-700 font-medium">
                          {inspectingItem.reg.address}
                          {inspectingItem.reg.rt || inspectingItem.reg.rw
                            ? `, RT ${inspectingItem.reg.rt || '—'} / RW ${inspectingItem.reg.rw || '—'}`
                            : ''}
                          {inspectingItem.reg.village ? `, ${inspectingItem.reg.village}` : ''}
                          {inspectingItem.reg.district ? `, Kec. ${inspectingItem.reg.district}` : ''}
                          {inspectingItem.reg.postalCode ? ` ${inspectingItem.reg.postalCode}` : ''}
                        </div>
                      </div>
                      {(inspectingItem.reg.birthCertRegNo || inspectingItem.reg.kpsPkhKipNumber) && (
                        <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600">
                          {inspectingItem.reg.birthCertRegNo && (
                            <span>
                              No. Reg Akta:{' '}
                              <strong className="font-mono text-ocean">{inspectingItem.reg.birthCertRegNo}</strong>
                            </span>
                          )}
                          {inspectingItem.reg.kpsPkhKipNumber && (
                            <span>
                              No. KIP/PKH/KKS:{' '}
                              <strong className="font-mono text-ocean">{inspectingItem.reg.kpsPkhKipNumber}</strong>
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3.5 pt-3 border-t border-slate-200">
                      <div className="space-y-0.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Ayah Kandung
                        </div>
                        <div className="font-semibold text-ocean">
                          {inspectingItem.reg.fatherName || inspectingItem.reg.parentName}
                          {inspectingItem.reg.fatherBirthYear
                            ? ` (Lahir ${inspectingItem.reg.fatherBirthYear})`
                            : ''}
                        </div>
                        {inspectingItem.reg.fatherNik && (
                          <div className="font-mono text-[11px] text-slate-600 tabular-nums">
                            NIK: {inspectingItem.reg.fatherNik}
                          </div>
                        )}
                        <div className="text-xs text-slate-600">
                          {[
                            inspectingItem.reg.fatherEducation,
                            inspectingItem.reg.fatherOccupation,
                            inspectingItem.reg.fatherIncome,
                          ]
                            .filter(Boolean)
                            .join(' · ') || '—'}
                        </div>
                      </div>

                      <div className="space-y-0.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-bantan">
                          Ibu Kandung (Kunci VervalPD)
                        </div>
                        <div className="font-semibold text-ocean">
                          {inspectingItem.reg.motherName || '—'}
                          {inspectingItem.reg.motherBirthYear
                            ? ` (Lahir ${inspectingItem.reg.motherBirthYear})`
                            : ''}
                        </div>
                        {inspectingItem.reg.motherNik && (
                          <div className="font-mono text-[11px] text-slate-600 tabular-nums">
                            NIK: {inspectingItem.reg.motherNik}
                          </div>
                        )}
                        <div className="text-xs text-slate-600">
                          {[
                            inspectingItem.reg.motherEducation,
                            inspectingItem.reg.motherOccupation,
                            inspectingItem.reg.motherIncome,
                          ]
                            .filter(Boolean)
                            .join(' · ') || '—'}
                        </div>
                      </div>

                      <div className="sm:col-span-2 pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="text-slate-500">No. HP / WhatsApp Aktif: </span>
                          <strong className="font-mono text-ocean tabular-nums">
                            {inspectingItem.reg.parentPhone}
                          </strong>
                        </div>
                        {inspectingItem.reg.guardianName && (
                          <div>
                            <span className="text-slate-500">Wali: </span>
                            <strong className="text-ocean">{inspectingItem.reg.guardianName}</strong>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Checklist Kelengkapan Dokumen */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-heading font-bold text-sm text-ocean">
                        Checklist Kelengkapan Berkas Persyaratan
                      </h4>
                      <span
                        className={`text-xs font-mono font-bold tabular-nums ${
                          inspectingItem.comp.isComplete ? 'text-leaf' : 'text-crimson'
                        }`}
                      >
                        {inspectingItem.comp.requiredAttached}/{inspectingItem.comp.requiredTotal} Berkas Wajib ({inspectingItem.comp.percentage}%)
                      </span>
                    </div>

                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                            <th className="py-2.5 px-3.5">Jenis Berkas</th>
                            <th className="py-2.5 px-3.5">Sifat</th>
                            <th className="py-2.5 px-3.5">Status</th>
                            <th className="py-2.5 px-3.5">Detail Lampiran</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {inspectingItem.comp.items.map((slot) => (
                            <tr key={slot.kind}>
                              <td className="py-2.5 px-3.5 font-semibold text-ocean">{slot.label}</td>
                              <td className="py-2.5 px-3.5 text-slate-600">
                                {slot.required ? 'Wajib' : 'Opsional'}
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap">
                                {slot.attached ? (
                                  <span className="inline-flex items-center gap-1.5 font-bold text-leaf whitespace-nowrap">
                                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                                    <span>Terlampir</span>
                                  </span>
                                ) : (
                                  <span
                                    className={`inline-flex items-center gap-1.5 font-bold whitespace-nowrap ${
                                      slot.required ? 'text-crimson' : 'text-slate-400'
                                    }`}
                                  >
                                    <XCircle className="w-4 h-4 shrink-0" />
                                    <span>Belum Ada</span>
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3.5">
                                {slot.doc ? (
                                  <div className="space-y-1.5">
                                    <div className="font-mono text-slate-700 tabular-nums">
                                      {slot.doc.fileName} (
                                      {Math.max(1, Math.round(slot.doc.sizeBytes / 1024))} KB ·{' '}
                                      {slot.doc.mimeType})
                                    </div>
                                    {slot.doc.previewDataUrl && (
                                      <img
                                        src={slot.doc.previewDataUrl}
                                        alt={`Pratinjau ${slot.label}`}
                                        className="max-h-28 rounded-lg border border-slate-200 object-contain bg-slate-50"
                                      />
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-slate-400">—</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Catatan & Keputusan Verifikasi (No-Print) */}
                  <div className="space-y-3 pt-2 border-t border-slate-200 no-print">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="spmb-inspector-note"
                        className="text-xs font-bold text-ocean"
                      >
                        Catatan Verifikasi / Pesan untuk Orang Tua
                      </label>
                      {!inspectingItem.comp.isComplete && (
                        <button
                          type="button"
                          onClick={() =>
                            setSpmbNotes({
                              ...spmbNotes,
                              [inspectingItem.reg.id]: `Mohon melengkapi berkas wajib yang belum terlampir: ${inspectingItem.comp.missingRequiredLabels.join(', ')}.`,
                            })
                          }
                          className="text-xs font-semibold text-bantan hover:underline cursor-pointer"
                        >
                          Isi Otomatis Catatan Kekurangan
                        </button>
                      )}
                    </div>
                    <textarea
                      id="spmb-inspector-note"
                      rows={2}
                      placeholder="Tulis catatan verifikasi atau alasan permintaan revisi berkas..."
                      value={spmbNotes[inspectingItem.reg.id] ?? inspectingItem.reg.reviewNote}
                      onChange={(e) =>
                        setSpmbNotes({
                          ...spmbNotes,
                          [inspectingItem.reg.id]: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-bantan"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 hover:border-ocean text-ocean text-xs font-bold cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                        <span>Cetak Kartu Bukti</span>
                      </button>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleSpmbDecision(inspectingItem.reg.id, 'REVISI_BERKAS')
                          }
                          className="px-4 py-2 rounded-lg border border-crimson text-crimson hover:bg-red-50 text-xs font-bold cursor-pointer"
                        >
                          Minta Revisi Berkas
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSpmbDecision(inspectingItem.reg.id, 'DISETUJUI')}
                          className="px-4 py-2 rounded-lg bg-leaf hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                        >
                          Setujui Berkas
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Mode: Mading OSIS & Approval Gate Admin Guru */
        <div className="space-y-6">
          {/* Gate Moderasi Khusus Admin Guru */}
          {isGateKeeper && (
            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-heading font-bold text-lg text-ocean">
                    Antrean Gate Moderasi Admin Guru ({pendingQueue.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Artikel OSIS hanya dapat tayang ke publik setelah disetujui oleh Pembina OSIS / Admin Guru.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-leaf">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Gate Aktif</span>
                </span>
              </div>

              {pendingQueue.length === 0 ? (
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-5 text-sm text-slate-600 text-center">
                  Seluruh pengajuan artikel OSIS sudah dikurasi. Tidak ada antrean tertunda.
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingQueue.map((art) => (
                    <div key={art.id} className="rounded-xl border border-amber-200 bg-amber-50/40 p-5 space-y-3">
                      <div className="text-xs font-semibold text-amber-800">
                        MENUNGGU KURASI GURU · {art.category} · Penulis: {art.authorStudentName} ({art.authorClass})
                      </div>
                      <h3 className="font-heading font-bold text-base text-ocean">{art.title}</h3>
                      <p className="text-sm text-slate-700 whitespace-pre-line">{art.body}</p>
                      <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                        <input
                          type="text"
                          aria-label={`Catatan kurasi untuk ${art.title}`}
                          placeholder="Catatan persetujuan atau revisi (wajib min. 5 karakter bila revisi)..."
                          value={revisionInputs[art.id] || ''}
                          onChange={(e) =>
                            setRevisionInputs({ ...revisionInputs, [art.id]: e.target.value })
                          }
                          className="flex-1 px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => handleMadingTransition(art.id, 'PUBLISHED')}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-leaf hover:bg-emerald-800 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Setujui & Tayangkan</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMadingTransition(art.id, 'REVISION_NEEDED')}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-crimson text-crimson hover:bg-red-50 text-xs font-bold whitespace-nowrap cursor-pointer"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Kembalikan Revisi</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Portal Tulis Draf OSIS */}
          <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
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
                <option value="/src/assets/images/scouts_activities_1796560913008.jpg">Foto Pramuka & OSIS</option>
                <option value="/src/assets/images/classroom_learning_1796560910012.jpg">Foto Pembelajaran Kelas</option>
                <option value="/src/assets/images/library_kubuku_1796560916997.jpg">Foto Literasi Kubuku</option>
                <option value="/src/assets/images/hero_smpn8_campus_1796560908416.jpg">Foto Halaman Sekolah</option>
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

          {/* Daftar Seluruh Artikel Mading */}
          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-200">
              <h3 className="font-heading font-bold text-base text-ocean">
                Semua Artikel Mading OSIS ({madingArticles.length})
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {madingArticles.map((art) => (
                <div key={art.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500">
                      <span
                        className={`font-bold ${
                          art.status === 'PUBLISHED'
                            ? 'text-leaf'
                            : art.status === 'PENDING_REVIEW'
                              ? 'text-amber-700'
                              : art.status === 'REVISION_NEEDED'
                                ? 'text-crimson'
                                : 'text-slate-600'
                        }`}
                      >
                        {art.status}
                      </span>
                      {' · '}
                      <span>{art.category}</span>
                      {' · '}
                      <span>{art.authorStudentName}</span>
                    </div>
                    <div className="font-heading font-bold text-sm text-ocean mt-0.5">{art.title}</div>
                    {art.revisionNote && (
                      <div className="text-xs text-crimson mt-1">Catatan revisi: {art.revisionNote}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {(art.status === 'DRAFT' || art.status === 'REVISION_NEEDED') && (
                      <button
                        type="button"
                        onClick={() => handleMadingTransition(art.id, 'PENDING_REVIEW')}
                        className="px-3 py-1.5 rounded-lg bg-bantan text-white text-xs font-semibold cursor-pointer"
                      >
                        Ajukan ke Guru
                      </button>
                    )}
                    {isGateKeeper && art.status === 'PUBLISHED' && (
                      <button
                        type="button"
                        onClick={() => handleMadingTransition(art.id, 'ARCHIVED')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 hover:text-ocean text-xs font-semibold cursor-pointer"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        <span>Arsipkan</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
