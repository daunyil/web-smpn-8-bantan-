import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Inbox,
  MessageSquareWarning,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import type {
  ComplaintCategory,
  ComplaintStatus,
  SchoolComplaint,
  StaffRole,
} from '../../types';
import { apiRequest } from '../../lib/api';
import { COMPLAINT_CATEGORIES } from '../../lib/schoolLogic';

interface AdminComplaintsPanelProps {
  token: string;
  userRoles: StaffRole[];
  complaints: SchoolComplaint[];
  onRefresh: () => Promise<void>;
}

const STATUS_META: Record<
  ComplaintStatus,
  { label: string; dotClass: string; textClass: string; activeBtnClass: string }
> = {
  BARU: {
    label: 'Baru',
    dotClass: 'bg-crimson',
    textClass: 'text-crimson',
    activeBtnClass: 'bg-crimson text-white border-crimson',
  },
  DIPROSES: {
    label: 'Diproses',
    dotClass: 'bg-amber-500',
    textClass: 'text-amber-700',
    activeBtnClass: 'bg-amber-600 text-white border-amber-600',
  },
  SELESAI: {
    label: 'Selesai',
    dotClass: 'bg-leaf',
    textClass: 'text-leaf',
    activeBtnClass: 'bg-leaf text-white border-leaf',
  },
};

function formatDateTimeId(iso?: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

function buildSafeWhatsAppHref(rawContact?: string): string | null {
  if (!rawContact) return null;
  let digits = rawContact.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 16) return null;
  if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  }
  return `https://wa.me/${digits}`;
}

export const AdminComplaintsPanel: React.FC<AdminComplaintsPanelProps> = ({
  token,
  userRoles,
  complaints,
  onRefresh,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | ComplaintStatus>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ComplaintCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(() => complaints[0]?.id ?? '');
  const replyPanelRef = useRef<HTMLDivElement | null>(null);

  const handleSelectTicketMobile = (id: string) => {
    setSelectedId(id);
    window.setTimeout(() => {
      replyPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const [draftStatus, setDraftStatus] = useState<ComplaintStatus>('DIPROSES');
  const [draftResponse, setDraftResponse] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const canDelete =
    userRoles.includes('SUPER_ADMIN') || userRoles.includes('KEPALA_SEKOLAH');

  const counts = useMemo(() => {
    let baru = 0;
    let diproses = 0;
    let selesai = 0;
    for (const c of complaints) {
      if (c.status === 'BARU') baru += 1;
      else if (c.status === 'DIPROSES') diproses += 1;
      else if (c.status === 'SELESAI') selesai += 1;
    }
    return { all: complaints.length, BARU: baru, DIPROSES: diproses, SELESAI: selesai };
  }, [complaints]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        c.ticketCode.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.reporterName.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [complaints, statusFilter, categoryFilter, searchQuery]);

  const selectedTicket = useMemo(() => {
    if (!filtered.length) return null;
    return filtered.find((c) => c.id === selectedId) ?? filtered[0];
  }, [filtered, selectedId]);

  useEffect(() => {
    if (!selectedTicket) return;
    if (selectedTicket.id !== selectedId) {
      setSelectedId(selectedTicket.id);
    }
    setDraftStatus(selectedTicket.status);
    setDraftResponse(selectedTicket.adminResponse || '');
    setConfirmDeleteId(null);
    setFeedback(null);
  }, [selectedTicket?.id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    setFeedback(null);

    const trimmedResponse = draftResponse.trim();
    if (draftStatus === 'SELESAI' && trimmedResponse.length < 5) {
      setFeedback({
        type: 'error',
        text: 'Tuliskan tanggapan resmi sekolah minimal 5 karakter sebelum menandai tiket Selesai.',
      });
      return;
    }

    setSaving(true);
    try {
      await apiRequest(`/api/admin/complaints/${encodeURIComponent(selectedTicket.id)}`, {
        method: 'PUT',
        token,
        body: {
          status: draftStatus,
          adminResponse: trimmedResponse,
        },
      });
      await onRefresh();
      setFeedback({
        type: 'success',
        text: `Tiket ${selectedTicket.ticketCode} diperbarui (${STATUS_META[draftStatus].label}). Pelapor dapat langsung memantau tanggapan lewat kode tiket.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memperbarui tiket pengaduan.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (ticket: SchoolComplaint) => {
    setDeleting(true);
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/complaints/${encodeURIComponent(ticket.id)}`, {
        method: 'DELETE',
        token,
      });
      setConfirmDeleteId(null);
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menghapus tiket pengaduan.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const waHref = selectedTicket ? buildSafeWhatsAppHref(selectedTicket.reporterContact) : null;

  return (
    <div className="space-y-6 lg:space-y-4">
      {/* Header & Filter Bar */}
      <section className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 lg:p-4 space-y-4 lg:space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="font-heading font-bold text-lg text-ocean flex items-center gap-2">
              <MessageSquareWarning className="w-5 h-5 text-bantan" />
              <span>Tindak Lanjut Pengaduan & Aspirasi</span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Kelola laporan wali murid, siswa, dan masyarakat. Tanggapan resmi tampil di pelacakan kode tiket tanpa membuka kontak pribadi pelapor.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs shrink-0">
            <div className="text-right">
              <div className="text-slate-500">Perlu Ditindaklanjuti</div>
              <div className="font-mono font-bold text-base text-crimson tabular-nums">
                {counts.BARU} Baru · {counts.DIPROSES} Diproses
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center gap-3 pt-2 border-t border-slate-100">
          {/* Segmented Status Filter */}
          <div
            role="tablist"
            aria-label="Filter status pengaduan"
            className="inline-flex flex-wrap rounded-lg bg-[#E9EFF6] p-1 gap-1"
          >
            {(
              [
                { id: 'ALL', label: 'Semua', count: counts.all },
                { id: 'BARU', label: 'Baru', count: counts.BARU },
                { id: 'DIPROSES', label: 'Diproses', count: counts.DIPROSES },
                { id: 'SELESAI', label: 'Selesai', count: counts.SELESAI },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-ocean shadow-xs'
                      : 'text-slate-600 hover:text-ocean'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="ml-1.5 font-mono text-[11px] text-slate-500 tabular-nums">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 lg:ml-auto flex-1 lg:max-w-md">
            <select
              aria-label="Filter kategori pengaduan"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | ComplaintCategory)}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 focus:outline-none focus:border-bantan"
            >
              <option value="ALL">Semua Kategori</option>
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode tiket, judul, pelapor..."
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-bantan"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace */}
      <section className="grid lg:grid-cols-12 gap-6 lg:gap-4 items-start">
        {/* Left: Structured Ticket Table */}
        <div className="lg:col-span-7 rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-10 lg:p-6 text-center space-y-2">
              <Inbox className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-semibold text-ocean">Tidak ada tiket ditemukan</div>
              <p className="text-xs text-slate-500">
                Ubah filter status, kategori, atau kata kunci pencarian untuk melihat laporan lain.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile-First Stacked Ticket Cards (< md) */}
              <div className="md:hidden divide-y divide-ocean/[0.06]">
                {filtered.map((item) => {
                  const isSelected = selectedTicket?.id === item.id;
                  const meta = STATUS_META[item.status];
                  return (
                    <article
                      key={item.id}
                      onClick={() => handleSelectTicketMobile(item.id)}
                      className={`p-4 space-y-2.5 cursor-pointer transition-colors ${
                        isSelected ? 'bg-blue-50/75' : 'active:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0">
                          <div className="font-mono text-[11px] font-bold text-ocean tabular-nums">
                            {item.ticketCode}
                            <span className="font-sans font-normal text-slate-500">
                              {' · '}
                              {formatDateTimeId(item.createdAt)}
                            </span>
                          </div>
                          <h3 className="font-semibold text-sm text-slate-900 leading-snug mt-0.5">
                            {item.subject}
                          </h3>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-semibold shrink-0 ${meta.textClass}`}
                        >
                          <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                          <span>{meta.label}</span>
                        </span>
                      </div>

                      <div className="text-xs text-slate-500">
                        {item.category} · {item.isAnonymous ? 'Pelapor Anonim' : item.reporterName} (
                        {item.reporterRole})
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectTicketMobile(item.id);
                        }}
                        className={`w-full min-h-[42px] px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-ocean text-white'
                            : 'bg-bantan active:bg-ocean text-white'
                        }`}
                      >
                        {isSelected ? 'Lihat / Balas Tiket di Bawah' : 'Tanggapi Tiket'}
                      </button>
                    </article>
                  );
                })}
              </div>

              {/* Desktop Ticket Table (>= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#E9EFF6]/70 border-b border-ocean/[0.06] text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <th className="py-3 px-4 lg:py-2.5 lg:px-3">Tiket & Tanggal</th>
                    <th className="py-3 px-4 lg:py-2.5 lg:px-3">Laporan & Pelapor</th>
                    <th className="py-3 px-4 lg:py-2.5 lg:px-3">Status</th>
                    <th className="py-3 px-4 lg:py-2.5 lg:px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ocean/[0.06] text-xs">
                  {filtered.map((item) => {
                    const isSelected = selectedTicket?.id === item.id;
                    const meta = STATUS_META[item.status];
                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedId(item.id)}
                        className={`transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50/70'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3.5 px-4 lg:py-2.5 lg:px-3 align-top whitespace-nowrap">
                          <div className="font-mono font-bold text-ocean tabular-nums">
                            {item.ticketCode}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                            {formatDateTimeId(item.createdAt)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 lg:py-2.5 lg:px-3 align-top min-w-[200px]">
                          <div className="font-semibold text-slate-900 line-clamp-2">
                            {item.subject}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1">
                            {item.category} · {item.isAnonymous ? 'Pelapor Anonim' : item.reporterName} ({item.reporterRole})
                          </div>
                        </td>
                        <td className="py-3.5 px-4 lg:py-2.5 lg:px-3 align-top whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 font-semibold ${meta.textClass}`}>
                            <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                            <span>{meta.label}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 lg:py-2.5 lg:px-3 align-top text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedId(item.id);
                            }}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-ocean text-white'
                                : 'border border-slate-300 text-ocean hover:border-ocean'
                            }`}
                          >
                            {isSelected ? 'Dibuka' : 'Tindak Lanjuti'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Right: Ticket Detail & Official Response Form */}
        <div
          ref={replyPanelRef}
          className="scroll-mt-18 lg:col-span-5 rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 lg:p-4 space-y-5 lg:space-y-3.5 lg:sticky lg:top-18"
        >
          {!selectedTicket ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Pilih salah satu tiket di daftar sebelah kiri untuk melihat detail laporan dan memberikan tanggapan resmi.
            </div>
          ) : (
            <>
              {/* Ticket Header */}
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-sm font-bold text-ocean tabular-nums">
                      {selectedTicket.ticketCode}
                    </span>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs font-semibold text-bantan">
                      {selectedTicket.category}
                    </span>
                  </div>
                  <h2 className="font-heading font-bold text-base text-slate-900 leading-snug">
                    {selectedTicket.subject}
                  </h2>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Masuk: {formatDateTimeId(selectedTicket.createdAt)}</span>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold shrink-0 ${STATUS_META[selectedTicket.status].textClass}`}
                >
                  <span className={`w-2 h-2 rounded-full ${STATUS_META[selectedTicket.status].dotClass}`} />
                  <span>{STATUS_META[selectedTicket.status].label}</span>
                </span>
              </div>

              {/* Reporter Info (Private Contact visible only here to staff) */}
              <div className="rounded-lg bg-[#F3F6FA] p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-ocean">
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    <span>
                      {selectedTicket.isAnonymous
                        ? 'Pelapor Anonim'
                        : selectedTicket.reporterName}
                    </span>
                  </span>
                  <span className="text-[11px] text-slate-500">{selectedTicket.reporterRole}</span>
                </div>

                {selectedTicket.reporterContact ? (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-ocean/[0.06]">
                    <div className="flex items-center gap-1.5 text-slate-700 min-w-0">
                      <Phone className="w-3.5 h-3.5 text-leaf shrink-0" />
                      <span className="font-mono font-semibold tabular-nums truncate">
                        {selectedTicket.reporterContact}
                      </span>
                      <span className="text-[10px] text-slate-500">(Privat staf)</span>
                    </div>
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-leaf hover:underline shrink-0"
                      >
                        <span>Hubungi WA</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-500 pt-1 border-t border-ocean/[0.06]">
                    Pelapor tidak mencantumkan nomor kontak; komunikasi melalui kode tiket.
                  </div>
                )}
              </div>

              {/* Message Body */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Isi Laporan / Aspirasi
                </div>
                <div className="rounded-lg bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-3.5 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {selectedTicket.message}
                </div>
              </div>

              {/* Staff Follow-Up Form */}
              <form onSubmit={handleSave} className="space-y-4 pt-3 border-t border-slate-100">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-ocean">
                    Status Penanganan Tiket
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['BARU', 'DIPROSES', 'SELESAI'] as ComplaintStatus[]).map((st) => {
                      const active = draftStatus === st;
                      const meta = STATUS_META[st];
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setDraftStatus(st)}
                          className={`py-2 px-2.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                            active
                              ? meta.activeBtnClass
                              : 'border-slate-300 bg-white text-slate-700 hover:border-ocean'
                          }`}
                        >
                          {meta.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="admin-complaint-response"
                      className="text-xs font-semibold text-ocean"
                    >
                      Tanggapan Resmi Sekolah
                    </label>
                    <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                      {draftResponse.length}/1500
                    </span>
                  </div>
                  <textarea
                    id="admin-complaint-response"
                    rows={4}
                    maxLength={1500}
                    value={draftResponse}
                    onChange={(e) => setDraftResponse(e.target.value)}
                    placeholder="Tuliskan hasil verifikasi, tindakan yang dilakukan sekolah, atau jawaban resmi untuk pelapor..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-bantan resize-y"
                  />
                  <p className="text-[11px] text-slate-500">
                    Tanggapan ini akan tampil secara transparan saat pelapor mengecek kode tiket{' '}
                    <span className="font-mono font-semibold text-ocean">
                      {selectedTicket.ticketCode}
                    </span>
                    .
                  </p>
                </div>

                {feedback && (
                  <div
                    role="status"
                    className={`rounded-lg px-3.5 py-2.5 text-xs flex items-start gap-2 ${
                      feedback.type === 'success'
                        ? 'bg-emerald-500/[0.08] text-emerald-800'
                        : 'bg-crimson/[0.08] text-crimson'
                    }`}
                  >
                    {feedback.type === 'success' && (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-leaf" />
                    )}
                    <span>{feedback.text}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-bantan hover:bg-ocean disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{saving ? 'Menyimpan...' : 'Simpan Status & Tanggapan Resmi'}</span>
                </button>
              </form>

              {/* Audit Metadata & Role-Gated Inline Delete */}
              <div className="pt-3 border-t border-slate-100 flex flex-col gap-3">
                {selectedTicket.respondedBy && (
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <ShieldCheck className="w-3.5 h-3.5 text-leaf shrink-0" />
                    <span>
                      Terakhir ditanggapi oleh{' '}
                      <strong className="text-slate-700">{selectedTicket.respondedBy}</strong> ·{' '}
                      {formatDateTimeId(selectedTicket.respondedAt)}
                    </span>
                  </div>
                )}

                {canDelete && (
                  <div className="flex items-center justify-between gap-2">
                    {confirmDeleteId === selectedTicket.id ? (
                      <div className="w-full rounded-lg bg-crimson/[0.08] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-crimson">
                          Hapus permanen tiket {selectedTicket.ticketCode}?
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={deleting}
                            className="px-2.5 py-1 rounded-md border border-slate-300 bg-white text-slate-700 font-semibold cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(selectedTicket)}
                            disabled={deleting}
                            className="px-2.5 py-1 rounded-md bg-crimson text-white font-semibold cursor-pointer disabled:opacity-60"
                          >
                            {deleting ? 'Menghapus...' : 'Ya, Hapus'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(selectedTicket.id)}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 hover:text-crimson transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus Tiket (Spam / Duplikat)</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
};
