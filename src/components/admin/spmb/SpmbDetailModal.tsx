import React from 'react';
import { CheckCircle2, ClipboardCheck, Printer, X, XCircle } from 'lucide-react';
import type { SiteSettings } from '../../../types/cms';
import type { SpmbStatus } from '../../../types/spmb';
import { formatDocumentSizeKb, type SpmbWithMeta } from './spmbHelpers';
import { SpmbDapodikBiodata } from './SpmbDapodikBiodata';

interface SpmbDetailModalProps {
  item: SpmbWithMeta | null;
  settings?: SiteSettings;
  noteValue: string;
  onNoteChange: (id: string, value: string) => void;
  onDecision: (id: string, status: SpmbStatus) => void;
  onClose: () => void;
}

export const SpmbDetailModal: React.FC<SpmbDetailModalProps> = ({
  item,
  settings,
  noteValue,
  onNoteChange,
  onDecision,
  onClose,
}) => {
  if (!item) return null;
  const { reg, comp } = item;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pemeriksaan berkas ${reg.studentName}`}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-ocean/75 backdrop-blur-xs flex items-center justify-center p-4 print:static print:bg-white print:p-0"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-3xl w-full max-h-[92vh] overflow-y-auto rounded-2xl bg-[#FAFBFD] ring-1 ring-ocean/[0.08] shadow-2xl print:max-h-none print:shadow-none print:rounded-none"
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
                {reg.registrationNumber} · Jalur {reg.pathway}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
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
              {reg.registrationNumber}
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5 print:p-0">
          <SpmbDapodikBiodata reg={reg} />

          {/* Checklist Kelengkapan Dokumen */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-heading font-bold text-sm text-ocean">
                Checklist Kelengkapan Berkas Persyaratan
              </h4>
              <span
                className={`text-xs font-mono font-bold tabular-nums ${
                  comp.isComplete ? 'text-leaf' : 'text-crimson'
                }`}
              >
                {comp.requiredAttached}/{comp.requiredTotal} Berkas Wajib ({comp.percentage}%)
              </span>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#E9EFF6]/70 border-b border-ocean/[0.06] text-slate-600">
                    <th className="py-2.5 px-3.5">Jenis Berkas</th>
                    <th className="py-2.5 px-3.5">Sifat</th>
                    <th className="py-2.5 px-3.5">Status</th>
                    <th className="py-2.5 px-3.5">Detail Lampiran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ocean/[0.06]">
                  {comp.items.map((slot) => (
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
                              {slot.doc.fileName} ({formatDocumentSizeKb(slot.doc.sizeBytes)} KB ·{' '}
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
          <div className="space-y-3 pt-2 border-t border-ocean/[0.06] no-print">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="spmb-inspector-note" className="text-xs font-bold text-ocean">
                Catatan Verifikasi / Pesan untuk Orang Tua
              </label>
              {!comp.isComplete && (
                <button
                  type="button"
                  onClick={() =>
                    onNoteChange(
                      reg.id,
                      `Mohon melengkapi berkas wajib yang belum terlampir: ${comp.missingRequiredLabels.join(', ')}.`
                    )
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
              value={noteValue}
              onChange={(e) => onNoteChange(reg.id, e.target.value)}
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
                  onClick={() => onDecision(reg.id, 'REVISI_BERKAS')}
                  className="px-4 py-2 rounded-lg border border-crimson text-crimson hover:bg-red-50 text-xs font-bold cursor-pointer"
                >
                  Minta Revisi Berkas
                </button>
                <button
                  type="button"
                  onClick={() => onDecision(reg.id, 'DISETUJUI')}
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
  );
};
