import React from 'react';
import { BellRing, CheckCircle2, ChevronRight, FileText, Paperclip, X } from 'lucide-react';
import type { SiteSettings } from '../../types/cms';
import type { PushNotificationRecord } from '../../types/finance';
import type {
  Announcement,
  GalleryItem,
  MadingArticle,
  SchoolEvent,
} from '../../types/public';
import { formatEventDateParts } from '../../lib/schoolLogic';
import { SafeImage } from './landingPrimitives';

export const GalleryLightboxModal: React.FC<{
  item: GalleryItem | null;
  onClose: () => void;
}> = ({ item, onClose }) => {
  if (!item) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-ocean/90 backdrop-blur-sm flex items-center justify-center p-4 animate-backdrop-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-w-4xl w-full bg-[#FAFBFD] rounded-2xl overflow-hidden shadow-2xl animate-modal-in"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pratinjau galeri"
          className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-ocean/85 hover:bg-ocean text-white flex items-center justify-center cursor-pointer transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <X className="w-5 h-5" />
        </button>
        <div className="bg-slate-900 max-h-[68vh] flex items-center justify-center overflow-hidden">
          <SafeImage
            src={item.photo}
            alt={item.title}
            fallbackLabel={item.category || 'Galeri Sekolah'}
            className="w-full max-h-[68vh] object-cover"
            fallbackClassName="min-h-[260px]"
          />
        </div>
        <div className="p-6 bg-[#FAFBFD]">
          <div className="text-xs font-semibold text-bantan">{item.category}</div>
          <h3 className="font-heading font-bold text-lg text-ocean mt-0.5">{item.title}</h3>
          <p className="text-sm text-slate-600 mt-1">{item.description}</p>
        </div>
      </div>
    </div>
  );
};

export const MadingReaderModal: React.FC<{
  article: MadingArticle | null;
  onClose: () => void;
}> = ({ article, onClose }) => {
  if (!article) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={article.title}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-ocean/85 backdrop-blur-sm flex items-center justify-center p-4 animate-backdrop-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-w-2xl w-full max-h-[90vh] overflow-y-auto bg-[#FAFBFD] rounded-2xl shadow-2xl animate-modal-in"
      >
        <div className="relative w-full h-52 sm:h-60 bg-slate-900 overflow-hidden">
          <SafeImage
            src={article.photo}
            alt={article.title}
            fallbackLabel="Mading OSIS"
            className="w-full h-52 sm:h-60 object-cover block"
            fallbackClassName="w-full h-52 sm:h-60"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup artikel mading"
            className="absolute top-3.5 right-3.5 z-10 w-9 h-9 rounded-full bg-ocean/85 hover:bg-ocean text-white flex items-center justify-center cursor-pointer transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 sm:p-6 space-y-3.5">
          <div className="text-xs font-semibold text-slate-500">
            <span className="text-bantan">{article.category}</span>
            {' · '}
            <span>
              Penulis: {article.authorStudentName} ({article.authorClass})
            </span>
          </div>
          <h3 className="font-heading text-xl sm:text-2xl font-extrabold text-ocean leading-snug">
            {article.title}
          </h3>
          <div className="space-y-3 text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
            {article.body}
          </div>
          <div className="pt-4 border-t border-ocean/[0.08] flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-leaf">
              <CheckCircle2 className="w-4 h-4" />
              Terverifikasi Admin Guru ({article.approvedByName || 'Pembina OSIS'})
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-lg bg-ocean text-white text-xs sm:text-sm font-semibold hover:bg-bantan transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bantan focus-visible:ring-offset-2 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const NotificationsCenterModal: React.FC<{
  open: boolean;
  settings: SiteSettings;
  announcements: Announcement[];
  events: SchoolEvent[];
  notificationsPublic: PushNotificationRecord[];
  pushStatus: 'idle' | 'subscribed' | 'denied';
  pushMessage: string;
  onEnablePush: () => void;
  onOpenLetter: (ann: Announcement) => void;
  onClose: () => void;
}> = ({
  open,
  settings,
  announcements,
  events,
  notificationsPublic,
  pushStatus,
  pushMessage,
  onEnablePush,
  onOpenLetter,
  onClose,
}) => {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Riwayat Pengumuman Push Sekolah"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-ocean/80 backdrop-blur-sm flex items-center justify-center p-4 animate-backdrop-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-lg w-full max-h-[85vh] overflow-y-auto bg-[#FAFBFD] rounded-2xl shadow-2xl p-6 space-y-4 animate-modal-in"
      >
        <div className="flex items-center justify-between gap-4 border-b border-ocean/[0.08] pb-3">
          <div>
            <h3 className="font-heading font-bold text-lg text-ocean">
              Pusat Pengumuman, Agenda & Notifikasi
            </h3>
            <p className="text-xs text-slate-600">
              Informasi resmi & jadwal kegiatan SMPN 8 Bantan ({settings.spmbAcademicYear})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel pengumuman"
            className="p-2 rounded-lg hover:bg-[#E9EFF6] text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bantan cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Push Notification Opt-In (Moved from Hero Card) */}
        <div className="rounded-xl bg-[#E9EFF6] p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-bold text-ocean">Notifikasi Pengumuman Push</div>
            <div className="text-xs text-slate-600">
              Terima info surat resmi, jadwal ujian & SPMB langsung di perangkat Anda.
            </div>
          </div>
          <button
            type="button"
            onClick={onEnablePush}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-[background-color,color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bantan cursor-pointer ${
              pushStatus === 'subscribed'
                ? 'bg-emerald-600/15 text-leaf'
                : 'bg-ocean hover:bg-bantan text-white'
            }`}
          >
            <BellRing className={`w-3.5 h-3.5 ${pushStatus === 'subscribed' ? 'text-leaf' : 'text-gold'}`} />
            <span>
              {pushStatus === 'subscribed' ? 'Notifikasi Aktif' : 'Aktifkan Notifikasi Push'}
            </span>
          </button>
          {pushMessage && (
            <p role="status" className="w-full text-xs text-leaf font-medium">
              {pushMessage}
            </p>
          )}
        </div>

        <div className="space-y-5">
          {announcements.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-bold text-ocean">
                Pengumuman Resmi Sekolah (Klik untuk buka surat resmi)
              </div>
              <div className="divide-y divide-ocean/[0.08] bg-[#F3F6FA] rounded-xl overflow-hidden">
                {announcements.map((ann) => (
                  <button
                    key={ann.id}
                    type="button"
                    onClick={() => onOpenLetter(ann)}
                    className="w-full text-left p-4 bg-transparent hover:bg-[#E9EFF6]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-bantan transition-colors space-y-1.5 group cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
                      <span className="font-semibold text-bantan">
                        {ann.letterUrgency || (ann.isImportant ? 'Penting' : 'Informasi')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{ann.dateLabel}</span>
                      {ann.letterNumber && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-xs tabular-nums">
                            {ann.letterNumber}
                          </span>
                        </>
                      )}
                    </div>
                    <h4 className="font-heading font-bold text-sm text-ocean group-hover:text-bantan transition-colors">
                      {ann.title}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                      {ann.content}
                    </p>
                    <div className="pt-0.5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                      <span className="inline-flex items-center gap-1 text-bantan">
                        <FileText className="w-3.5 h-3.5" />
                        <span>Buka Surat Resmi</span>
                        <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                      {ann.attachment && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-leaf">
                          <Paperclip className="w-3 h-3" />
                          <span>{ann.attachment.fileName}</span>
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {events.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-bold text-ocean">
                Agenda & Kalender Event Sekolah ({events.length})
              </div>
              <div className="divide-y divide-ocean/[0.08] bg-[#F3F6FA] rounded-xl overflow-hidden">
                {events.map((ev) => {
                  const parts = formatEventDateParts(ev.startDate, ev.endDate);
                  return (
                    <div key={ev.id} className="p-4 space-y-1">
                      <div className="text-xs text-slate-600 tabular-nums">
                        <span className="font-semibold text-bantan">{ev.category}</span>
                        {' · '}
                        <span>{parts.rangeLabel}</span>
                      </div>
                      <h4 className="font-heading font-bold text-sm text-ocean">{ev.title}</h4>
                      <p className="text-xs text-slate-500">{ev.location}</p>
                      {ev.description && (
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {ev.description}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {notificationsPublic.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-bold text-ocean">Riwayat Siaran Notifikasi Push</div>
              <div className="divide-y divide-ocean/[0.08] bg-[#F3F6FA] rounded-xl overflow-hidden">
                {notificationsPublic.map((notif) => (
                  <div key={notif.id} className="p-4 space-y-1">
                    <div className="text-xs text-slate-600">
                      <span className="font-semibold text-bantan">{notif.segment}</span>
                      {' · '}
                      <span>
                        {new Date(notif.sentAt).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <h4 className="font-heading font-bold text-sm text-ocean">{notif.title}</h4>
                    <p className="text-xs sm:text-sm text-slate-600">{notif.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const IosInstallGuideModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Panduan Pasang Aplikasi di iOS"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-ocean/80 flex items-center justify-center p-4 animate-backdrop-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-sm w-full bg-[#FAFBFD] rounded-2xl p-6 space-y-3 shadow-2xl animate-modal-in"
      >
        <h3 className="font-heading font-bold text-lg text-ocean">Pasang di iPhone / iPad</h3>
        <p className="text-sm text-slate-600 leading-relaxed">
          1. Ketuk tombol <strong>Bagikan (Share)</strong> pada bilah Safari.
          <br />
          2. Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-lg bg-ocean hover:bg-bantan text-white text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bantan focus-visible:ring-offset-2 cursor-pointer"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
};
