import type { AnnouncementUrgency } from '../types/public';
import { DEFAULT_ANNOUNCEMENT_RECIPIENT } from './schoolLogic';

export type AnnouncementTemplateId =
  | 'rapat-wali'
  | 'libur'
  | 'kegiatan'
  | 'ujian'
  | 'spmb'
  | 'hari-besar';

export interface AnnouncementTemplateField {
  key: string;
  label: string;
  placeholder: string;
  defaultValue?: string;
  required?: boolean;
  multiline?: boolean;
}

export interface AnnouncementTemplateDefinition {
  id: AnnouncementTemplateId;
  label: string;
  shortDesc: string;
  categoryLabel: string;
  urgency: AnnouncementUrgency;
  isImportant: boolean;
  defaultRecipient: string;
  fields: AnnouncementTemplateField[];
}

export interface GeneratedAnnouncementLetter {
  title: string;
  letterNumber: string;
  urgency: AnnouncementUrgency;
  summary: string;
  content: string;
  recipient: string;
  isImportant: boolean;
}

export interface BuildLetterOptions {
  year?: number;
  monthIndex?: number; // 0-11
  sequence?: number;
  academicYear?: string;
  schoolName?: string;
}

const ROMAN_MONTHS = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
] as const;

export function buildRomanMonth(monthIndex: number): string {
  const safe = Math.max(0, Math.min(11, Math.floor(monthIndex)));
  return ROMAN_MONTHS[safe];
}

export function formatOfficialLetterNumber(
  sequence = 1,
  monthIndex = new Date().getMonth(),
  year = new Date().getFullYear()
): string {
  const paddedSeq = String(Math.max(1, Math.floor(sequence))).padStart(3, '0');
  const roman = buildRomanMonth(monthIndex);
  return `421.3/${paddedSeq}/SMPN8-BTN/${roman}/${year}`;
}

export const ANNOUNCEMENT_TEMPLATES: AnnouncementTemplateDefinition[] = [
  {
    id: 'rapat-wali',
    label: 'Rapat Wali Murid / Rapor',
    shortDesc: 'Undangan pertemuan orang tua atau pembagian rapor semester',
    categoryLabel: 'Undangan',
    urgency: 'Penting',
    isImportant: true,
    defaultRecipient: DEFAULT_ANNOUNCEMENT_RECIPIENT,
    fields: [
      {
        key: 'agenda',
        label: 'Agenda Pertemuan',
        placeholder: 'mis. Pembagian Rapor Semester Ganjil',
        defaultValue: 'Pembagian Rapor & Evaluasi Belajar Siswa',
        required: true,
      },
      {
        key: 'tanggal',
        label: 'Hari / Tanggal',
        placeholder: 'mis. Sabtu, 19 Desember 2026',
        required: true,
      },
      {
        key: 'waktu',
        label: 'Pukul',
        placeholder: 'mis. 08.30 WIB s.d. selesai',
        defaultValue: '08.30 WIB s.d. selesai',
        required: true,
      },
      {
        key: 'tempat',
        label: 'Tempat',
        placeholder: 'mis. Aula & Ruang Kelas SMPN 8 Bantan',
        defaultValue: 'Aula & Ruang Kelas SMPN 8 Bantan',
        required: true,
      },
      {
        key: 'catatan',
        label: 'Catatan Tambahan (Opsional)',
        placeholder: 'mis. Mohon hadir tepat waktu dan membawa kartu peserta.',
        multiline: true,
      },
    ],
  },
  {
    id: 'libur',
    label: 'Pemberitahuan Hari Libur',
    shortDesc: 'Info libur sekolah, cuti bersama, dan tanggal masuk kembali',
    categoryLabel: 'Pemberitahuan',
    urgency: 'Biasa',
    isImportant: true,
    defaultRecipient: DEFAULT_ANNOUNCEMENT_RECIPIENT,
    fields: [
      {
        key: 'alasan',
        label: 'Dalam Rangka / Keterangan Libur',
        placeholder: 'mis. Libur Semester Ganjil & Tahun Baru',
        required: true,
      },
      {
        key: 'tanggalLibur',
        label: 'Tanggal Mulai Libur',
        placeholder: 'mis. 21 Desember 2026 s.d. 3 Januari 2027',
        required: true,
      },
      {
        key: 'tanggalMasuk',
        label: 'Masuk Kembali',
        placeholder: 'mis. Senin, 4 Januari 2027 (Pukul 07.15 WIB)',
        required: true,
      },
      {
        key: 'catatan',
        label: 'Pesan / Imbauan (Opsional)',
        placeholder: 'mis. Siswa diharapkan tetap menjaga kesehatan dan giat membaca.',
        multiline: true,
      },
    ],
  },
  {
    id: 'kegiatan',
    label: 'Gotong Royong / Kegiatan',
    shortDesc: 'Jumat bersih, gotong royong, atau kegiatan lapangan sekolah',
    categoryLabel: 'Kegiatan',
    urgency: 'Biasa',
    isImportant: false,
    defaultRecipient: 'Seluruh Siswa, Guru, & Orang Tua/Wali Murid SMPN 8 Bantan',
    fields: [
      {
        key: 'namaKegiatan',
        label: 'Nama Kegiatan',
        placeholder: 'mis. Jumat Bersih & Gotong Royong Lingkungan Sekolah',
        required: true,
      },
      {
        key: 'tanggal',
        label: 'Hari / Tanggal',
        placeholder: 'mis. Jumat, 15 Januari 2027',
        required: true,
      },
      {
        key: 'waktu',
        label: 'Pukul',
        placeholder: 'mis. 07.30 WIB s.d. 09.30 WIB',
        defaultValue: '07.30 WIB s.d. selesai',
        required: true,
      },
      {
        key: 'tempat',
        label: 'Lokasi / Titik Kumpul',
        placeholder: 'mis. Halaman Utama SMPN 8 Bantan',
        defaultValue: 'Halaman Utama SMPN 8 Bantan',
      },
      {
        key: 'perlengkapan',
        label: 'Pakaian / Perlengkapan',
        placeholder: 'mis. Seragam olahraga, sapu lidi, dan botol minum pribadi',
      },
    ],
  },
  {
    id: 'ujian',
    label: 'Jadwal Ujian (Sumatif / PAS)',
    shortDesc: 'Pemberitahuan pelaksanaan Sumatif, PTS, PAS, atau Ujian Sekolah',
    categoryLabel: 'Akademik',
    urgency: 'Penting',
    isImportant: true,
    defaultRecipient: DEFAULT_ANNOUNCEMENT_RECIPIENT,
    fields: [
      {
        key: 'jenisUjian',
        label: 'Jenis Ujian',
        placeholder: 'mis. Penilaian Akhir Semester (PAS) Ganjil',
        defaultValue: 'Asesmen Sumatif Akhir Semester',
        required: true,
      },
      {
        key: 'tanggal',
        label: 'Pelaksanaan (Tanggal)',
        placeholder: 'mis. 7 s.d. 12 Desember 2026',
        required: true,
      },
      {
        key: 'waktu',
        label: 'Jam Hadir / Ujian',
        placeholder: 'mis. 07.30 – 11.30 WIB',
        defaultValue: '07.30 – 11.30 WIB',
        required: true,
      },
      {
        key: 'persyaratan',
        label: 'Perlengkapan / Syarat',
        placeholder: 'mis. Kartu ujian, alat tulis lengkap, dan seragam rapi',
      },
      {
        key: 'catatan',
        label: 'Catatan Tambahan (Opsional)',
        placeholder: 'mis. Mohon pendampingan belajar di rumah dan istirahat cukup.',
        multiline: true,
      },
    ],
  },
  {
    id: 'spmb',
    label: 'Informasi SPMB / Daftar Ulang',
    shortDesc: 'Pengumuman pendaftaran siswa baru, verifikasi berkas, daftar ulang',
    categoryLabel: 'SPMB',
    urgency: 'Segera',
    isImportant: true,
    defaultRecipient: 'Orang Tua/Wali Calon Peserta Didik Baru SMPN 8 Bantan',
    fields: [
      {
        key: 'tahap',
        label: 'Tahapan SPMB',
        placeholder: 'mis. Daftar Ulang Calon Siswa Diterima',
        defaultValue: 'Pendaftaran & Verifikasi Berkas SPMB',
        required: true,
      },
      {
        key: 'tanggal',
        label: 'Jadwal / Batas Waktu',
        placeholder: 'mis. 1 s.d. 4 Juli 2026',
        required: true,
      },
      {
        key: 'waktu',
        label: 'Jam Layanan',
        placeholder: 'mis. 08.00 – 12.00 WIB',
        defaultValue: '08.00 – 12.00 WIB',
      },
      {
        key: 'tempat',
        label: 'Tempat Layanan',
        placeholder: 'mis. Sekretariat Panitia SPMB SMPN 8 Bantan',
        defaultValue: 'Sekretariat Panitia SPMB SMPN 8 Bantan',
      },
      {
        key: 'berkas',
        label: 'Dokumen Wajib Dibawa',
        placeholder: 'mis. Fotokopi KK, Akta Kelahiran, SKL/Ijazah SD, dan Pas Foto 3x4',
        multiline: true,
      },
    ],
  },
  {
    id: 'hari-besar',
    label: 'Hari Besar & Lomba Sekolah',
    shortDesc: 'Upacara peringatan hari nasional/keagamaan atau perlombaan siswa',
    categoryLabel: 'Peringatan',
    urgency: 'Biasa',
    isImportant: true,
    defaultRecipient: 'Seluruh Peserta Didik, Guru, & Orang Tua/Wali Murid SMPN 8 Bantan',
    fields: [
      {
        key: 'tema',
        label: 'Nama Peringatan / Lomba',
        placeholder: 'mis. Peringatan HUT RI ke-81 & Lomba Antar Kelas',
        required: true,
      },
      {
        key: 'tanggal',
        label: 'Hari / Tanggal',
        placeholder: 'mis. Senin, 17 Agustus 2026',
        required: true,
      },
      {
        key: 'waktu',
        label: 'Pukul',
        placeholder: 'mis. 07.15 WIB s.d. selesai',
        defaultValue: '07.15 WIB s.d. selesai',
      },
      {
        key: 'tempat',
        label: 'Tempat',
        placeholder: 'mis. Lapangan Upacara SMPN 8 Bantan',
        defaultValue: 'Lapangan Upacara SMPN 8 Bantan',
      },
      {
        key: 'pakaian',
        label: 'Pakaian / Keterangan',
        placeholder: 'mis. Seragam Putih Biru lengkap dengan topi dan dasi',
      },
    ],
  },
];

function cleanVal(raw: string | undefined, fallback = ''): string {
  const v = (raw || '').trim();
  return v || fallback;
}

function buildDetailLines(items: Array<[string, string | undefined]>): string {
  return items
    .filter(([, val]) => Boolean(val && val.trim()))
    .map(([label, val]) => `• ${label}: ${val!.trim()}`)
    .join('\n');
}

export function getTemplateById(id: AnnouncementTemplateId): AnnouncementTemplateDefinition {
  const found = ANNOUNCEMENT_TEMPLATES.find((t) => t.id === id);
  if (!found) {
    throw new Error(`Template surat tidak ditemukan: ${id}`);
  }
  return found;
}

export function generateAnnouncementFromTemplate(
  templateId: AnnouncementTemplateId,
  values: Record<string, string | undefined>,
  options: BuildLetterOptions = {}
): GeneratedAnnouncementLetter {
  const tpl = getTemplateById(templateId);
  const schoolName = cleanVal(options.schoolName, 'SMPN 8 Bantan');
  const academicYear = cleanVal(options.academicYear, '2026/2027');
  const letterNumber = formatOfficialLetterNumber(
    options.sequence ?? 1,
    options.monthIndex ?? new Date().getMonth(),
    options.year ?? new Date().getFullYear()
  );

  const opening =
    "Assalamu'alaikum Warahmatullahi Wabarakatuh,\n\nDengan hormat, ";
  const closing =
    "\n\nDemikian pemberitahuan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu serta seluruh pihak terkait, kami ucapkan terima kasih.\n\nWassalamu'alaikum Warahmatullahi Wabarakatuh.";

  let title = '';
  let summary = '';
  let bodyIntro = '';
  let details = '';
  let extra = '';

  switch (templateId) {
    case 'rapat-wali': {
      const agenda = cleanVal(values.agenda, 'Pertemuan Wali Murid & Evaluasi Belajar');
      const tanggal = cleanVal(values.tanggal, 'akan diinformasikan lebih lanjut');
      const waktu = cleanVal(values.waktu, '08.30 WIB s.d. selesai');
      const tempat = cleanVal(values.tempat, `Aula ${schoolName}`);
      const catatan = cleanVal(values.catatan);

      title = `Undangan: ${agenda}`;
      summary = `Undangan rapat wali murid untuk agenda ${agenda} pada ${tanggal}, pukul ${waktu}.`;
      bodyIntro = `sehubungan dengan akan dilaksanakannya ${agenda} Tahun Ajaran ${academicYear}, kami mengundang Bapak/Ibu Orang Tua/Wali Murid untuk berkenan hadir pada:`;
      details = buildDetailLines([
        ['Hari / Tanggal', tanggal],
        ['Pukul', waktu],
        ['Tempat', tempat],
        ['Agenda', agenda],
      ]);
      extra = catatan ? `\n\nCatatan: ${catatan}` : '';
      break;
    }
    case 'libur': {
      const alasan = cleanVal(values.alasan, 'Hari Libur Sekolah');
      const tanggalLibur = cleanVal(values.tanggalLibur, 'sesuai kalender pendidikan');
      const tanggalMasuk = cleanVal(values.tanggalMasuk, 'akan diinformasikan kembali');
      const catatan = cleanVal(values.catatan);

      title = `Pemberitahuan ${alasan}`;
      summary = `Kegiatan belajar mengajar diliburkan (${tanggalLibur}) dan masuk kembali ${tanggalMasuk}.`;
      bodyIntro = `bersama ini kami sampaikan informasi mengenai pelaksanaan ${alasan} Tahun Ajaran ${academicYear} bagi seluruh peserta didik ${schoolName}:`;
      details = buildDetailLines([
        ['Keterangan', alasan],
        ['Waktu Libur', tanggalLibur],
        ['Masuk Kembali', tanggalMasuk],
      ]);
      extra = catatan
        ? `\n\nImbauan: ${catatan}`
        : '\n\nSelama masa libur, kami mohon Bapak/Ibu tetap memantau aktivitas serta keselamatan putra-putri di rumah.';
      break;
    }
    case 'kegiatan': {
      const nama = cleanVal(values.namaKegiatan, 'Kegiatan Gotong Royong Sekolah');
      const tanggal = cleanVal(values.tanggal, 'akan diinformasikan lebih lanjut');
      const waktu = cleanVal(values.waktu, '07.30 WIB s.d. selesai');
      const tempat = cleanVal(values.tempat, `Halaman Utama ${schoolName}`);
      const perlengkapan = cleanVal(values.perlengkapan);

      title = `Pemberitahuan Kegiatan: ${nama}`;
      summary = `Pelaksanaan ${nama} pada ${tanggal} di ${tempat}.`;
      bodyIntro = `dalam rangka menjaga kebersihan lingkungan serta membangun semangat kebersamaan warga sekolah, ${schoolName} akan menyelenggarakan kegiatan dengan rincian berikut:`;
      details = buildDetailLines([
        ['Kegiatan', nama],
        ['Hari / Tanggal', tanggal],
        ['Pukul', waktu],
        ['Tempat', tempat],
        ['Pakaian / Perlengkapan', perlengkapan],
      ]);
      break;
    }
    case 'ujian': {
      const jenis = cleanVal(values.jenisUjian, 'Asesmen Sumatif Akhir Semester');
      const tanggal = cleanVal(values.tanggal, 'sesuai jadwal sekolah');
      const waktu = cleanVal(values.waktu, '07.30 – 11.30 WIB');
      const persyaratan = cleanVal(values.persyaratan);
      const catatan = cleanVal(values.catatan);

      title = `Jadwal Pelaksanaan ${jenis} TA ${academicYear}`;
      summary = `${jenis} dilaksanakan pada ${tanggal} pukul ${waktu}.`;
      bodyIntro = `kami memberitahukan kepada seluruh peserta didik dan Orang Tua/Wali Murid mengenai jadwal pelaksanaan ${jenis} Tahun Ajaran ${academicYear} di ${schoolName}:`;
      details = buildDetailLines([
        ['Jenis Ujian', jenis],
        ['Hari / Tanggal', tanggal],
        ['Waktu', waktu],
        ['Perlengkapan / Syarat', persyaratan],
      ]);
      extra = catatan
        ? `\n\nCatatan: ${catatan}`
        : '\n\nMohon Bapak/Ibu mendampingi putra-putri untuk belajar secara teratur dan menjaga kesehatan selama pekan ujian.';
      break;
    }
    case 'spmb': {
      const tahap = cleanVal(values.tahap, 'Pendaftaran & Verifikasi Berkas SPMB');
      const tanggal = cleanVal(values.tanggal, 'sesuai jadwal resmi Disdik & sekolah');
      const waktu = cleanVal(values.waktu, '08.00 – 12.00 WIB');
      const tempat = cleanVal(values.tempat, `Sekretariat Panitia SPMB ${schoolName}`);
      const berkas = cleanVal(values.berkas);

      title = `Informasi SPMB ${academicYear}: ${tahap}`;
      summary = `Tahap ${tahap} dibuka pada ${tanggal} pukul ${waktu} di ${tempat}.`;
      bodyIntro = `melalui surat ini kami sampaikan informasi resmi terkait tahapan Seleksi Penerimaan Murid Baru (SPMB) Tahun Ajaran ${academicYear} di ${schoolName}:`;
      details = buildDetailLines([
        ['Tahapan', tahap],
        ['Jadwal', tanggal],
        ['Jam Layanan', waktu],
        ['Tempat', tempat],
        ['Dokumen Wajib', berkas],
      ]);
      extra =
        '\n\nCalon peserta didik juga dapat memantau status pendaftaran melalui halaman SPMB resmi pada portal sekolah.';
      break;
    }
    case 'hari-besar': {
      const tema = cleanVal(values.tema, 'Peringatan Hari Besar Sekolah');
      const tanggal = cleanVal(values.tanggal, 'akan diinformasikan lebih lanjut');
      const waktu = cleanVal(values.waktu, '07.15 WIB s.d. selesai');
      const tempat = cleanVal(values.tempat, `Lapangan Upacara ${schoolName}`);
      const pakaian = cleanVal(values.pakaian);

      title = `Pemberitahuan ${tema}`;
      summary = `Pelaksanaan ${tema} pada ${tanggal} pukul ${waktu} di ${tempat}.`;
      bodyIntro = `dalam rangka menyemarakkan ${tema}, ${schoolName} mengundang partisipasi aktif seluruh siswa, guru, dan tenaga kependidikan pada:`;
      details = buildDetailLines([
        ['Acara / Tema', tema],
        ['Hari / Tanggal', tanggal],
        ['Pukul', waktu],
        ['Tempat', tempat],
        ['Pakaian / Keterangan', pakaian],
      ]);
      break;
    }
  }

  return {
    title,
    letterNumber,
    urgency: tpl.urgency,
    summary,
    content: `${opening}${bodyIntro}\n\n${details}${extra}${closing}`,
    recipient: tpl.defaultRecipient,
    isImportant: tpl.isImportant,
  };
}
