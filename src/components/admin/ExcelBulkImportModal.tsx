import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import type {
  BulkImportCommitResponse,
  BulkImportEntity,
  BulkImportMode,
  BulkImportPreviewResponse,
} from '../../types';
import { apiDownloadBlob, apiRequest, ApiError } from '../../lib/api';

interface ExcelBulkImportModalProps {
  open: boolean;
  entity: BulkImportEntity;
  token: string;
  onClose: () => void;
  onImported: (result: BulkImportCommitResponse) => Promise<void> | void;
}

const ENTITY_UI_META: Record<
  BulkImportEntity,
  {
    title: string;
    subtitle: string;
    upsertHint: string;
    supportsUpsertToggle: boolean;
  }
> = {
  students: {
    title: 'Impor Excel Data Induk Siswa',
    subtitle: 'Unggah daftar siswa beserta rombel dalam format .xlsx tanpa input satu per satu.',
    upsertHint: 'Cocokkan berdasarkan NISN (memperbarui data siswa lama & menambah siswa baru).',
    supportsUpsertToggle: true,
  },
  grades: {
    title: 'Impor Excel Data Nilai Siswa',
    subtitle: 'Unggah nilai formatif & sumatif massal; nilai akhir serta predikat dihitung otomatis.',
    upsertHint: 'Cocokkan berdasarkan NISN + Mata Pelajaran + Semester.',
    supportsUpsertToggle: true,
  },
  violations: {
    title: 'Impor Excel Pelanggaran & Pembinaan BK',
    subtitle: 'Catat poin pelanggaran (+) maupun reduksi pembinaan (-) banyak siswa sekaligus.',
    upsertHint: 'Menambahkan catatan riwayat baru sekaligus mencegah duplikasi identik di tanggal sama.',
    supportsUpsertToggle: false,
  },
  schedules: {
    title: 'Impor Excel Jadwal Pelajaran',
    subtitle: 'Perbarui jadwal pelajaran seluruh rombel di awal semester dari satu berkas Excel.',
    upsertHint: 'Cocokkan berdasarkan Kelas + Hari + Jam Pelajaran.',
    supportsUpsertToggle: true,
  },
  teachers: {
    title: 'Impor Excel Direktori Guru & Staf',
    subtitle: 'Mutakhirkan daftar guru, jabatan, mapel, dan NIP dalam jumlah banyak.',
    upsertHint: 'Cocokkan berdasarkan NIP (jika diisi) atau Nama Lengkap.',
    supportsUpsertToggle: true,
  },
  finance: {
    title: 'Impor Excel Transaksi Keuangan BOS & Kas',
    subtitle: 'Impor pembukuan pemasukan & pengeluaran kas/BOS dari rekap RKAS.',
    upsertHint: 'Cocokkan berdasarkan Kode Bukti / Kuitansi (jika diisi).',
    supportsUpsertToggle: true,
  },
};

const MAX_CLIENT_XLSX_BYTES = 5 * 1024 * 1024;

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca berkas dari perangkat.'));
    reader.readAsDataURL(file);
  });
}

export const ExcelBulkImportModal: React.FC<ExcelBulkImportModalProps> = ({
  open,
  entity,
  token,
  onClose,
  onImported,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [mode, setMode] = useState<BulkImportMode>('upsert');
  const [fileName, setFileName] = useState('');
  const [fileBase64, setFileBase64] = useState('');
  const [downloadingTpl, setDownloadingTpl] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [commitLoading, setCommitLoading] = useState(false);
  const [preview, setPreview] = useState<BulkImportPreviewResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'VALID' | 'ERROR'>('ALL');

  const meta = ENTITY_UI_META[entity];

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !commitLoading) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, commitLoading, onClose]);

  // Reset state cleanly whenever modal opens or entity switches
  useEffect(() => {
    if (open) {
      setMode('upsert');
      setFileName('');
      setFileBase64('');
      setPreview(null);
      setErrorMsg('');
      setStatusFilter('ALL');
    }
  }, [open, entity]);

  if (!open) return null;

  const runPreview = async (base64Payload: string, targetMode: BulkImportMode) => {
    setPreviewLoading(true);
    setErrorMsg('');
    try {
      const res = await apiRequest<BulkImportPreviewResponse>(
        `/api/admin/import/${entity}/preview`,
        {
          method: 'POST',
          token,
          body: {
            mode: targetMode,
            dataBase64: base64Payload,
          },
        }
      );
      setPreview(res);
    } catch (err) {
      setPreview(null);
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : 'Gagal memeriksa berkas Excel (.xlsx). Pastikan format sesuai template.'
      );
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    if (downloadingTpl) return;
    setDownloadingTpl(true);
    setErrorMsg('');
    try {
      const { blob, fileName: serverFileName } = await apiDownloadBlob(
        `/api/admin/import/${entity}/template`,
        token
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = serverFileName || `Template_Import_${entity}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : 'Gagal mengunduh template Excel (.xlsx).'
      );
    } finally {
      setDownloadingTpl(false);
    }
  };

  const handleFileChange = async (file: File | null) => {
    setErrorMsg('');
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      setErrorMsg('Mohon unggah berkas Excel modern berformat .xlsx (bukan .xls lama atau .csv).');
      return;
    }
    if (file.size > MAX_CLIENT_XLSX_BYTES) {
      setErrorMsg('Ukuran berkas Excel melebihi batas maksimal 5 MB.');
      return;
    }
    try {
      const base64 = await readFileAsBase64(file);
      setFileName(file.name);
      setFileBase64(base64);
      setStatusFilter('ALL');
      await runPreview(base64, mode);
    } catch {
      setErrorMsg('Gagal membaca berkas Excel dari perangkat Anda.');
    }
  };

  const handleModeChange = async (nextMode: BulkImportMode) => {
    setMode(nextMode);
    if (fileBase64) {
      await runPreview(fileBase64, nextMode);
    }
  };

  const handleCommit = async () => {
    if (!fileBase64 || !preview || preview.summary.validCount === 0 || commitLoading) return;
    setCommitLoading(true);
    setErrorMsg('');
    try {
      const result = await apiRequest<BulkImportCommitResponse>(
        `/api/admin/import/${entity}/commit`,
        {
          method: 'POST',
          token,
          body: {
            mode,
            dataBase64: fileBase64,
          },
        }
      );
      await onImported(result);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : 'Gagal menyimpan data impor Excel.'
      );
    } finally {
      setCommitLoading(false);
    }
  };

  const visibleRows = preview
    ? preview.rows.filter((r) => {
        if (statusFilter === 'VALID') return r.status === 'INSERT' || r.status === 'UPDATE';
        if (statusFilter === 'ERROR') return r.status === 'ERROR' || r.status === 'SKIP';
        return true;
      })
    : [];

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={meta.title}
      onClick={() => {
        if (!commitLoading) onClose();
      }}
      className="fixed inset-0 z-[100] bg-ocean/80 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-6 overflow-y-auto animate-backdrop-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl my-auto rounded-2xl bg-white shadow-2xl overflow-hidden animate-modal-in flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-ocean text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white/12 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5 text-gold" />
            </div>
            <div className="min-w-0">
              <h2 className="font-heading font-bold text-base sm:text-lg leading-snug">
                {meta.title}
              </h2>
              <p className="text-xs text-blue-200 leading-relaxed">{meta.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={commitLoading}
            aria-label="Tutup jendela impor Excel"
            className="p-2 rounded-lg hover:bg-white/15 text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs sm:text-sm text-crimson font-medium flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Step 1: Template & Mode */}
          <div className="grid md:grid-cols-12 gap-4 items-stretch">
            <div className="md:col-span-7 rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-bold text-ocean">
                  1. Unduh Template Excel Resmi (.xlsx)
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Template sudah memuat judul kolom standar, contoh pengisian, serta{' '}
                  <strong className="text-ocean">Sheet Panduan &amp; Referensi</strong> (daftar kelas, NISN, atau kode resmi sekolah).
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  disabled={downloadingTpl}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-ocean text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
                >
                  {downloadingTpl ? (
                    <Loader2 className="w-4 h-4 animate-spin text-bantan" />
                  ) : (
                    <Download className="w-4 h-4 text-bantan" />
                  )}
                  <span>
                    {downloadingTpl ? 'Menyiapkan Template...' : 'Unduh Template Excel (.xlsx)'}
                  </span>
                </button>
              </div>
            </div>

            <div className="md:col-span-5 rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
              <div className="text-xs font-bold text-ocean">
                2. Penanganan Data Ganda
              </div>
              {meta.supportsUpsertToggle ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-100">
                    <button
                      type="button"
                      onClick={() => handleModeChange('upsert')}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        mode === 'upsert'
                          ? 'bg-white text-ocean shadow-xs'
                          : 'text-slate-600 hover:text-ocean'
                      }`}
                    >
                      Perbarui &amp; Tambah
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModeChange('insert_only')}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        mode === 'insert_only'
                          ? 'bg-white text-ocean shadow-xs'
                          : 'text-slate-600 hover:text-ocean'
                      }`}
                    >
                      Tambah Baru Saja
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">{meta.upsertHint}</p>
                </div>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed">{meta.upsertHint}</p>
              )}
            </div>
          </div>

          {/* Step 2: Upload Dropzone */}
          <div className="rounded-xl border-2 border-dashed border-slate-300 hover:border-bantan bg-slate-50/50 p-5 transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-bantan/10 text-bantan flex items-center justify-center shrink-0">
                  {previewLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Upload className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-heading font-bold text-ocean leading-snug break-words">
                    {fileName || '3. Pilih Berkas Excel (.xlsx) untuk Pratinjau Validasi'}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Format .xlsx · Maksimal 5 MB (hingga 2.000 baris per unggahan) · Belum disimpan sebelum Anda konfirmasi.
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  aria-label="Pilih berkas Excel .xlsx"
                  className="sr-only"
                  onChange={(e) => {
                    handleFileChange(e.target.files?.[0] || null);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={previewLoading || commitLoading}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-bantan hover:bg-ocean disabled:opacity-60 text-white text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
                >
                  {fileName ? <RefreshCw className="w-3.5 h-3.5" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>{fileName ? 'Ganti Berkas .xlsx' : 'Pilih Berkas .xlsx'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Step 3: Dry-Run Preview & Validation Table */}
          {preview && (
            <div className="space-y-4">
              {/* Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[11px] text-slate-500">Total Baris</div>
                  <div className="font-mono text-lg font-bold text-ocean tabular-nums">
                    {preview.summary.totalRows}
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                  <div className="text-[11px] text-emerald-800">Data Baru</div>
                  <div className="font-mono text-lg font-bold text-leaf tabular-nums">
                    {preview.summary.insertCount}
                  </div>
                </div>
                <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-3">
                  <div className="text-[11px] text-bantan">Diperbarui</div>
                  <div className="font-mono text-lg font-bold text-bantan tabular-nums">
                    {preview.summary.updateCount}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="text-[11px] text-slate-500">Dilewati</div>
                  <div className="font-mono text-lg font-bold text-slate-600 tabular-nums">
                    {preview.summary.skipCount}
                  </div>
                </div>
                <div className="rounded-lg border border-red-200 bg-red-50/60 p-3 col-span-2 sm:col-span-1">
                  <div className="text-[11px] text-crimson">Perlu Perbaikan</div>
                  <div className="font-mono text-lg font-bold text-crimson tabular-nums">
                    {preview.summary.errorCount}
                  </div>
                </div>
              </div>

              {/* Preview Table Header & Filter */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-ocean">
                  Pratinjau Hasil Validasi ({visibleRows.length} baris ditampilkan
                  {preview.truncated ? ' · maks. 200 baris pertama' : ''})
                </div>
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100">
                  {(
                    [
                      ['ALL', 'Semua'],
                      ['VALID', `Siap Simpan (${preview.summary.validCount})`],
                      ['ERROR', `Galat / Lewati (${preview.summary.errorCount + preview.summary.skipCount})`],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setStatusFilter(val)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        statusFilter === val
                          ? 'bg-white text-ocean shadow-xs'
                          : 'text-slate-600 hover:text-ocean'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="max-h-64 overflow-y-auto overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-2 px-3 w-16">Baris</th>
                        <th className="py-2 px-3 w-28">Status</th>
                        <th className="py-2 px-3">Data Utama</th>
                        <th className="py-2 px-3">Keterangan Validasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visibleRows.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-slate-500">
                            Tidak ada baris pada kategori pratinjau ini.
                          </td>
                        </tr>
                      ) : (
                        visibleRows.map((row) => (
                          <tr
                            key={`${row.rowNumber}-${row.primaryLabel}`}
                            className={row.status === 'ERROR' ? 'bg-red-50/40' : 'hover:bg-slate-50/70'}
                          >
                            <td className="py-2 px-3 font-mono text-slate-500 tabular-nums">
                              #{row.rowNumber}
                            </td>
                            <td className="py-2 px-3 font-bold whitespace-nowrap">
                              <span
                                className={
                                  row.status === 'INSERT'
                                    ? 'text-leaf'
                                    : row.status === 'UPDATE'
                                      ? 'text-bantan'
                                      : row.status === 'ERROR'
                                        ? 'text-crimson'
                                        : 'text-slate-500'
                                }
                              >
                                {row.status === 'INSERT'
                                  ? 'BARU'
                                  : row.status === 'UPDATE'
                                    ? 'PERBARUI'
                                    : row.status === 'ERROR'
                                      ? 'GALAT'
                                      : 'LEWATI'}
                              </span>
                            </td>
                            <td className="py-2 px-3">
                              <div className="font-semibold text-ocean">{row.primaryLabel}</div>
                              <div className="text-[11px] text-slate-500">{row.secondaryLabel}</div>
                            </td>
                            <td
                              className={`py-2 px-3 ${
                                row.status === 'ERROR' ? 'text-crimson font-medium' : 'text-slate-600'
                              }`}
                            >
                              {row.message}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500">
            {preview ? (
              preview.summary.validCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 text-ocean font-medium">
                  <CheckCircle2 className="w-4 h-4 text-leaf shrink-0" />
                  <span>
                    <strong className="tabular-nums">{preview.summary.validCount}</strong> baris siap disimpan
                    {preview.summary.errorCount > 0
                      ? ` (${preview.summary.errorCount} baris galat otomatis diabaikan)`
                      : ''}
                    .
                  </span>
                </span>
              ) : (
                <span className="text-crimson font-medium">
                  Belum ada baris valid untuk disimpan. Perbaiki baris galat pada berkas Excel Anda.
                </span>
              )
            ) : (
              <span>Unggah berkas .xlsx terlebih dahulu untuk melihat pratinjau validasi.</span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={commitLoading}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleCommit}
              disabled={!preview || preview.summary.validCount === 0 || commitLoading || previewLoading}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-leaf hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
            >
              {commitLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-4 h-4" />
              )}
              <span className="tabular-nums">
                {commitLoading
                  ? 'Menyimpan Data...'
                  : `Simpan ${preview?.summary.validCount ?? 0} Baris Valid`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};
