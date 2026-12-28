import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BellRing,
  BookOpen,
  ExternalLink,
  LogOut,
  MessageCircle,
  Printer,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { ScheduleItem, SiteSettings, StudentPortalResponse } from '../types';
import { apiRequest, ApiError } from '../lib/api';
import {
  requestBrowserNotificationPermission,
  showLocalBrowserNotification,
} from '../hooks/usePWAInstall';

interface ParentPortalPageProps {
  settings: SiteSettings;
}

const MONTHS = [
  { val: '01', label: 'Januari' },
  { val: '02', label: 'Februari' },
  { val: '03', label: 'Maret' },
  { val: '04', label: 'April' },
  { val: '05', label: 'Mei' },
  { val: '06', label: 'Juni' },
  { val: '07', label: 'Juli' },
  { val: '08', label: 'Agustus' },
  { val: '09', label: 'September' },
  { val: '10', label: 'Oktober' },
  { val: '11', label: 'November' },
  { val: '12', label: 'Desember' },
];

const YEARS = ['2010', '2011', '2012', '2013', '2014', '2015', '2016'];
const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));
const DAY_ORDER: ScheduleItem['day'][] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export const ParentPortalPage: React.FC<ParentPortalPageProps> = ({ settings }) => {
  const [nisn, setNisn] = useState('');
  const [day, setDay] = useState('15');
  const [month, setMonth] = useState('04');
  const [year, setYear] = useState('2012');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [portalData, setPortalData] = useState<StudentPortalResponse | null>(null);
  const [activeTab, setActiveTab] = useState<'nilai' | 'jadwal' | 'presensi' | 'poin' | 'notif'>('nilai');
  const [pushSubscribed, setPushSubscribed] = useState(false);

  // Enforce noindex privacy protection per PRD §7.1 when on student portal
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  const sortedSchedules = useMemo(() => {
    if (!portalData) return [];
    return [...portalData.schedules].sort((a, b) => {
      const diff = DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day);
      if (diff !== 0) return diff;
      return a.timeSlot.localeCompare(b.timeSlot);
    });
  }, [portalData]);

  const performLookup = async (targetNisn: string, targetBirthDate: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<StudentPortalResponse>('/api/portal/student-lookup', {
        method: 'POST',
        body: { nisn: targetNisn.trim(), birthDate: targetBirthDate },
      });
      setPortalData(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Gagal mengambil data siswa. Silakan periksa NISN dan tanggal lahir.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nisn.trim()) {
      setError('Mohon masukkan NISN anak terlebih dahulu.');
      return;
    }
    performLookup(nisn, `${year}-${month}-${day}`);
  };

  const handleQuickDemo = (demoNisn: string, d: string, m: string, y: string) => {
    setNisn(demoNisn);
    setDay(d);
    setMonth(m);
    setYear(y);
    performLookup(demoNisn, `${y}-${m}-${d}`);
  };

  const handleEnableStudentPush = async () => {
    if (!portalData) return;
    await requestBrowserNotificationPermission();
    try {
      const gradeSeg =
        portalData.classroom?.gradeLevel === 'VII'
          ? 'KELAS_VII'
          : portalData.classroom?.gradeLevel === 'VIII'
            ? 'KELAS_VIII'
            : 'KELAS_IX';
      await apiRequest('/api/public/push-subscribe', {
        method: 'POST',
        body: {
          deviceLabel: `Orang Tua ${portalData.student.name}`,
          segment: gradeSeg,
          studentNisn: portalData.student.nisn,
        },
      });
      setPushSubscribed(true);
      showLocalBrowserNotification(
        `Notifikasi ${portalData.student.name} Aktif`,
        'Anda akan menerima pembaruan kehadiran, poin kedisiplinan, dan pengumuman kelas.'
      );
    } catch {
      // ignore non-critical error
    }
  };

  const waHelpHref = `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(
    'Assalamu\'alaikum Bapak/Ibu TU SMPN 8 Bantan, saya lupa nomor NISN anak saya untuk mengecek nilai.'
  )}`;

  return (
    <main className="pt-20 lg:pt-22 pb-10 lg:pb-12 bg-[#F3F6FA] min-h-screen print:pt-4 print:pb-4 print:bg-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 lg:space-y-5">
        {!portalData ? (
          <section className="max-w-xl mx-auto rounded-2xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-6 sm:p-10 lg:p-6 space-y-6 lg:space-y-4">
            <div className="space-y-2 lg:space-y-1.5">
              <p className="text-xs sm:text-sm font-bold text-bantan">
                Portal Orang Tua & Siswa · Tanpa Kata Sandi
              </p>
              <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-ocean leading-tight">
                Cek Nilai, Kehadiran & Catatan Poin Anak
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Cukup masukkan <strong>NISN</strong> dan pilih <strong>Tanggal Lahir Anak</strong>. Data bersifat privat dan tidak ditampilkan ke publik.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-crimson/[0.08] p-4 lg:p-3 flex items-start gap-2.5 text-sm text-crimson"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5 lg:space-y-3.5">
              <div>
                <label htmlFor="portal-nisn" className="block text-sm lg:text-xs font-semibold text-ocean mb-1.5 lg:mb-1">
                  Nomor Induk Siswa Nasional (NISN)
                </label>
                <input
                  id="portal-nisn"
                  type="text"
                  inputMode="numeric"
                  required
                  value={nisn}
                  onChange={(e) => setNisn(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  placeholder="Contoh: 0118001001"
                  className="w-full px-4 py-3 lg:px-3.5 lg:py-2 rounded-lg border border-slate-300 bg-white text-base lg:text-sm font-mono tabular-nums focus:outline-none focus:border-bantan"
                />
              </div>

              <div>
                <span className="block text-sm lg:text-xs font-semibold text-ocean mb-1.5 lg:mb-1">
                  Tanggal Lahir Anak
                </span>
                <div className="grid grid-cols-3 gap-3 lg:gap-2.5">
                  <select
                    aria-label="Tanggal lahir"
                    value={day}
                    onChange={(e) => setDay(e.target.value)}
                    className="px-3 py-3 lg:py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Bulan lahir"
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                    className="px-3 py-3 lg:py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
                  >
                    {MONTHS.map((m) => (
                      <option key={m.val} value={m.val}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Tahun lahir"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="px-3 py-3 lg:py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-bantan"
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 lg:py-2.5 rounded-lg bg-bantan hover:bg-ocean disabled:opacity-60 text-white font-heading font-bold text-base lg:text-sm transition-colors cursor-pointer"
              >
                {loading ? 'Memeriksa Data Siswa...' : 'Buka Data Akademik Anak'}
              </button>
            </form>

            <div className="pt-4 lg:pt-3 border-t border-ocean/[0.06] space-y-3 lg:space-y-2.5">
              <div className="text-xs text-slate-500">
                Contoh data uji siswa terdaftar (klik untuk langsung mencoba):
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickDemo('0118001001', '15', '04', '2012')}
                  className="px-3 py-1.5 rounded-lg bg-[#E9EFF6] hover:bg-[#dce5f0] text-xs font-semibold text-ocean cursor-pointer"
                >
                  Alif Pratama (IX-A · 0118001001)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemo('0128002004', '27', '05', '2013')}
                  className="px-3 py-1.5 rounded-lg bg-[#E9EFF6] hover:bg-[#dce5f0] text-xs font-semibold text-ocean cursor-pointer"
                >
                  Dimas Kurniawan (VIII-A · 0128002004)
                </button>
              </div>
              <a
                href={waHelpHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-leaf hover:underline pt-1"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Lupa NISN Anak? Hubungi Wali Kelas / TU via WhatsApp</span>
              </a>
            </div>
          </section>
        ) : (
          <div className="space-y-6">
            {/* =========================================================
                OFFICIAL PRINT-ONLY ACADEMIC SUMMARY SHEET
            ========================================================== */}
            <section className="hidden print:block space-y-5 text-slate-900">
              <div className="flex items-center justify-between border-b-2 border-ocean pb-4">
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
                      {settings.schoolName}
                    </div>
                    <div className="text-xs text-slate-600">
                      NPSN {settings.npsn} · {settings.address}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-heading font-bold text-sm text-ocean">
                    Ringkasan Laporan Akademik Siswa
                  </div>
                  <div className="text-xs text-slate-600">
                    Dicetak:{' '}
                    {new Date().toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs border border-slate-300 rounded-lg p-3.5">
                <div>
                  <span className="text-slate-500">Nama Siswa: </span>
                  <strong>{portalData.student.name}</strong>
                </div>
                <div>
                  <span className="text-slate-500">NISN: </span>
                  <strong className="font-mono">{portalData.student.nisn}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Kelas / Rombel: </span>
                  <strong>{portalData.student.classroomName}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Wali Kelas: </span>
                  <strong>{portalData.classroom?.homeroomTeacherName || '-'}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Rata-Rata Nilai: </span>
                  <strong className="font-mono">{portalData.averageScore || '-'}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Kehadiran & Poin BK: </span>
                  <strong className="font-mono">
                    {portalData.attendanceSummary.percentage}% · {portalData.disciplineSummary.totalPoints} Poin ({portalData.disciplineSummary.label})
                  </strong>
                </div>
              </div>

              <div>
                <h2 className="font-heading font-bold text-sm text-ocean mb-2">
                  Daftar Nilai Mata Pelajaran
                </h2>
                <table className="w-full text-left text-xs border-collapse border border-slate-300">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300">
                      <th className="py-1.5 px-2.5 border-r border-slate-300">No</th>
                      <th className="py-1.5 px-2.5 border-r border-slate-300">Mata Pelajaran</th>
                      <th className="py-1.5 px-2.5 border-r border-slate-300">Semester</th>
                      <th className="py-1.5 px-2.5 border-r border-slate-300 text-right">Formatif</th>
                      <th className="py-1.5 px-2.5 border-r border-slate-300 text-right">Sumatif</th>
                      <th className="py-1.5 px-2.5 text-right">Nilai Akhir</th>
                    </tr>
                  </thead>
                  <tbody>
                    {portalData.grades.map((g, i) => (
                      <tr key={g.id} className="border-b border-slate-200">
                        <td className="py-1.5 px-2.5 border-r border-slate-200 font-mono">{i + 1}</td>
                        <td className="py-1.5 px-2.5 border-r border-slate-200 font-medium">{g.subject}</td>
                        <td className="py-1.5 px-2.5 border-r border-slate-200">{g.semester}</td>
                        <td className="py-1.5 px-2.5 border-r border-slate-200 text-right font-mono">{g.formative}</td>
                        <td className="py-1.5 px-2.5 border-r border-slate-200 text-right font-mono">{g.summative}</td>
                        <td className="py-1.5 px-2.5 text-right font-mono font-bold">
                          {g.finalScore} ({g.predicate})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-2 gap-8 pt-6 text-xs">
                <div className="text-center space-y-12">
                  <div>Orang Tua / Wali Murid</div>
                  <div className="font-semibold underline">{portalData.student.parentName}</div>
                </div>
                <div className="text-center space-y-12">
                  <div>
                    Wali Kelas {portalData.student.classroomName}
                    <br />
                    {settings.schoolName}
                  </div>
                  <div className="font-semibold underline">
                    {portalData.classroom?.homeroomTeacherName || '____________________'}
                  </div>
                </div>
              </div>
            </section>

            {/* =========================================================
                INTERACTIVE SCREEN VIEW (NO-PRINT)
            ========================================================== */}
            <div className="space-y-6 lg:space-y-4 no-print">
              {/* Header Kartu Siswa */}
              <section className="rounded-2xl bg-ocean text-white p-6 sm:p-8 lg:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-6 lg:gap-4">
                <div className="space-y-1.5 lg:space-y-1">
                  <div className="text-xs font-semibold text-gold">
                    Kelas {portalData.student.classroomName} · Wali Kelas:{' '}
                    {portalData.classroom?.homeroomTeacherName || '-'}
                  </div>
                  <h1 className="font-heading text-2xl sm:text-3xl font-extrabold leading-tight">
                    {portalData.student.name}
                  </h1>
                  <p className="text-xs sm:text-sm text-blue-100 font-mono tabular-nums">
                    NISN {portalData.student.nisn} · Orang Tua/Wali: {portalData.student.parentName}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 lg:py-2 rounded-lg bg-white text-ocean hover:bg-blue-50 font-heading font-bold text-xs whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Cetak Ringkasan</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleEnableStudentPush}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 lg:py-2 rounded-lg bg-gold hover:bg-yellow-400 text-ocean font-heading font-bold text-xs whitespace-nowrap cursor-pointer"
                  >
                    <BellRing className="w-4 h-4" />
                    <span>{pushSubscribed ? 'Notifikasi Aktif' : 'Info Push'}</span>
                  </button>
                  <a
                    href={settings.kubukuUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 lg:py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold border border-white/25 whitespace-nowrap"
                  >
                    <BookOpen className="w-4 h-4 text-gold" />
                    <span>Buku Paket SMP (SIBI)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setPortalData(null)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 lg:py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Ganti Siswa</span>
                  </button>
                </div>
              </section>

              {/* 3 Kartu Ringkasan Ramah Orang Tua */}
              <section className="grid sm:grid-cols-3 gap-4 lg:gap-3.5">
                <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 lg:py-3.5 lg:px-4">
                  <div className="text-xs text-slate-500 font-medium">Rata-Rata Nilai Rapor</div>
                  <div className="font-mono text-3xl lg:text-2xl font-bold text-bantan mt-1 lg:mt-0.5 tabular-nums">
                    {portalData.averageScore || '-'}
                  </div>
                  <div className="text-xs text-slate-600 mt-1 lg:mt-0.5">
                    Dari {portalData.grades.length} mata pelajaran tercatat
                  </div>
                </div>

                <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 lg:py-3.5 lg:px-4">
                  <div className="text-xs text-slate-500 font-medium">Persentase Kehadiran</div>
                  <div className="font-mono text-3xl lg:text-2xl font-bold text-leaf mt-1 lg:mt-0.5 tabular-nums">
                    {portalData.attendanceSummary.percentage}%
                  </div>
                  <div className="text-xs text-slate-600 mt-1 lg:mt-0.5 tabular-nums">
                    Hadir {portalData.attendanceSummary.hadir} · Sakit {portalData.attendanceSummary.sakit} · Izin {portalData.attendanceSummary.izin} · Alfa {portalData.attendanceSummary.alfa}
                  </div>
                </div>

                <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 lg:py-3.5 lg:px-4">
                  <div className="text-xs text-slate-500 font-medium">Akumulasi Poin Kedisiplinan</div>
                  <div
                    className={`font-mono text-3xl lg:text-2xl font-bold mt-1 lg:mt-0.5 tabular-nums ${
                      portalData.disciplineSummary.totalPoints >= 50
                        ? 'text-crimson'
                        : portalData.disciplineSummary.totalPoints >= 25
                          ? 'text-amber-600'
                          : 'text-leaf'
                    }`}
                  >
                    {portalData.disciplineSummary.totalPoints} Poin
                  </div>
                  <div className="text-xs font-semibold text-slate-700 mt-1 lg:mt-0.5">
                    {portalData.disciplineSummary.label}
                  </div>
                </div>
              </section>

              {/* Navigasi Tab Akademik */}
              <div
                role="tablist"
                aria-label="Bagian Portal Akademik Anak"
                className="flex flex-wrap gap-1.5 p-1 bg-[#E9EFF6] rounded-xl w-fit"
              >
                {(
                  [
                    ['nilai', 'Nilai & Rapor'],
                    ['jadwal', 'Jadwal Pelajaran'],
                    ['presensi', 'Riwayat Kehadiran'],
                    ['poin', `Poin Kedisiplinan (${portalData.violations.length})`],
                    ['notif', `Pengumuman (${portalData.notifications.length})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === key}
                    onClick={() => setActiveTab(key)}
                    className={`px-4 py-2 lg:px-3.5 lg:py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      activeTab === key ? 'bg-[#FAFBFD] text-ocean shadow-xs' : 'text-slate-600 hover:text-ocean'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Tab 1: Nilai (Tabel Terstruktur) */}
              {activeTab === 'nilai' && (
                <section className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] overflow-hidden">
                  <div className="px-5 py-3.5 lg:px-4 lg:py-3 border-b border-ocean/[0.06] flex items-center justify-between">
                    <h2 className="font-heading font-bold text-sm sm:text-base text-ocean">
                      Daftar Nilai & Capaian Akademik
                    </h2>
                    <span className="text-xs font-mono font-semibold text-bantan tabular-nums">
                      Rata-rata: {portalData.averageScore || '-'}
                    </span>
                  </div>
                  {portalData.grades.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-600">
                      Nilai semester berjalan belum diunggah oleh guru mata pelajaran.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm border-collapse">
                        <thead>
                          <tr className="bg-[#E9EFF6]/70 border-b border-ocean/[0.06] text-slate-600">
                            <th className="py-2.5 px-4 lg:py-2 lg:px-3.5 w-10">No</th>
                            <th className="py-2.5 px-4 lg:py-2 lg:px-3.5">Mata Pelajaran</th>
                            <th className="py-2.5 px-4 lg:py-2 lg:px-3.5">Semester</th>
                            <th className="py-2.5 px-4 lg:py-2 lg:px-3.5 text-right">Formatif</th>
                            <th className="py-2.5 px-4 lg:py-2 lg:px-3.5 text-right">Sumatif</th>
                            <th className="py-2.5 px-4 lg:py-2 lg:px-3.5 text-right">Nilai Akhir</th>
                            <th className="py-2.5 px-4 lg:py-2 lg:px-3.5 text-center">Predikat</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-ocean/[0.06]">
                          {portalData.grades.map((g, idx) => (
                            <tr key={g.id} className="hover:bg-[#F3F6FA]/80">
                              <td className="py-2.5 px-4 lg:py-2 lg:px-3.5 font-mono text-xs text-slate-500 tabular-nums">
                                {idx + 1}
                              </td>
                              <td className="py-2.5 px-4 lg:py-2 lg:px-3.5 font-semibold text-ocean">{g.subject}</td>
                              <td className="py-2.5 px-4 lg:py-2 lg:px-3.5 text-xs text-slate-500">{g.semester}</td>
                              <td className="py-2.5 px-4 lg:py-2 lg:px-3.5 text-right font-mono tabular-nums">
                                {g.formative}
                              </td>
                              <td className="py-2.5 px-4 lg:py-2 lg:px-3.5 text-right font-mono tabular-nums">
                                {g.summative}
                              </td>
                              <td className="py-2.5 px-4 lg:py-2 lg:px-3.5 text-right font-mono font-bold text-bantan tabular-nums">
                                {g.finalScore}
                              </td>
                              <td className="py-2.5 px-4 lg:py-2 lg:px-3.5 text-center font-mono font-bold text-ocean">
                                {g.predicate}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}

              {/* Tab 2: Jadwal Pelajaran (Tabel Terstruktur) */}
              {activeTab === 'jadwal' && (
                <section className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] overflow-hidden">
                  <div className="px-5 py-3.5 lg:px-4 lg:py-3 border-b border-ocean/[0.06]">
                    <h2 className="font-heading font-bold text-sm sm:text-base text-ocean">
                      Jadwal Pelajaran Kelas {portalData.student.classroomName}
                    </h2>
                  </div>
                  {sortedSchedules.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-600">
                      Jadwal pelajaran untuk kelas ini belum tersedia.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm border-collapse">
                        <thead>
                          <tr className="bg-[#E9EFF6]/70 border-b border-ocean/[0.06] text-slate-600">
                            <th className="py-2.5 px-4 lg:py-2 lg:px-3.5">Hari</th>
                            <th className="py-2.5 px-4 lg:py-2 lg:px-3.5">Jam Pelajaran</th>
                            <th className="py-2.5 px-4 lg:py-2 lg:px-3.5">Mata Pelajaran</th>
                            <th className="py-2.5 px-4 lg:py-2 lg:px-3.5">Guru Pengampu</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-ocean/[0.06]">
                          {sortedSchedules.map((sch) => (
                            <tr key={sch.id} className="hover:bg-[#F3F6FA]/80">
                              <td className="py-2.5 px-4 lg:py-2 lg:px-3.5 font-bold text-bantan whitespace-nowrap">
                                {sch.day}
                              </td>
                              <td className="py-2.5 px-4 lg:py-2 lg:px-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                                {sch.timeSlot}
                              </td>
                              <td className="py-2.5 px-4 lg:py-2 lg:px-3.5 font-semibold text-ocean">{sch.subject}</td>
                              <td className="py-2.5 px-4 lg:py-2 lg:px-3.5 text-slate-600">{sch.teacherName}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}

              {/* Tab 3: Riwayat Kehadiran (Tabel Terstruktur) */}
              {activeTab === 'presensi' && (
                <section className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] overflow-hidden">
                  <div className="px-5 py-3.5 lg:px-4 lg:py-3 border-b border-ocean/[0.06] flex items-center justify-between">
                    <h2 className="font-heading font-bold text-sm sm:text-base text-ocean">
                      Riwayat Kehadiran Harian
                    </h2>
                    <span className="text-xs font-mono font-semibold text-leaf tabular-nums">
                      Kehadiran {portalData.attendanceSummary.percentage}%
                    </span>
                  </div>
                  {portalData.attendanceSummary.recent.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-600">
                      Belum ada catatan presensi harian.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm border-collapse">
                        <thead>
                          <tr className="bg-[#E9EFF6]/70 border-b border-ocean/[0.06] text-slate-600">
                            <th className="py-2.5 px-4 lg:py-2 lg:px-3.5">Tanggal</th>
                            <th className="py-2.5 px-4 lg:py-2 lg:px-3.5">Status</th>
                            <th className="py-2.5 px-4 lg:py-2 lg:px-3.5">Pencatat</th>
                            <th className="py-2.5 px-4 lg:py-2 lg:px-3.5">Keterangan</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-ocean/[0.06]">
                          {portalData.attendanceSummary.recent.map((att) => (
                            <tr key={att.id} className="hover:bg-[#F3F6FA]/80">
                              <td className="py-2.5 px-4 lg:py-2 lg:px-3.5 font-mono text-xs font-semibold text-ocean tabular-nums whitespace-nowrap">
                                {att.date}
                              </td>
                              <td className="py-2.5 px-4 lg:py-2 lg:px-3.5">
                                <span
                                  className={`text-xs font-bold ${
                                    att.status === 'HADIR'
                                      ? 'text-leaf'
                                      : att.status === 'ALFA'
                                        ? 'text-crimson'
                                        : 'text-amber-700'
                                  }`}
                                >
                                  {att.status}
                                </span>
                              </td>
                              <td className="py-2.5 px-4 lg:py-2 lg:px-3.5 text-slate-600">{att.recordedBy}</td>
                              <td className="py-2.5 px-4 lg:py-2 lg:px-3.5 text-slate-500">{att.note || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}

              {/* Tab 4: Poin Pelanggaran & Pembinaan */}
              {activeTab === 'poin' && (
                <section className="space-y-4 lg:space-y-3">
                  <div
                    className={`rounded-xl p-5 lg:p-4 flex items-start gap-3 ${
                      portalData.disciplineSummary.totalPoints >= 25
                        ? 'bg-amber-500/[0.10]'
                        : 'bg-emerald-500/[0.08]'
                    }`}
                  >
                    {portalData.disciplineSummary.totalPoints >= 25 ? (
                      <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    ) : (
                      <ShieldCheck className="w-5 h-5 text-leaf shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <div className="font-heading font-bold text-sm text-ocean">
                        Status Pembinaan: {portalData.disciplineSummary.label} (
                        {portalData.disciplineSummary.totalPoints} Poin)
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700">
                        {portalData.disciplineSummary.recommendation}
                      </p>
                    </div>
                  </div>

                  {portalData.violations.length === 0 ? (
                    <div className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-8 lg:p-6 text-center text-sm text-slate-600">
                      Tidak ada catatan pelanggaran tata tertib. Terima kasih atas kedisiplinan yang baik!
                    </div>
                  ) : (
                    <div className="space-y-3 lg:space-y-2.5">
                      {portalData.violations.map((v) => (
                        <div key={v.id} className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 lg:p-4 space-y-2 lg:space-y-1.5">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-xs text-slate-500 font-mono tabular-nums">
                                {v.date} · {v.severity} · Pencatat: {v.recordedBy}
                              </div>
                              <h3 className="font-heading font-bold text-base text-ocean mt-0.5">
                                {v.violationLabel}
                              </h3>
                            </div>
                            <span
                              className={`font-mono font-bold text-sm shrink-0 tabular-nums ${
                                v.points > 0 ? 'text-crimson' : 'text-leaf'
                              }`}
                            >
                              {v.points > 0 ? `+${v.points}` : v.points} Poin
                            </span>
                          </div>
                          <p className="text-sm text-slate-600">{v.chronology}</p>
                          <div className="text-xs text-bantan font-medium pt-1">
                            Tindak Lanjut Pembinaan: {v.followUpAction}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Tab 5: Notifikasi Push Orang Tua */}
              {activeTab === 'notif' && (
                <section className="space-y-3 lg:space-y-2.5">
                  {portalData.notifications.map((n) => (
                    <div key={n.id} className="rounded-xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-5 lg:p-4 space-y-1">
                      <div className="text-xs text-slate-500">
                        <span className="font-semibold text-bantan">{n.sentBy}</span>
                        {' · '}
                        <span>
                          {new Date(n.sentAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <h3 className="font-heading font-bold text-base text-ocean">{n.title}</h3>
                      <p className="text-sm text-slate-600">{n.message}</p>
                    </div>
                  ))}
                </section>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
};
