import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  ArrowUp,
  CopyPlus,
  Edit3,
  Eye,
  FileText,
  Paperclip,
  Pin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Announcement, AnnouncementUrgency, SiteSettings } from '../../../types';
import { apiRequest, ApiError } from '../../../lib/api';
import type { GeneratedAnnouncementLetter } from '../../../lib/announcementTemplates';
import { compressImageFile, formatBytesCompact } from '../../../lib/imageCompressor';
import {
  ALLOWED_ANNOUNCEMENT_ATTACHMENT_MIMES,
  ANNOUNCEMENT_URGENCIES,
  DEFAULT_ANNOUNCEMENT_RECIPIENT,
  MAX_ANNOUNCEMENT_ATTACHMENT_BYTES,
  formatFileSizeLabel,
} from '../../../lib/schoolLogic';
import { OfficialAnnouncementModal } from '../../OfficialAnnouncementModal';
import { AnnouncementTemplateModal } from './AnnouncementTemplateModal';

interface PendingAttachmentUpload {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataBase64: string;
}

interface CmsAnnouncementsTabProps {
  token: string;
  draft: SiteSettings;
  announcements: Announcement[];
  principalPublicNip?: string;
  openTemplateSignal?: number;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isErr?: boolean) => void;
}

export const CmsAnnouncementsTab: React.FC<CmsAnnouncementsTabProps> = ({
  token,
  draft,
  announcements,
  principalPublicNip,
  openTemplateSignal,
  onRefresh,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [urgencyFilter, setUrgencyFilter] = useState<'ALL' | AnnouncementUrgency | 'WITH_FILE'>('ALL');
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [pinningId, setPinningId] = useState<string | null>(null);

  // Add form state
  const [showAddForm, setShowAddForm] = useState(announcements.length === 0);
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annDate, setAnnDate] = useState('');
  const [annImportant, setAnnImportant] = useState(true);
  const [annLetterNumber, setAnnLetterNumber] = useState('');
  const [annUrgency, setAnnUrgency] = useState<AnnouncementUrgency>('Penting');
  const [annRecipient, setAnnRecipient] = useState('');
  const [annAttachmentUpload, setAnnAttachmentUpload] = useState<PendingAttachmentUpload | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Edit / preview / delete states
  const [editingAnn, setEditingAnn] = useState<Announcement | null>(null);
  const [editAnnAttachmentUpload, setEditAnnAttachmentUpload] =
    useState<PendingAttachmentUpload | null>(null);
  const [editAnnRemoveAttachment, setEditAnnRemoveAttachment] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [previewingAnn, setPreviewingAnn] = useState<Announcement | null>(null);
  const [confirmDeleteAnnId, setConfirmDeleteAnnId] = useState<string | null>(null);

  useEffect(() => {
    if (!editingAnn) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditingAnn(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editingAnn]);

  useEffect(() => {
    if (openTemplateSignal && openTemplateSignal > 0) {
      setShowTemplateModal(true);
    }
  }, [openTemplateSignal]);

  const readAttachmentFile = async (
    file: File | null,
    onReady: (upload: PendingAttachmentUpload) => void
  ) => {
    if (!file) return;
    const rawMime = file.type.toLowerCase();
    const initialMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
    if (!(ALLOWED_ANNOUNCEMENT_ATTACHMENT_MIMES as readonly string[]).includes(initialMime)) {
      onNotify('Lampiran surat resmi harus berformat PDF, JPG, atau PNG.', true);
      return;
    }

    let preparedFile = file;
    let finalMime = initialMime;
    if (initialMime.startsWith('image/')) {
      preparedFile = await compressImageFile(file, { maxWidth: 1280, quality: 0.82 });
      const nextMime = preparedFile.type.toLowerCase();
      // Backend attachment endpoint only accepts PDF/JPG/PNG; keep original if compressed to WebP
      if (nextMime === 'image/jpeg' || nextMime === 'image/png') {
        finalMime = nextMime;
      } else {
        preparedFile = file;
      }
      if (preparedFile !== file && preparedFile.size < file.size) {
        onNotify(
          `Lampiran foto diperkecil otomatis: ${formatBytesCompact(file.size)} → ${formatBytesCompact(preparedFile.size)}.`
        );
      }
    }

    if (preparedFile.size <= 0 || preparedFile.size > MAX_ANNOUNCEMENT_ATTACHMENT_BYTES) {
      onNotify('Ukuran lampiran surat resmi maksimal 3 MB.', true);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onReady({
          fileName: preparedFile.name,
          mimeType: finalMime,
          sizeBytes: preparedFile.size,
          dataBase64: reader.result,
        });
      }
    };
    reader.readAsDataURL(preparedFile);
  };

  const handleApplyTemplate = (letter: GeneratedAnnouncementLetter) => {
    setAnnTitle(letter.title);
    setAnnContent(letter.content);
    setAnnLetterNumber(letter.letterNumber);
    setAnnUrgency(letter.urgency);
    setAnnRecipient(letter.recipient);
    setAnnImportant(letter.isImportant);
    setAnnAttachmentUpload(null);
    setShowAddForm(true);
    onNotify('Draf surat resmi dari template berhasil diisi ke formulir. Silakan periksa sebelum menerbitkan.');
  };

  const handlePublishTemplateDirect = async (letter: GeneratedAnnouncementLetter) => {
    try {
      await apiRequest('/api/admin/announcements', {
        method: 'POST',
        token,
        body: {
          title: letter.title,
          content: letter.content,
          isImportant: letter.isImportant,
          letterNumber: letter.letterNumber,
          letterUrgency: letter.urgency,
          recipient: letter.recipient,
        },
      });
      await onRefresh();
      onNotify('Surat pengumuman dari template berhasil diterbitkan.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menerbitkan surat dari template.', true);
      throw err;
    }
  };

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/api/admin/announcements', {
        method: 'POST',
        token,
        body: {
          title: annTitle,
          content: annContent,
          dateLabel: annDate || undefined,
          isImportant: annImportant,
          letterNumber: annLetterNumber || undefined,
          letterUrgency: annUrgency,
          recipient: annRecipient || undefined,
          attachmentUpload: annAttachmentUpload
            ? {
                fileName: annAttachmentUpload.fileName,
                mimeType: annAttachmentUpload.mimeType,
                dataBase64: annAttachmentUpload.dataBase64,
              }
            : undefined,
        },
      });
      setAnnTitle('');
      setAnnContent('');
      setAnnDate('');
      setAnnImportant(true);
      setAnnLetterNumber('');
      setAnnUrgency('Penting');
      setAnnRecipient('');
      setAnnAttachmentUpload(null);
      setShowAddForm(false);
      await onRefresh();
      onNotify('Pengumuman surat resmi berhasil diterbitkan.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menambah pengumuman.', true);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (ann: Announcement) => {
    setEditingAnn({
      ...ann,
      letterUrgency: ann.letterUrgency || (ann.isImportant ? 'Penting' : 'Biasa'),
    });
    setEditAnnAttachmentUpload(null);
    setEditAnnRemoveAttachment(false);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAnn) return;
    setSavingEdit(true);
    try {
      await apiRequest(`/api/admin/announcements/${editingAnn.id}`, {
        method: 'PUT',
        token,
        body: {
          title: editingAnn.title,
          content: editingAnn.content,
          dateLabel: editingAnn.dateLabel,
          isImportant: editingAnn.isImportant,
          letterNumber: editingAnn.letterNumber ?? '',
          letterUrgency: editingAnn.letterUrgency,
          recipient: editingAnn.recipient ?? '',
          removeAttachment: editAnnRemoveAttachment,
          attachmentUpload: editAnnAttachmentUpload
            ? {
                fileName: editAnnAttachmentUpload.fileName,
                mimeType: editAnnAttachmentUpload.mimeType,
                dataBase64: editAnnAttachmentUpload.dataBase64,
              }
            : undefined,
        },
      });
      setEditingAnn(null);
      setEditAnnAttachmentUpload(null);
      setEditAnnRemoveAttachment(false);
      await onRefresh();
      onNotify('Surat pengumuman berhasil diperbarui.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal memperbarui pengumuman.', true);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/admin/announcements/${id}`, { method: 'DELETE', token });
      setConfirmDeleteAnnId(null);
      await onRefresh();
      onNotify('Pengumuman dihapus.');
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menghapus pengumuman.', true);
    }
  };

  const handleMove = async (id: string, direction: 'up' | 'down') => {
    setMovingId(id);
    try {
      await apiRequest(`/api/admin/announcements/${id}/move`, {
        method: 'POST',
        token,
        body: { direction },
      });
      await onRefresh();
      onNotify(`Urutan pengumuman digeser ke ${direction === 'up' ? 'atas' : 'bawah'}.`);
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal mengubah urutan pengumuman.', true);
    } finally {
      setMovingId(null);
    }
  };

  const handlePinToTop = async (ann: Announcement) => {
    const idx = announcements.findIndex((a) => a.id === ann.id);
    if (idx <= 0) return;
    setPinningId(ann.id);
    try {
      for (let step = idx; step > 0; step--) {
        await apiRequest(`/api/admin/announcements/${ann.id}/move`, {
          method: 'POST',
          token,
          body: { direction: 'up' },
        });
      }
      await onRefresh();
      onNotify(`"${ann.title}" disematkan ke urutan #1 (tampil di Hero beranda).`);
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Gagal menyematkan pengumuman.', true);
    } finally {
      setPinningId(null);
    }
  };

  const handleDuplicate = (ann: Announcement) => {
    setAnnTitle(`${ann.title} (Salinan)`);
    setAnnContent(ann.content);
    setAnnDate('');
    setAnnImportant(ann.isImportant);
    setAnnLetterNumber('');
    setAnnUrgency(ann.letterUrgency || (ann.isImportant ? 'Penting' : 'Biasa'));
    setAnnRecipient(ann.recipient || '');
    setAnnAttachmentUpload(null);
    setShowAddForm(true);
    onNotify('Draf pengumuman disalin ke formulir. Perbarui tanggal & nomor surat sebelum menerbitkan.');
  };

  const isFiltered = search.trim() !== '' || urgencyFilter !== 'ALL';

  const filteredAnnouncements = useMemo(() => {
    const q = search.trim().toLowerCase();
    return announcements.filter((a) => {
      const urg = a.letterUrgency || (a.isImportant ? 'Penting' : 'Biasa');
      const filterOk =
        urgencyFilter === 'ALL' ||
        (urgencyFilter === 'WITH_FILE' ? Boolean(a.attachment) : urg === urgencyFilter);
      const searchOk =
        !q ||
        `${a.title} ${a.content} ${a.letterNumber || ''} ${a.dateLabel}`
          .toLowerCase()
          .includes(q);
      return filterOk && searchOk;
    });
  }, [announcements, search, urgencyFilter]);

  return (
    <div className="space-y-5">
      {/* Header & Toolbar */}
      <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-heading font-bold text-base text-ocean">
              Pengumuman &amp; Surat Resmi ({announcements.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Pengumuman urutan #1 otomatis tampil di Papan Pengumuman Hero. Gunakan tombol panah atau Pin untuk mengatur prioritas.
            </p>
          </div>
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 self-start lg:self-center shrink-0">
            <button
              type="button"
              onClick={() => setShowTemplateModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E9EFF6] hover:bg-blue-100 text-ocean ring-1 ring-ocean/[0.08] text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-bantan" />
              <span>Buat dari Template Instan</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-bantan hover:bg-ocean text-white text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{showAddForm ? 'Tutup Form Baru' : 'Buat Pengumuman'}</span>
            </button>
          </div>
        </div>

        <AnnouncementTemplateModal
          open={showTemplateModal}
          onClose={() => setShowTemplateModal(false)}
          schoolName={draft.schoolName}
          academicYear={draft.spmbAcademicYear}
          nextSequence={announcements.length + 1}
          onApplyToForm={handleApplyTemplate}
          onPublishDirect={handlePublishTemplateDirect}
        />

        {/* Add Form */}
        {showAddForm && (
          <form
            onSubmit={handleAddAnnouncement}
            className="rounded-xl bg-[#F3F6FA] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-ocean">Terbitkan Pengumuman / Surat Edaran</div>
              <span className="text-[11px] text-slate-500">Kop &amp; TTD otomatis mengikuti CMS</span>
            </div>
            <input
              type="text"
              required
              placeholder="Judul / Perihal pengumuman *"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:border-bantan"
            />
            <textarea
              rows={3}
              placeholder="Isi ringkas surat pengumuman untuk siswa dan orang tua (mendukung paragraf baru)..."
              value={annContent}
              onChange={(e) => setAnnContent(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:border-bantan"
            />
            <div className="grid sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                placeholder="Tanggal (mis. 10 Des 2026)"
                value={annDate}
                onChange={(e) => setAnnDate(e.target.value)}
                className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs focus:outline-none focus:border-bantan"
              />
              <input
                type="text"
                aria-label="Nomor surat resmi"
                placeholder="No. Surat (opsional)"
                value={annLetterNumber}
                onChange={(e) => setAnnLetterNumber(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs font-mono focus:outline-none focus:border-bantan"
              />
              <select
                aria-label="Sifat surat"
                value={annUrgency}
                onChange={(e) => setAnnUrgency(e.target.value as AnnouncementUrgency)}
                className="px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs focus:outline-none focus:border-bantan"
              >
                {ANNOUNCEMENT_URGENCIES.map((u) => (
                  <option key={u} value={u}>
                    Sifat: {u}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5 items-center">
              <input
                type="text"
                aria-label="Tujuan surat (Yth.)"
                placeholder={`Tujuan / Yth. (Default: ${DEFAULT_ANNOUNCEMENT_RECIPIENT})`}
                value={annRecipient}
                onChange={(e) => setAnnRecipient(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs focus:outline-none focus:border-bantan"
              />
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={annImportant}
                  onChange={(e) => setAnnImportant(e.target.checked)}
                  className="accent-[#165BD8] w-4 h-4"
                />
                <span>Tandai sebagai Pengumuman Penting</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-dashed border-slate-300 hover:border-bantan text-xs font-semibold text-ocean cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-bantan" />
                <span>
                  {annAttachmentUpload
                    ? 'Ganti Lampiran PDF / Gambar'
                    : 'Unggah Lampiran (PDF/JPG/PNG · Maks. 3 MB)'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="sr-only"
                  onChange={(e) => {
                    readAttachmentFile(e.target.files?.[0] || null, setAnnAttachmentUpload);
                    e.target.value = '';
                  }}
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-bantan hover:bg-ocean disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{submitting ? 'Menerbitkan...' : 'Terbitkan Pengumuman'}</span>
              </button>
            </div>

            {annAttachmentUpload && (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-emerald-500/[0.08] px-3 py-2 text-xs">
                <div className="flex items-center gap-1.5 min-w-0 text-leaf font-semibold">
                  <Paperclip className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{annAttachmentUpload.fileName}</span>
                  <span className="font-mono text-[11px] text-slate-500 shrink-0 tabular-nums">
                    ({formatFileSizeLabel(annAttachmentUpload.sizeBytes)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAnnAttachmentUpload(null)}
                  className="text-[11px] font-semibold text-crimson hover:underline shrink-0 cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            )}
          </form>
        )}

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Cari pengumuman"
              placeholder="Cari judul, nomor surat, isi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-bantan"
            />
          </div>
          <select
            aria-label="Filter sifat atau lampiran pengumuman"
            value={urgencyFilter}
            onChange={(e) =>
              setUrgencyFilter(e.target.value as 'ALL' | AnnouncementUrgency | 'WITH_FILE')
            }
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="ALL">Semua Sifat ({announcements.length})</option>
            {ANNOUNCEMENT_URGENCIES.map((u) => (
              <option key={u} value={u}>
                Sifat: {u}
              </option>
            ))}
            <option value="WITH_FILE">Ada Lampiran Berkas</option>
          </select>
          {isFiltered && (
            <span className="text-[11px] text-slate-500">
              Urutan geser nonaktif selama filter pencarian aktif.
            </span>
          )}
        </div>

        {/* List */}
        <div className="divide-y divide-ocean/[0.06] bg-[#F3F6FA]/70 rounded-xl overflow-hidden">
          {filteredAnnouncements.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              Tidak ada pengumuman yang sesuai pencarian.
            </div>
          ) : (
            filteredAnnouncements.map((a, visibleIdx) => {
              const actualIdx = announcements.findIndex((x) => x.id === a.id);
              const isFirst = actualIdx === 0;
              const isLast = actualIdx === announcements.length - 1;
              const urgencyLabel = a.letterUrgency || (a.isImportant ? 'Penting' : 'Biasa');

              return (
                <div
                  key={a.id}
                  className={`p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                    isFirst ? 'bg-blue-50/35' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="font-mono text-xs font-bold text-slate-500 tabular-nums pt-0.5 w-6 shrink-0">
                      {String((isFiltered ? visibleIdx : actualIdx) + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
                        <span
                          className={`font-semibold ${
                            urgencyLabel === 'Segera'
                              ? 'text-crimson'
                              : urgencyLabel === 'Penting'
                                ? 'text-bantan'
                                : 'text-slate-600'
                          }`}
                        >
                          {urgencyLabel}
                        </span>
                        <span className="text-slate-400" aria-hidden="true">·</span>
                        <span className="text-slate-500">{a.dateLabel}</span>
                        {isFirst && (
                          <>
                            <span className="text-slate-400" aria-hidden="true">·</span>
                            <span className="font-semibold text-leaf">Tayang di Hero</span>
                          </>
                        )}
                        {a.letterNumber && (
                          <>
                            <span className="text-slate-400" aria-hidden="true">·</span>
                            <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                              {a.letterNumber}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="text-sm font-heading font-bold text-ocean leading-snug">
                        {a.title}
                      </div>
                      <div className="text-xs text-slate-600 line-clamp-2">{a.content}</div>
                      {a.attachment && (
                        <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-leaf pt-0.5">
                          <Paperclip className="w-3 h-3 shrink-0" />
                          <span>
                            {a.attachment.fileName} ({formatFileSizeLabel(a.attachment.sizeBytes)})
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0 self-end lg:self-center">
                    {!isFiltered && (
                      <div className="inline-flex items-center rounded-lg bg-[#F3F6FA] p-0.5 mr-1">
                        <button
                          type="button"
                          disabled={isFirst || Boolean(movingId) || Boolean(pinningId)}
                          onClick={() => handleMove(a.id, 'up')}
                          aria-label={`Naikkan pengumuman ${a.title}`}
                          title="Geser ke atas"
                          className="p-1.5 rounded-md text-slate-600 hover:bg-white hover:text-ocean disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isLast || Boolean(movingId) || Boolean(pinningId)}
                          onClick={() => handleMove(a.id, 'down')}
                          aria-label={`Turunkan pengumuman ${a.title}`}
                          title="Geser ke bawah"
                          className="p-1.5 rounded-md text-slate-600 hover:bg-white hover:text-ocean disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        {!isFirst && (
                          <button
                            type="button"
                            disabled={Boolean(movingId) || Boolean(pinningId)}
                            onClick={() => handlePinToTop(a)}
                            aria-label={`Sematkan ${a.title} ke urutan pertama`}
                            title="Sematkan ke urutan #1 (Hero)"
                            className="p-1.5 rounded-md text-bantan hover:bg-white disabled:opacity-30 cursor-pointer"
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setPreviewingAnn(a)}
                      aria-label={`Pratinjau surat resmi ${a.title}`}
                      title="Pratinjau Surat Resmi"
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-ocean hover:bg-slate-50 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(a)}
                      aria-label={`Duplikat pengumuman ${a.title}`}
                      title="Duplikat ke form baru"
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-ocean hover:bg-slate-50 cursor-pointer"
                    >
                      <CopyPlus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(a)}
                      aria-label={`Edit pengumuman ${a.title}`}
                      title="Edit Pengumuman"
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-bantan hover:bg-blue-50 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {confirmDeleteAnnId === a.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(a.id)}
                          className="px-2 py-1 rounded bg-crimson text-white text-[11px] font-bold cursor-pointer"
                        >
                          Yakin?
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteAnnId(null)}
                          className="px-2 py-1 rounded border border-slate-300 text-slate-600 text-[11px] font-semibold cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAnnId(a.id)}
                        aria-label={`Hapus pengumuman ${a.title}`}
                        title="Hapus"
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-crimson hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Portal-Mounted Edit Modal */}
      {editingAnn &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Edit Pengumuman"
            onClick={() => setEditingAnn(null)}
            className="fixed inset-0 z-[100] bg-ocean/75 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <form
              onSubmit={handleSaveEdit}
              onClick={(e) => e.stopPropagation()}
              className="max-w-xl w-full max-h-[90vh] overflow-y-auto rounded-2xl bg-[#FAFBFD] ring-1 ring-ocean/[0.08] p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-ocean/[0.06] pb-3">
                <div>
                  <h3 className="font-heading font-bold text-base text-ocean">
                    Edit Pengumuman &amp; Format Surat Resmi
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Kop Surat &amp; TTD Kepala Sekolah otomatis mengikuti Pengaturan CMS
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingAnn(null)}
                  aria-label="Tutup modal edit pengumuman"
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3">
                <div>
                  <label htmlFor="edit-ann-title" className="block text-xs font-semibold text-ocean mb-1">
                    Judul / Perihal Pengumuman *
                  </label>
                  <input
                    id="edit-ann-title"
                    type="text"
                    required
                    value={editingAnn.title}
                    onChange={(e) => setEditingAnn({ ...editingAnn, title: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="edit-ann-content" className="block text-xs font-semibold text-ocean mb-1">
                    Isi Ringkas Surat
                  </label>
                  <textarea
                    id="edit-ann-content"
                    rows={4}
                    value={editingAnn.content}
                    onChange={(e) => setEditingAnn({ ...editingAnn, content: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3 items-center">
                  <div>
                    <label htmlFor="edit-ann-date" className="block text-xs font-semibold text-ocean mb-1">
                      Tanggal Surat
                    </label>
                    <input
                      id="edit-ann-date"
                      type="text"
                      value={editingAnn.dateLabel}
                      onChange={(e) => setEditingAnn({ ...editingAnn, dateLabel: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-ocean sm:mt-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingAnn.isImportant}
                      onChange={(e) =>
                        setEditingAnn({ ...editingAnn, isImportant: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#165BD8]"
                    />
                    <span>Tandai Pengumuman Penting</span>
                  </label>
                </div>

                <div className="pt-3 border-t border-ocean/[0.06] space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Detail Surat Resmi &amp; Lampiran (Opsional)
                  </div>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label htmlFor="edit-ann-number" className="block text-xs font-semibold text-ocean mb-1">
                        Nomor Surat
                      </label>
                      <input
                        id="edit-ann-number"
                        type="text"
                        placeholder="Mis. 421.3/048/SMPN8-BTN/XII/2026"
                        value={editingAnn.letterNumber || ''}
                        onChange={(e) =>
                          setEditingAnn({ ...editingAnn, letterNumber: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-ann-urgency" className="block text-xs font-semibold text-ocean mb-1">
                        Sifat Surat
                      </label>
                      <select
                        id="edit-ann-urgency"
                        value={editingAnn.letterUrgency || 'Penting'}
                        onChange={(e) =>
                          setEditingAnn({
                            ...editingAnn,
                            letterUrgency: e.target.value as AnnouncementUrgency,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        {ANNOUNCEMENT_URGENCIES.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="edit-ann-recipient" className="block text-xs font-semibold text-ocean mb-1">
                      Tujuan / Kepada Yth.
                    </label>
                    <input
                      id="edit-ann-recipient"
                      type="text"
                      placeholder={DEFAULT_ANNOUNCEMENT_RECIPIENT}
                      value={editingAnn.recipient || ''}
                      onChange={(e) =>
                        setEditingAnn({ ...editingAnn, recipient: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-ocean">
                      Lampiran Surat Resmi Lengkap (PDF / JPG / PNG · Maks. 3 MB)
                    </div>
                    {editAnnAttachmentUpload ? (
                      <div className="flex items-center justify-between gap-2 rounded-lg bg-emerald-500/[0.08] px-3 py-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 text-leaf font-semibold truncate">
                          <FileText className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            Baru: {editAnnAttachmentUpload.fileName} ({formatFileSizeLabel(editAnnAttachmentUpload.sizeBytes)})
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditAnnAttachmentUpload(null)}
                          className="text-[11px] font-semibold text-crimson hover:underline shrink-0 cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : editingAnn.attachment && !editAnnRemoveAttachment ? (
                      <div className="flex items-center justify-between gap-2 rounded-lg bg-[#F3F6FA] px-3 py-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 text-ocean font-semibold truncate">
                          <Paperclip className="w-3.5 h-3.5 text-bantan shrink-0" />
                          <span className="truncate">
                            {editingAnn.attachment.fileName} ({formatFileSizeLabel(editingAnn.attachment.sizeBytes)})
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditAnnRemoveAttachment(true)}
                          className="text-[11px] font-semibold text-crimson hover:underline shrink-0 cursor-pointer"
                        >
                          Hapus Lampiran
                        </button>
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-500">
                        {editAnnRemoveAttachment
                          ? 'Lampiran lama akan dihapus saat disimpan.'
                          : 'Belum ada lampiran berkas. Pengunjung tetap dapat mencetak surat ringkas A4.'}
                      </div>
                    )}
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-dashed border-slate-300 hover:border-bantan text-xs font-semibold text-ocean cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-bantan" />
                      <span>
                        {editingAnn.attachment || editAnnAttachmentUpload
                          ? 'Ganti Berkas Lampiran'
                          : 'Unggah Berkas Lampiran'}
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="sr-only"
                        onChange={(e) => {
                          readAttachmentFile(e.target.files?.[0] || null, (u) => {
                            setEditAnnAttachmentUpload(u);
                            setEditAnnRemoveAttachment(false);
                          });
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingAnn(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-lg bg-bantan hover:bg-ocean disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                >
                  {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      <OfficialAnnouncementModal
        announcement={previewingAnn}
        settings={draft}
        principalNip={principalPublicNip}
        onClose={() => setPreviewingAnn(null)}
      />
    </div>
  );
};
