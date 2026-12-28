import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileSearch, FileSpreadsheet, Loader2, Search, XCircle } from 'lucide-react';
import type { SiteSettings } from '../../../types/cms';
import type { SpmbPathway, SpmbRegistration, SpmbStatus } from '../../../types/spmb';
import { apiDownloadBlob, apiRequest, ApiError } from '../../../lib/api';
import { evaluateSpmbCompleteness, filterSpmbRegistrations } from '../../../lib/schoolLogic';
import { SpmbDetailModal } from './SpmbDetailModal';
import {
  computeSpmbSummary,
  formatSpmbStatusLabel,
  getSpmbStatusClass,
} from './spmbHelpers';

interface AdminSpmbPanelProps {
  token: string;
  settings?: SiteSettings;
  spmbRegistrations: SpmbRegistration[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isErr?: boolean) => void;
}

export const AdminSpmbPanel: React.FC<AdminSpmbPanelProps> = ({
  token,
  settings,
  spmbRegistrations,
  onRefresh,
  onNotify,
}) => {
  const [spmbSearch, setSpmbSearch] = useState('');
  const [spmbFilter, setSpmbFilter] = useState<'ALL' | SpmbStatus>('ALL');
  const [spmbPathwayFilter, setSpmbPathwayFilter] = useState<'ALL' | SpmbPathway>('ALL');
  const [spmbCompFilter, setSpmbCompFilter] = useState<'ALL' | 'COMPLETE' | 'INCOMPLETE'>('ALL');
  const [spmbNotes, setSpmbNotes] = useState<Record<string, string>>({});
  const [inspectingId, setInspectingId] = useState<string | null>(null);
  const [exportingExcel, setExportingExcel] = useState(false);

  const spmbWithMeta = useMemo(
    () =>
      spmbRegistrations.map((reg) => ({
        reg,
        comp: evaluateSpmbCompleteness(reg.documents),
      })),
    [spmbRegistrations]
  );

  const spmbSummary = useMemo(() => computeSpmbSummary(spmbWithMeta), [spmbWithMeta]);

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
      onNotify(`Status pendaftar diperbarui menjadi ${status.replace('_', ' ')}.`);
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal memperbarui status SPMB.', true);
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

      onNotify(
        `Berhasil mengunduh ${filteredSpmb.length} data pendaftar SPMB siap Dapodik (${a.download}).`
      );
      await onRefresh();
    } catch (err) {
      onNotify(
        err instanceof ApiError ? err.message : 'Gagal mengekspor data SPMB ke Excel (.xlsx).',
        true
      );
    } finally {
      setExportingExcel(false);
    }
  };

  return (
    <div className="space-y-5 lg:space-y-4">
      {/* Summary Strip Kelengkapan SPMB */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 no-print">
        <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-4">
          <div className="text-xs text-slate-500">Total Pendaftar</div>
          <div className="font-mono text-2xl font-bold text-ocean mt-1 tabular-nums">
            {spmbSummary.total}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {spmbSummary.approved} Disetujui panitia
          </div>
        </div>
        <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-4">
          <div className="text-xs text-slate-500">Berkas Wajib Lengkap (3/3)</div>
          <div className="font-mono text-2xl font-bold text-leaf mt-1 tabular-nums">
            {spmbSummary.complete}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">KK, Akta &amp; SKL terlampir</div>
        </div>
        <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-4">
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
        <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-4">
          <div className="text-xs text-slate-500">Menunggu Verifikasi</div>
          <div className="font-mono text-2xl font-bold text-amber-700 mt-1 tabular-nums">
            {spmbSummary.pending}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Antrean panitia aktif</div>
        </div>
      </div>

      {/* Search, Filter & Export Toolbar */}
      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3 no-print">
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
      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] overflow-hidden no-print">
        <div className="px-5 py-3.5 lg:px-4 lg:py-3 border-b border-ocean/[0.06] flex items-center justify-between gap-3">
          <h2 className="font-heading font-bold text-sm sm:text-base text-ocean">
            Tabel Pendaftar &amp; Kelengkapan Berkas SPMB ({filteredSpmb.length} dari{' '}
            {spmbRegistrations.length})
          </h2>
          <span className="text-xs text-slate-500">
            Klik Periksa Berkas untuk melihat checklist &amp; verifikasi
          </span>
        </div>
        {/* Mobile-First Stacked Cards (< md) */}
        <div className="md:hidden divide-y divide-ocean/[0.06]">
          {filteredSpmb.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              Tidak ada data pendaftar SPMB yang sesuai filter.
            </div>
          ) : (
            filteredSpmb.map(({ reg, comp }) => (
              <article key={reg.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] font-semibold text-bantan tabular-nums">
                      {reg.registrationNumber} · {reg.pathway}
                    </div>
                    <h3 className="font-heading font-bold text-sm text-ocean leading-snug mt-0.5">
                      {reg.studentName}
                    </h3>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {reg.originSchool} · <span className="font-mono tabular-nums">NISN {reg.nisn}</span>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-bold text-right shrink-0 ${getSpmbStatusClass(reg.status)}`}
                  >
                    {formatSpmbStatusLabel(reg.status)}
                  </span>
                </div>

                <div className="text-xs">
                  {comp.isComplete ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-leaf">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span className="font-mono tabular-nums">
                        Berkas Lengkap ({comp.requiredAttached}/{comp.requiredTotal})
                      </span>
                    </span>
                  ) : (
                    <div className="space-y-0.5">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-crimson">
                        <XCircle className="w-4 h-4 shrink-0" />
                        <span className="font-mono tabular-nums">
                          Berkas Kurang ({comp.requiredAttached}/{comp.requiredTotal})
                        </span>
                      </span>
                      <div className="text-[11px] text-slate-500">
                        Belum ada: {comp.missingRequiredLabels.join(', ')}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setInspectingId(reg.id)}
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-bantan active:bg-ocean text-white text-xs font-bold cursor-pointer"
                >
                  <FileSearch className="w-4 h-4" />
                  <span>Periksa Berkas &amp; Verifikasi</span>
                </button>
              </article>
            ))
          )}
        </div>

        {/* Desktop Table (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-[#E9EFF6]/70 border-b border-ocean/[0.06] text-slate-600">
                <th className="py-2.5 px-3.5">No. Registrasi</th>
                <th className="py-2.5 px-3.5">Calon Siswa &amp; NISN</th>
                <th className="py-2.5 px-3.5">Asal SD/MI</th>
                <th className="py-2.5 px-3.5">Jalur</th>
                <th className="py-2.5 px-3.5">Kelengkapan Berkas</th>
                <th className="py-2.5 px-3.5">Status</th>
                <th className="py-2.5 px-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ocean/[0.06]">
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
                      <span className={`text-xs font-bold ${getSpmbStatusClass(reg.status)}`}>
                        {formatSpmbStatusLabel(reg.status)}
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

      <SpmbDetailModal
        item={inspectingItem}
        settings={settings}
        noteValue={
          inspectingItem ? (spmbNotes[inspectingItem.reg.id] ?? inspectingItem.reg.reviewNote) : ''
        }
        onNoteChange={(id, value) => setSpmbNotes((prev) => ({ ...prev, [id]: value }))}
        onDecision={handleSpmbDecision}
        onClose={() => setInspectingId(null)}
      />
    </div>
  );
};
