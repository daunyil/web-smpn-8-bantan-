import React, { useState } from 'react';
import { History, Loader2, RotateCcw } from 'lucide-react';
import type { CmsRevision, SiteSettings } from '../../../types';
import { diffSiteSettings } from '../../../lib/cmsStudio';

interface CmsRevisionsTabProps {
  revisions: CmsRevision[];
  currentSettings: SiteSettings;
  restoringId: string | null;
  onRestore: (revision: CmsRevision) => Promise<void>;
}

function formatRevisionDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const CmsRevisionsTab: React.FC<CmsRevisionsTabProps> = ({
  revisions,
  currentSettings,
  restoringId,
  onRestore,
}) => {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 sm:p-6 space-y-4">
      <div className="border-b border-slate-100 pb-3">
        <h3 className="font-heading font-bold text-base text-ocean">
          Riwayat Versi &amp; Pemulihan CMS ({revisions.length} Snapshot)
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Setiap kali pengaturan disimpan, kondisi sebelumnya dicadangkan otomatis (hingga 25 versi). Memulihkan versi lama juga tetap membuat cadangan kondisi saat ini sehingga selalu bisa dibatalkan.
        </p>
      </div>

      {revisions.length === 0 ? (
        <div className="py-12 text-center space-y-2">
          <History className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="text-sm font-semibold text-ocean">Belum Ada Snapshot Riwayat</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Begitu Anda mengubah dan menyimpan pengaturan CMS (seperti Hero, Sambutan, atau Urutan Seksi), versi sebelumnya akan otomatis tersimpan di sini.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-ocean/[0.06] bg-[#F3F6FA]/70 rounded-xl overflow-hidden">
          {revisions.map((rev, idx) => {
            const diffVsNow = diffSiteSettings(currentSettings, rev.snapshot);
            const isExpanded = expandedId === rev.id;
            const isConfirming = confirmId === rev.id;
            const isBusy = restoringId === rev.id;
            return (
              <div key={rev.id} className="p-4 bg-white space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs text-slate-500">
                      <span className="font-mono font-bold text-ocean tabular-nums">
                        #{revisions.length - idx}
                      </span>
                      {' · '}
                      <span className="font-mono tabular-nums">
                        {formatRevisionDate(rev.createdAt)}
                      </span>
                      {' · '}
                      <span>{rev.actorName}</span>
                    </div>
                    <div className="text-sm font-heading font-bold text-ocean leading-snug">
                      {rev.summary}
                    </div>
                    <div className="text-xs text-slate-500">
                      {diffVsNow.changedFields.length === 0
                        ? 'Isi snapshot sama dengan pengaturan yang sedang tayang saat ini.'
                        : `Berbeda dari versi tayang: ${diffVsNow.changedFields.join(', ')}`}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : rev.id)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 hover:border-ocean text-ocean text-xs font-semibold whitespace-nowrap cursor-pointer"
                    >
                      {isExpanded ? 'Tutup Detail' : 'Lihat Detail'}
                    </button>

                    {isConfirming ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={async () => {
                            await onRestore(rev);
                            setConfirmId(null);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-bantan hover:bg-ocean disabled:opacity-60 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                        >
                          {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>Ya, Pulihkan</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmId(null)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-semibold cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={Boolean(restoringId) || diffVsNow.changedFields.length === 0}
                        onClick={() => setConfirmId(rev.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-bantan text-bantan hover:bg-blue-50 disabled:opacity-40 text-xs font-bold whitespace-nowrap cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Pulihkan Versi</span>
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="rounded-lg bg-[#F3F6FA] p-3.5 grid sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <div className="text-slate-500">Judul Hero (Snapshot)</div>
                      <div className="font-semibold text-ocean mt-0.5">
                        {rev.snapshot.heroTitle} {rev.snapshot.heroHighlight}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Tahun Ajaran &amp; Semester</div>
                      <div className="font-mono font-semibold text-ocean tabular-nums mt-0.5">
                        {rev.snapshot.spmbAcademicYear} · {rev.snapshot.activeSemester || 'Ganjil'}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Kepala Sekolah</div>
                      <div className="font-semibold text-ocean mt-0.5">
                        {rev.snapshot.principalName}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Seksi Aktif</div>
                      <div className="font-mono font-semibold text-ocean tabular-nums mt-0.5">
                        {Object.values(rev.snapshot.sections).filter(Boolean).length}/
                        {Object.keys(rev.snapshot.sections).length} seksi tampil
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
