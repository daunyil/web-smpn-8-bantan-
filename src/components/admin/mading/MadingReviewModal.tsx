import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Archive, CheckCircle2, RotateCcw, Send, X } from 'lucide-react';
import type { MadingArticle, MadingReviewEntry } from '../../../types/public';

interface MadingReviewModalProps {
  article: MadingArticle | null;
  isGateKeeper: boolean;
  reviewNote: string;
  onReviewNoteChange: (articleId: string, value: string) => void;
  onTransition: (articleId: string, targetStatus: MadingArticle['status']) => void;
  onClose: () => void;
}

const REVIEW_ACTION_LABEL: Record<MadingReviewEntry['action'], string> = {
  SUBMITTED: 'Diajukan',
  APPROVED: 'Disetujui',
  REVISION_REQUESTED: 'Revisi Diminta',
  ARCHIVED: 'Diarsipkan',
};

export const MadingReviewModal: React.FC<MadingReviewModalProps> = ({
  article,
  isGateKeeper,
  reviewNote,
  onReviewNoteChange,
  onTransition,
  onClose,
}) => {
  useEffect(() => {
    if (!article) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [article, onClose]);

  if (!article || typeof document === 'undefined') return null;

  const statusClass =
    article.status === 'PUBLISHED'
      ? 'text-leaf'
      : article.status === 'PENDING_REVIEW'
        ? 'text-amber-700'
        : article.status === 'REVISION_NEEDED'
          ? 'text-crimson'
          : 'text-slate-600';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Tinjau artikel ${article.title}`}
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-ocean/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-2xl bg-[#FAFBFD] ring-1 ring-ocean/[0.08] shadow-2xl"
      >
        <div className="px-6 py-4 bg-ocean text-white flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-heading font-bold text-base truncate">
              Pratinjau &amp; Riwayat Kurasi Mading
            </h3>
            <div className="text-xs text-blue-200 truncate">
              {article.category} · {article.authorStudentName} ({article.authorClass})
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal tinjau mading"
            className="p-1.5 rounded-lg hover:bg-white/15 text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {article.photo && (
            <div className="aspect-[16/9] max-h-56 w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src={article.photo}
                alt={article.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="space-y-2">
            <div className="text-xs font-semibold">
              Status: <span className={statusClass}>{article.status}</span>
            </div>
            <h4 className="font-heading font-bold text-lg text-ocean">{article.title}</h4>
            <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
              {article.body}
            </p>
            {article.revisionNote && (
              <div className="rounded-lg bg-crimson/[0.08] px-3.5 py-2.5 text-xs text-crimson">
                <strong>Catatan revisi terakhir:</strong> {article.revisionNote}
              </div>
            )}
          </div>

          {article.reviews.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-ocean/[0.06]">
              <h5 className="font-heading font-bold text-xs uppercase tracking-wider text-slate-500">
                Riwayat Review ({article.reviews.length})
              </h5>
              <div className="space-y-2">
                {article.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-lg bg-[#F3F6FA] px-3.5 py-2.5 text-xs space-y-0.5"
                  >
                    <div className="font-semibold text-ocean">
                      {REVIEW_ACTION_LABEL[rev.action]} · {rev.reviewerName}
                    </div>
                    <div className="text-slate-600">{rev.note || '—'}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3 pt-3 border-t border-ocean/[0.06]">
            {isGateKeeper && article.status === 'PENDING_REVIEW' && (
              <input
                type="text"
                aria-label={`Catatan review modal untuk ${article.title}`}
                placeholder="Catatan persetujuan atau revisi (wajib min. 5 karakter bila revisi)..."
                value={reviewNote}
                onChange={(e) => onReviewNoteChange(article.id, e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm"
              />
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              {(article.status === 'DRAFT' || article.status === 'REVISION_NEEDED') && (
                <button
                  type="button"
                  onClick={() => {
                    onTransition(article.id, 'PENDING_REVIEW');
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-bantan hover:bg-ocean text-white text-xs font-bold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Ajukan ke Guru</span>
                </button>
              )}
              {isGateKeeper && article.status === 'PENDING_REVIEW' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onTransition(article.id, 'REVISION_NEEDED');
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-crimson text-crimson hover:bg-red-50 text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Kembalikan Revisi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onTransition(article.id, 'PUBLISHED');
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-leaf hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Setujui &amp; Tayangkan</span>
                  </button>
                </>
              )}
              {isGateKeeper && article.status === 'PUBLISHED' && (
                <button
                  type="button"
                  onClick={() => {
                    onTransition(article.id, 'ARCHIVED');
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:text-ocean text-xs font-bold cursor-pointer"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>Arsipkan</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 text-xs font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
