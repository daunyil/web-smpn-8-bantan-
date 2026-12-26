import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  FileImage,
  FileText,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import type { Announcement, SiteSettings } from '../types';
import {
  DEFAULT_ANNOUNCEMENT_RECIPIENT,
  formatFileSizeLabel,
} from '../lib/schoolLogic';

interface OfficialAnnouncementModalProps {
  announcement: Announcement | null;
  settings: SiteSettings;
  principalNip?: string;
  onClose: () => void;
}

export const OfficialAnnouncementModal: React.FC<OfficialAnnouncementModalProps> = ({
  announcement,
  settings,
  principalNip,
  onClose,
}) => {
  useEffect(() => {
    if (!announcement) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [announcement, onClose]);

  useEffect(() => {
    const cleanupPrintClass = () => {
      document.body.classList.remove('printing-official-letter');
    };
    window.addEventListener('afterprint', cleanupPrintClass);
    return () => {
      window.removeEventListener('afterprint', cleanupPrintClass);
      cleanupPrintClass();
    };
  }, []);

  if (!announcement) return null;

  const urgency = announcement.letterUrgency || (announcement.isImportant ? 'Penting' : 'Biasa');
  const recipient = announcement.recipient || DEFAULT_ANNOUNCEMENT_RECIPIENT;
  const attachment = announcement.attachment;
  const isImageAttachment = Boolean(attachment && attachment.mimeType.startsWith('image/'));
  const downloadHref = attachment?.downloadUrl ? `${attachment.downloadUrl}?download=1` : undefined;
  const previewHref = attachment?.downloadUrl || undefined;

  const paragraphs = announcement.content
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const handlePrint = () => {
    document.body.classList.add('printing-official-letter');
    window.print();
    window.setTimeout(() => {
      document.body.classList.remove('printing-official-letter');
    }, 1000);
  };

  const shareLines = [
    `*PENGUMUMAN RESMI ${settings.schoolName.toUpperCase()}*`,
    announcement.letterNumber ? `Nomor: ${announcement.letterNumber}` : null,
    `Perihal: ${announcement.title}`,
    `Tanggal: ${announcement.dateLabel}`,
    '',
    paragraphs[0] || announcement.content,
    attachment
      ? `\nLampiran surat resmi tersedia untuk diunduh di portal resmi ${settings.schoolName}.`
      : null,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(shareLines)}`;

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Surat Resmi: ${announcement.title}`}
      onClick={onClose}
      className="official-letter-backdrop fixed inset-0 z-[100] bg-ocean/80 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-6 overflow-y-auto animate-backdrop-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="official-letter-dialog relative w-full max-w-3xl my-auto rounded-2xl bg-slate-100 shadow-2xl overflow-hidden animate-modal-in"
      >
        {/* Top Action Bar (Non-Print) */}
        <div className="no-print px-4 sm:px-6 py-3.5 bg-ocean text-white flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-heading font-bold text-white leading-tight">
              Surat Resmi Sekolah
            </div>
            <div className="text-[11px] text-blue-200 font-mono truncate tabular-nums">
              {announcement.letterNumber || `Pengumuman · ${announcement.dateLabel}`}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {downloadHref && attachment && (
              <a
                href={downloadHref}
                download={attachment.fileName}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gold hover:bg-yellow-400 text-ocean font-heading font-bold text-xs whitespace-nowrap transition-colors"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Unduh Lampiran</span>
              </a>
            )}
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>Cetak / PDF</span>
            </button>
            <a
              href={whatsappShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold whitespace-nowrap transition-colors"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Bagikan WA</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup surat resmi"
              className="p-2 rounded-lg hover:bg-white/15 text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Sheet Container */}
        <div className="official-letter-scroll max-h-[82vh] overflow-y-auto p-3 sm:p-6">
          {/* Official Indonesian School Letter Paper Sheet */}
          <article
            id="official-letter-sheet"
            className="bg-white rounded-xl border border-slate-200 shadow-xs px-5 py-7 sm:px-11 sm:py-10 text-slate-800 space-y-6"
          >
            {/* 1. KOP SURAT DINAS OTOMATIS DARI CMS */}
            <header className="space-y-1">
              <div className="flex items-center gap-3.5 sm:gap-5 pb-3.5 border-b-[3px] border-ocean">
                <img
                  src="/assets/aistudio/image_1eeadee5.png"
                  alt={`Logo ${settings.schoolName}`}
                  referrerPolicy="no-referrer"
                  className="w-13 h-13 sm:w-16 sm:h-16 object-contain shrink-0"
                />
                <div className="flex-1 text-center pr-0 sm:pr-12">
                  <div className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-slate-700">
                    Pemerintah Kabupaten Bengkalis
                  </div>
                  <div className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em] text-slate-800">
                    Dinas Pendidikan
                  </div>
                  <h2 className="font-heading font-extrabold text-lg sm:text-xl text-ocean tracking-tight leading-snug mt-0.5 uppercase">
                    {settings.schoolName}
                  </h2>
                  <p className="text-[11px] sm:text-xs text-slate-600 leading-relaxed mt-0.5">
                    NPSN {settings.npsn} · {settings.address}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Pos-el: {settings.email}
                  </p>
                </div>
              </div>
              <div className="h-[1px] bg-ocean w-full" aria-hidden="true" />
            </header>

            {/* 2. KEPALA SURAT: NOMOR, SIFAT, LAMPIRAN, PERIHAL & TANGGAL */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-start justify-between gap-4 text-xs sm:text-sm">
              <dl className="space-y-1.5 flex-1">
                <div className="grid grid-cols-[76px_12px_1fr] items-baseline">
                  <dt className="text-slate-600">Nomor</dt>
                  <dd className="text-slate-500">:</dd>
                  <dd className="font-mono font-semibold text-ocean tabular-nums">
                    {announcement.letterNumber || 'Pengumuman Resmi Sekolah'}
                  </dd>
                </div>
                <div className="grid grid-cols-[76px_12px_1fr] items-baseline">
                  <dt className="text-slate-600">Sifat</dt>
                  <dd className="text-slate-500">:</dd>
                  <dd
                    className={`font-semibold ${
                      urgency === 'Segera'
                        ? 'text-crimson'
                        : urgency === 'Penting'
                          ? 'text-bantan'
                          : 'text-slate-800'
                    }`}
                  >
                    {urgency}
                  </dd>
                </div>
                <div className="grid grid-cols-[76px_12px_1fr] items-baseline">
                  <dt className="text-slate-600">Lampiran</dt>
                  <dd className="text-slate-500">:</dd>
                  <dd className="text-slate-800">
                    {attachment
                      ? `1 (satu) berkas — ${attachment.fileName}`
                      : '—'}
                  </dd>
                </div>
                <div className="grid grid-cols-[76px_12px_1fr] items-baseline">
                  <dt className="text-slate-600">Perihal</dt>
                  <dd className="text-slate-500">:</dd>
                  <dd className="font-heading font-bold text-ocean leading-snug">
                    {announcement.title}
                  </dd>
                </div>
              </dl>

              <div className="text-xs sm:text-sm text-slate-700 sm:text-right shrink-0 tabular-nums">
                Desa Muntai, {announcement.dateLabel}
              </div>
            </div>

            {/* 3. TUJUAN (YTH.) */}
            <div className="text-xs sm:text-sm text-slate-800 leading-relaxed pt-1">
              <div>Kepada Yth.</div>
              <div className="font-semibold text-ocean">{recipient}</div>
              <div>di Tempat</div>
            </div>

            {/* 4. SALAM PEMBUKA, ISI RINGKAS & PENUTUP */}
            <div className="space-y-3.5 text-sm sm:text-[15px] text-slate-700 leading-relaxed max-w-[68ch]">
              <p className="italic text-slate-700">
                Assalamu’alaikum Warahmatullahi Wabarakatuh,
              </p>

              {paragraphs.length > 0 ? (
                paragraphs.map((para, idx) => (
                  <p key={idx} className="whitespace-pre-line">
                    {para}
                  </p>
                ))
              ) : (
                <p>
                  Informasi resmi terkait {announcement.title} disampaikan oleh pihak{' '}
                  {settings.schoolName}. Silakan mengunduh lampiran surat resmi di bawah ini untuk membaca rincian lengkap.
                </p>
              )}

              <p>
                Demikian pengumuman ini kami sampaikan untuk menjadi perhatian dan dilaksanakan sebagaimana mestinya. Atas perhatian serta kerja sama Bapak/Ibu, kami ucapkan terima kasih.
              </p>

              <p className="italic text-slate-700">
                Wassalamu’alaikum Warahmatullahi Wabarakatuh.
              </p>
            </div>

            {/* 5. BLOK PENGESAHAN / TTD KEPALA SEKOLAH OTOMATIS DARI CMS */}
            <div className="pt-4 flex justify-end">
              <div className="w-full sm:w-64 text-xs sm:text-sm text-slate-800 space-y-1">
                <div className="text-slate-600">Ditetapkan di Desa Muntai</div>
                <div className="font-semibold text-ocean">
                  {settings.principalTitle || `Kepala ${settings.schoolName}`},
                </div>
                <div className="h-14 sm:h-16 flex items-end pb-1">
                  <span className="text-[10px] font-mono text-slate-400 print:text-transparent select-none">
                    Diterbitkan resmi melalui Portal {settings.schoolName}
                  </span>
                </div>
                <div className="font-heading font-bold text-ocean underline underline-offset-4">
                  {settings.principalName}
                </div>
                {principalNip ? (
                  <div className="font-mono text-xs text-slate-600 tabular-nums">
                    NIP. {principalNip}
                  </div>
                ) : (
                  <div className="font-mono text-xs text-slate-500 tabular-nums">
                    NPSN. {settings.npsn}
                  </div>
                )}
              </div>
            </div>

            {/* 6. LAMPIRAN SURAT RESMI RINCI (OPSIONAL · NON-PRINT) */}
            {attachment && downloadHref ? (
              <div className="no-print pt-6 border-t border-slate-200 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200 p-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-ocean/8 text-ocean flex items-center justify-center shrink-0">
                      {isImageAttachment ? (
                        <FileImage className="w-5 h-5" />
                      ) : (
                        <FileText className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-ocean">
                        Lampiran Surat Resmi Lengkap
                      </div>
                      <div className="text-xs sm:text-sm font-medium text-slate-700 truncate">
                        {attachment.fileName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                        {attachment.mimeType === 'application/pdf' ? 'Dokumen PDF' : 'Gambar Surat'} ·{' '}
                        {formatFileSizeLabel(attachment.sizeBytes)}
                      </div>
                    </div>
                  </div>
                  <a
                    href={downloadHref}
                    download={attachment.fileName}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-bantan hover:bg-ocean text-white font-heading font-bold text-xs whitespace-nowrap transition-colors shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    <span>Unduh Lampiran Surat</span>
                  </a>
                </div>

                {isImageAttachment && previewHref && (
                  <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50 p-2">
                    <img
                      src={previewHref}
                      alt={`Lampiran surat ${announcement.title}`}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-[420px] object-contain rounded-lg"
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="no-print pt-5 border-t border-slate-100 text-xs text-slate-500">
                Pengumuman ini disajikan dalam format surat ringkas. Gunakan tombol{' '}
                <strong className="text-ocean">Cetak / PDF</strong> di bagian atas apabila ingin menyimpan versi cetak A4.
              </div>
            )}
          </article>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
