import React, { useMemo, useState } from 'react';
import { Archive, CheckCircle2, Eye, RotateCcw, ShieldCheck } from 'lucide-react';
import type { MadingArticle, MadingStatus } from '../../../types/public';
import type { StaffRole } from '../../../types/staff';
import { apiRequest, ApiError } from '../../../lib/api';
import { MadingDraftForm } from './MadingDraftForm';
import { MadingReviewModal } from './MadingReviewModal';

interface AdminMadingPanelProps {
  token: string;
  userRoles: StaffRole[];
  madingArticles: MadingArticle[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isErr?: boolean) => void;
}

export const AdminMadingPanel: React.FC<AdminMadingPanelProps> = ({
  token,
  userRoles,
  madingArticles,
  onRefresh,
  onNotify,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | MadingStatus>('ALL');
  const [revisionInputs, setRevisionInputs] = useState<Record<string, string>>({});
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const isGateKeeper =
    userRoles.includes('SUPER_ADMIN') ||
    userRoles.includes('ADMIN_GURU') ||
    userRoles.includes('KEPALA_SEKOLAH');

  const pendingQueue = useMemo(
    () => madingArticles.filter((m) => m.status === 'PENDING_REVIEW'),
    [madingArticles]
  );

  const filteredArticles = useMemo(
    () =>
      statusFilter === 'ALL'
        ? madingArticles
        : madingArticles.filter((m) => m.status === statusFilter),
    [madingArticles, statusFilter]
  );

  const reviewingArticle = useMemo(
    () => madingArticles.find((a) => a.id === reviewingId) || null,
    [madingArticles, reviewingId]
  );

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
      onNotify(`Status artikel mading berhasil diubah menjadi ${targetStatus}.`);
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Transisi status mading ditolak.', true);
    }
  };

  return (
    <div className="space-y-6 lg:space-y-4">
      {/* Gate Moderasi Khusus Admin Guru */}
      {isGateKeeper && (
        <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-6 lg:p-4 xl:p-5 space-y-4">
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
            <div className="rounded-lg bg-[#F3F6FA] p-5 lg:p-4 text-sm text-slate-600 text-center">
              Seluruh pengajuan artikel OSIS sudah dikurasi. Tidak ada antrean tertunda.
            </div>
          ) : (
            <div className="space-y-4 lg:space-y-3">
              {pendingQueue.map((art) => (
                <div
                  key={art.id}
                  className="rounded-xl bg-amber-500/[0.08] p-5 lg:p-4 space-y-3"
                >
                  <div className="text-xs font-semibold text-amber-800">
                    MENUNGGU KURASI GURU · {art.category} · Penulis: {art.authorStudentName} (
                    {art.authorClass})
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
                        setRevisionInputs((prev) => ({ ...prev, [art.id]: e.target.value }))
                      }
                      className="flex-1 px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleMadingTransition(art.id, 'PUBLISHED')}
                      className="min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-leaf hover:bg-emerald-800 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Setujui &amp; Tayangkan</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMadingTransition(art.id, 'REVISION_NEEDED')}
                      className="min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-crimson text-crimson hover:bg-red-50 text-xs font-bold whitespace-nowrap cursor-pointer"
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
      <MadingDraftForm token={token} onRefresh={onRefresh} onNotify={onNotify} />

      {/* Daftar Seluruh Artikel Mading */}
      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] overflow-hidden">
        <div className="p-5 lg:px-4 lg:py-3 border-b border-ocean/[0.06] flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-heading font-bold text-base text-ocean">
            Semua Artikel Mading OSIS ({filteredArticles.length} dari {madingArticles.length})
          </h3>
          <select
            aria-label="Filter status artikel mading"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | MadingStatus)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="ALL">Semua Status</option>
            <option value="PENDING_REVIEW">Menunggu Kurasi</option>
            <option value="PUBLISHED">Tayang</option>
            <option value="REVISION_NEEDED">Perlu Revisi</option>
            <option value="DRAFT">Draf</option>
            <option value="ARCHIVED">Arsip</option>
          </select>
        </div>
        <div className="divide-y divide-ocean/[0.06]">
          {filteredArticles.length === 0 ? (
            <div className="p-8 lg:p-6 text-center text-sm text-slate-500">
              Tidak ada artikel mading pada status ini.
            </div>
          ) : (
            filteredArticles.map((art) => (
              <div
                key={art.id}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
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
                    <div className="text-xs text-crimson mt-1">
                      Catatan revisi: {art.revisionNote}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setReviewingId(art.id)}
                    aria-label={`Tinjau artikel ${art.title}`}
                    className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-ocean hover:border-bantan hover:text-bantan text-xs font-semibold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Tinjau</span>
                  </button>
                  {(art.status === 'DRAFT' || art.status === 'REVISION_NEEDED') && (
                    <button
                      type="button"
                      onClick={() => handleMadingTransition(art.id, 'PENDING_REVIEW')}
                      className="min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-bantan text-white text-xs font-semibold cursor-pointer"
                    >
                      Ajukan ke Guru
                    </button>
                  )}
                  {isGateKeeper && art.status === 'PUBLISHED' && (
                    <button
                      type="button"
                      onClick={() => handleMadingTransition(art.id, 'ARCHIVED')}
                      className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 hover:text-ocean text-xs font-semibold cursor-pointer"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>Arsipkan</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <MadingReviewModal
        article={reviewingArticle}
        isGateKeeper={isGateKeeper}
        reviewNote={reviewingArticle ? revisionInputs[reviewingArticle.id] || '' : ''}
        onReviewNoteChange={(id, value) =>
          setRevisionInputs((prev) => ({ ...prev, [id]: value }))
        }
        onTransition={handleMadingTransition}
        onClose={() => setReviewingId(null)}
      />
    </div>
  );
};
