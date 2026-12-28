import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type {
  ComplaintCategory,
  ComplaintReporterRole,
  ComplaintStatus,
  PublicComplaintTicket,
  SiteSettings,
} from '../types';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_REPORTER_ROLES,
  normalizeComplaintTicketCode,
} from '../lib/schoolLogic';
import { apiRequest, ApiError } from '../lib/api';
import type { AppView } from './SchoolNavbar';

interface ComplaintsPageProps {
  settings: SiteSettings;
  onNavigate: (view: AppView, hash?: string) => void;
}

const STATUS_META: Record<
  ComplaintStatus,
  { label: string; step: 1 | 2 | 3; textClass: string; desc: string }
> = {
  BARU: {
    label: 'Diterima',
    step: 1,
    textClass: 'text-bantan',
    desc: 'Laporan telah masuk ke sistem dan menunggu peninjauan staf sekolah.',
  },
  DIPROSES: {
    label: 'Sedang Ditindaklanjuti',
    step: 2,
    textClass: 'text-amber-700',
    desc: 'Pihak sekolah sedang menindaklanjuti laporan bersama unit terkait.',
  },
  SELESAI: {
    label: 'Selesai Ditanggapi',
    step: 3,
    textClass: 'text-leaf',
    desc: 'Laporan telah ditindaklanjuti dan tanggapan resmi sekolah telah diterbitkan.',
  },
};

function formatDateId(iso?: string): string {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const ComplaintsPage: React.FC<ComplaintsPageProps> = ({ settings, onNavigate }) => {
  const [category, setCategory] = useState<ComplaintCategory>('Akademik');
  const [reporterRole, setReporterRole] = useState<ComplaintReporterRole>('Orang Tua / Wali');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [reporterName, setReporterName] = useState('');
  const [reporterContact, setReporterContact] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [createdTicket, setCreatedTicket] = useState<PublicComplaintTicket | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const [trackInput, setTrackInput] = useState('');
  const [tracking, setTracking] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [trackedTicket, setTrackedTicket] = useState<PublicComplaintTicket | null>(null);

  const waAdminHref = `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(
    `Assalamu'alaikum Admin / TU ${settings.schoolName}, saya ingin berkonsultasi terkait layanan sekolah.`
  )}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ ticket: PublicComplaintTicket }>('/api/public/complaints', {
        method: 'POST',
        body: {
          category,
          reporterRole,
          isAnonymous,
          reporterName: isAnonymous ? '' : reporterName,
          reporterContact,
          subject,
          message,
        },
      });
      setCreatedTicket(res.ticket);
      setTrackedTicket(res.ticket);
      setTrackInput(res.ticket.ticketCode);
      setTrackError('');
      setSubject('');
      setMessage('');
      if (!isAnonymous) {
        setReporterName('');
      }
      setReporterContact('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err instanceof ApiError
          ? err.message
          : 'Gagal mengirim laporan. Periksa kembali isian formulir dan coba lagi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const performTrack = async (rawCode: string) => {
    const clean = normalizeComplaintTicketCode(rawCode);
    if (!clean) {
      setTrackError('Masukkan kode tiket terlebih dahulu (contoh: ADU-2026-001).');
      return;
    }
    setTrackError('');
    setTracking(true);
    try {
      const res = await apiRequest<{ ticket: PublicComplaintTicket }>(
        `/api/public/complaints/track?ticket=${encodeURIComponent(clean)}`
      );
      setTrackedTicket(res.ticket);
      setTrackInput(res.ticket.ticketCode);
    } catch (err) {
      setTrackedTicket(null);
      setTrackError(
        err instanceof ApiError
          ? err.message
          : 'Kode tiket tidak ditemukan. Periksa kembali penulisan kode tiket Anda.'
      );
    } finally {
      setTracking(false);
    }
  };

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performTrack(trackInput);
  };

  const handleCopyTicket = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore clipboard restrictions in non-HTTPS contexts
    }
  };

  const activeStatusMeta = trackedTicket ? STATUS_META[trackedTicket.status] : null;

  return (
    <main className="pt-20 lg:pt-22 pb-10 lg:pb-12 bg-[#F3F6FA] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 lg:space-y-5">
        {/* Clean Editorial Header */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-ocean/[0.08] pb-6 lg:pb-4">
          <div className="space-y-2 lg:space-y-1.5 max-w-2xl">
            <p className="text-xs sm:text-sm font-bold text-bantan">
              Layanan Pengaduan & Aspirasi · {settings.schoolName}
            </p>
            <h1 className="font-heading text-2xl sm:text-4xl lg:text-3xl font-extrabold text-ocean leading-tight [text-wrap:balance]">
              Pengaduan Wali Murid & Siswa
            </h1>
            <p className="text-sm sm:text-base lg:text-sm text-slate-600 leading-relaxed">
              Sampaikan keluhan, masukan, atau apresiasi secara resmi. Setiap laporan mendapat kode tiket untuk memantau tanggapan sekolah.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('cek-siswa')}
              className="px-4 py-2.5 lg:py-2 rounded-lg bg-[#FAFBFD] border border-slate-300 hover:border-ocean text-ocean text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors"
            >
              Portal Wali Murid
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 lg:py-2 rounded-lg text-slate-600 hover:text-ocean text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Beranda</span>
            </button>
          </div>
        </header>

        {/* Main 2-Column Asymmetric Grid */}
        <div className="grid lg:grid-cols-12 gap-6 lg:gap-5 items-start">
          {/* Left (7 cols): Formulir Pengaduan & Aspirasi */}
          <section className="lg:col-span-7 rounded-2xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-6 sm:p-8 lg:p-5 xl:p-6 space-y-6 lg:space-y-4">
            <div className="space-y-1">
              <h2 className="font-heading text-lg sm:text-xl lg:text-lg font-bold text-ocean">
                Kirim Laporan atau Aspirasi Baru
              </h2>
              <p className="text-xs sm:text-sm lg:text-xs text-slate-500">
                Laporan masuk langsung ke Dashboard Admin sekolah. Nomor kontak bersifat privat untuk tindak lanjut staf.
              </p>
            </div>

            {createdTicket && (
              <div
                role="status"
                className="rounded-xl bg-emerald-500/[0.08] p-5 lg:p-4 space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-leaf shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <div className="font-heading font-bold text-sm text-ocean">
                      Laporan Berhasil Diterima
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      Simpan kode tiket berikut untuk memantau status dan tanggapan resmi dari pihak sekolah:
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="font-mono text-lg sm:text-xl font-extrabold text-ocean tracking-tight tabular-nums">
                    {createdTicket.ticketCode}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyTicket(createdTicket.ticketCode)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FAFBFD] border border-emerald-300 hover:border-leaf text-leaf text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCode ? 'Kode Disalin' : 'Salin Kode Tiket'}</span>
                  </button>
                </div>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="rounded-xl bg-crimson/[0.08] p-4 lg:p-3 flex items-start gap-2.5 text-sm text-crimson"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 lg:space-y-3">
              <div className="grid sm:grid-cols-2 gap-4 lg:gap-3.5">
                <div>
                  <label htmlFor="cmp-category" className="block text-xs font-semibold text-ocean mb-1.5 lg:mb-1">
                    Kategori Layanan *
                  </label>
                  <select
                    id="cmp-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                    className="w-full px-3.5 py-2.5 lg:py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
                  >
                    {COMPLAINT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="cmp-role" className="block text-xs font-semibold text-ocean mb-1.5 lg:mb-1">
                    Status Pelapor *
                  </label>
                  <select
                    id="cmp-role"
                    value={reporterRole}
                    onChange={(e) => setReporterRole(e.target.value as ComplaintReporterRole)}
                    className="w-full px-3.5 py-2.5 lg:py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
                  >
                    {COMPLAINT_REPORTER_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm text-slate-700 font-medium cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-bantan focus:ring-bantan"
                />
                <span>Kirim secara Anonim (identitas nama disembunyikan)</span>
              </label>

              <div className="grid sm:grid-cols-2 gap-4 lg:gap-3.5">
                <div>
                  <label htmlFor="cmp-name" className="block text-xs font-semibold text-ocean mb-1.5 lg:mb-1">
                    Nama Lengkap {isAnonymous ? '(Opsional / Anonim)' : '*'}
                  </label>
                  <input
                    id="cmp-name"
                    type="text"
                    required={!isAnonymous}
                    disabled={isAnonymous}
                    value={isAnonymous ? 'Pelapor Anonim' : reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    placeholder="Contoh: Bapak Ahmad / Ibu Sari"
                    className="w-full px-3.5 py-2.5 lg:py-2 rounded-lg border border-slate-300 bg-white text-sm disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:border-bantan"
                  />
                </div>

                <div>
                  <label htmlFor="cmp-contact" className="block text-xs font-semibold text-ocean mb-1.5 lg:mb-1">
                    No. WhatsApp (Opsional · Privat)
                  </label>
                  <input
                    id="cmp-contact"
                    type="tel"
                    inputMode="tel"
                    value={reporterContact}
                    onChange={(e) => setReporterContact(e.target.value)}
                    placeholder="Contoh: 08127695xxxx"
                    className="w-full px-3.5 py-2.5 lg:py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cmp-subject" className="block text-xs font-semibold text-ocean mb-1.5 lg:mb-1">
                  Judul Singkat Laporan *
                </label>
                <input
                  id="cmp-subject"
                  type="text"
                  required
                  minLength={5}
                  maxLength={120}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Contoh: Usulan jadwal bimbingan belajar kelas IX"
                  className="w-full px-3.5 py-2.5 lg:py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-bantan"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5 lg:mb-1">
                  <label htmlFor="cmp-message" className="block text-xs font-semibold text-ocean">
                    Uraian Laporan / Aspirasi *
                  </label>
                  <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {message.length}/1500
                  </span>
                </div>
                <textarea
                  id="cmp-message"
                  required
                  minLength={15}
                  maxLength={1500}
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Jelaskan kronologi, lokasi/kelas terkait, atau saran perbaikan dengan jelas agar sekolah dapat segera menindaklanjuti."
                  className="w-full px-3.5 py-2.5 lg:py-2 lg:h-28 rounded-lg border border-slate-300 bg-white text-sm leading-relaxed focus:outline-none focus:border-bantan resize-y"
                />
              </div>

              <div className="pt-2 lg:pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck className="w-4 h-4 text-leaf shrink-0" />
                  <span>Kontak pelapor tidak pernah ditampilkan pada halaman publik.</span>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 lg:px-5 lg:py-2.5 rounded-lg bg-bantan hover:bg-ocean disabled:opacity-60 text-white font-heading font-bold text-sm whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Mengirim Laporan...' : 'Kirim & Dapatkan Kode Tiket'}</span>
                </button>
              </div>
            </form>
          </section>

          {/* Right (5 cols): Lacak Status Tiket + Kontak Cepat TU */}
          <aside className="lg:col-span-5 space-y-5 lg:space-y-4">
            <section className="rounded-2xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-6 lg:p-5 space-y-5 lg:space-y-3.5">
              <div className="space-y-1">
                <h2 className="font-heading text-lg lg:text-base font-bold text-ocean">
                  Lacak Status Kode Tiket
                </h2>
                <p className="text-xs sm:text-sm lg:text-xs text-slate-500">
                  Masukkan kode tiket Anda untuk memeriksa progres penanganan dan tanggapan resmi sekolah.
                </p>
              </div>

              <form onSubmit={handleTrackSubmit} className="flex gap-2">
                <input
                  type="text"
                  aria-label="Kode tiket pengaduan"
                  value={trackInput}
                  onChange={(e) => setTrackInput(e.target.value)}
                  placeholder="Contoh: ADU-2026-001"
                  className="flex-1 min-w-0 px-3.5 py-2.5 lg:py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono uppercase tabular-nums focus:outline-none focus:border-bantan"
                />
                <button
                  type="submit"
                  disabled={tracking}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 lg:py-2 rounded-lg bg-ocean hover:bg-bantan disabled:opacity-60 text-white font-heading font-bold text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <Search className="w-4 h-4" />
                  <span>{tracking ? 'Mencari...' : 'Cek'}</span>
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>Contoh uji:</span>
                <button
                  type="button"
                  onClick={() => performTrack('ADU-2026-001')}
                  className="font-mono font-semibold text-bantan hover:underline cursor-pointer tabular-nums"
                >
                  ADU-2026-001
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => performTrack('ADU-2026-002')}
                  className="font-mono font-semibold text-bantan hover:underline cursor-pointer tabular-nums"
                >
                  ADU-2026-002
                </button>
              </div>

              {trackError && (
                <div
                  role="alert"
                  className="rounded-xl bg-crimson/[0.08] p-3.5 lg:p-3 text-xs sm:text-sm text-crimson flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{trackError}</span>
                </div>
              )}

              {trackedTicket && activeStatusMeta && (
                <div className="pt-4 lg:pt-3 border-t border-ocean/[0.06] space-y-4 lg:space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-xs font-mono text-slate-500 tabular-nums">
                        {trackedTicket.ticketCode} · {trackedTicket.category}
                      </div>
                      <h3 className="font-heading font-bold text-base text-ocean leading-snug">
                        {trackedTicket.subject}
                      </h3>
                    </div>
                    <span className={`text-xs font-bold whitespace-nowrap shrink-0 ${activeStatusMeta.textClass}`}>
                      {activeStatusMeta.label}
                    </span>
                  </div>

                  {/* Clean 3-Stage Progress Indicator */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {(
                      [
                        { step: 1, label: 'Diterima' },
                        { step: 2, label: 'Diproses' },
                        { step: 3, label: 'Selesai' },
                      ] as const
                    ).map((stage) => {
                      const reached = activeStatusMeta.step >= stage.step;
                      return (
                        <div key={stage.step} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full ${
                              reached ? 'bg-bantan' : 'bg-slate-200'
                            }`}
                          />
                          <div
                            className={`text-[11px] font-semibold ${
                              reached ? 'text-ocean' : 'text-slate-400'
                            }`}
                          >
                            {stage.step}. {stage.label}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="text-xs text-slate-500 leading-relaxed">
                    Pelapor: <strong className="text-slate-700">{trackedTicket.reporterLabel}</strong> ({trackedTicket.reporterRole}) · Masuk {formatDateId(trackedTicket.createdAt)}
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed bg-[#F3F6FA] rounded-xl p-3.5">
                    {trackedTicket.message}
                  </p>

                  {/* Official School Response */}
                  <div className="space-y-1.5 pt-1">
                    <div className="text-xs font-bold text-ocean">Tanggapan Resmi Sekolah</div>
                    {trackedTicket.adminResponse ? (
                      <div className="rounded-xl bg-emerald-500/[0.08] p-4 space-y-2">
                        <p className="text-sm text-slate-800 leading-relaxed">
                          {trackedTicket.adminResponse}
                        </p>
                        <div className="text-[11px] text-slate-500">
                          {trackedTicket.respondedBy || 'Tim Sekolah'} · {formatDateId(trackedTicket.respondedAt || trackedTicket.updatedAt)}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {activeStatusMeta.desc}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Compact Direct WhatsApp Contact Box */}
            <section className="rounded-2xl bg-ocean text-white p-6 lg:p-5 space-y-3 lg:space-y-2.5">
              <div className="text-xs font-bold text-gold">Butuh Respon Cepat / Mendesak?</div>
              <h3 className="font-heading font-bold text-base leading-snug">
                Hubungi Admin & Tata Usaha Sekolah Langsung
              </h3>
              <p className="text-xs text-blue-100/90 leading-relaxed">
                Untuk keperluan surat keterangan, lupa NISN, atau kendala mendesak pada jam kerja, Anda dapat langsung menghubungi TU via WhatsApp.
              </p>
              <a
                href={waAdminHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 lg:py-2 rounded-lg bg-gold hover:bg-yellow-400 text-ocean font-heading font-bold text-xs whitespace-nowrap transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chat WhatsApp TU ({settings.whatsapp.replace(/^62/, '0')})</span>
              </a>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
};
