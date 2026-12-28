import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANNOUNCEMENT_TEMPLATES,
  buildRomanMonth,
  formatOfficialLetterNumber,
  generateAnnouncementFromTemplate,
  type AnnouncementTemplateId,
} from './announcementTemplates';

test('ANNOUNCEMENT_TEMPLATES exposes all 6 required official letter templates', () => {
  const ids = ANNOUNCEMENT_TEMPLATES.map((t) => t.id);
  const expected: AnnouncementTemplateId[] = [
    'rapat-wali',
    'libur',
    'kegiatan',
    'ujian',
    'spmb',
    'hari-besar',
  ];
  assert.deepEqual(ids, expected);
  for (const tpl of ANNOUNCEMENT_TEMPLATES) {
    assert.ok(tpl.fields.length >= 3 && tpl.fields.length <= 5, `${tpl.id} field count must be 3-5`);
  }
});

test('all 6 templates generate valid title, official letter number, urgency, summary, and formal content', () => {
  const sampleValues: Record<AnnouncementTemplateId, Record<string, string>> = {
    'rapat-wali': {
      agenda: 'Pembagian Rapor Ganjil',
      tanggal: 'Sabtu, 19 Desember 2026',
      waktu: '08.30 WIB',
      tempat: 'Aula Sekolah',
      catatan: 'Membawa kartu kendali.',
    },
    libur: {
      alasan: 'Libur Semester Ganjil',
      tanggalLibur: '21 Des 2026 – 3 Jan 2027',
      tanggalMasuk: 'Senin, 4 Januari 2027',
      catatan: 'Tetap jaga kesehatan.',
    },
    kegiatan: {
      namaKegiatan: 'Jumat Bersih Lingkungan Sekolah',
      tanggal: 'Jumat, 15 Januari 2027',
      waktu: '07.30 WIB',
      tempat: 'Halaman Utama',
      perlengkapan: 'Seragam olahraga & sapu lidi',
    },
    ujian: {
      jenisUjian: 'Penilaian Akhir Semester (PAS) Ganjil',
      tanggal: '7–12 Desember 2026',
      waktu: '07.30 – 11.30 WIB',
      persyaratan: 'Kartu peserta ujian',
      catatan: 'Istirahat yang cukup.',
    },
    spmb: {
      tahap: 'Daftar Ulang Gelombang I',
      tanggal: '1–4 Juli 2026',
      waktu: '08.00 – 12.00 WIB',
      tempat: 'Sekretariat SPMB',
      berkas: 'KK, Akta Kelahiran, SKL',
    },
    'hari-besar': {
      tema: 'Peringatan HUT RI ke-81',
      tanggal: 'Senin, 17 Agustus 2026',
      waktu: '07.15 WIB',
      tempat: 'Lapangan Upacara',
      pakaian: 'Seragam Putih Biru lengkap',
    },
  };

  for (const tpl of ANNOUNCEMENT_TEMPLATES) {
    const result = generateAnnouncementFromTemplate(tpl.id, sampleValues[tpl.id], {
      year: 2026,
      monthIndex: 11,
      sequence: 7,
      academicYear: '2026/2027',
      schoolName: 'SMPN 8 Bantan',
    });

    assert.ok(result.title.trim().length >= 8, `title invalid for ${tpl.id}`);
    assert.equal(result.letterNumber, '421.3/007/SMPN8-BTN/XII/2026');
    assert.ok(['Biasa', 'Penting', 'Segera'].includes(result.urgency));
    assert.ok(result.summary.trim().length >= 10, `summary invalid for ${tpl.id}`);
    assert.ok(result.content.includes("Assalamu'alaikum Warahmatullahi Wabarakatuh"));
    assert.ok(result.content.includes("Wassalamu'alaikum Warahmatullahi Wabarakatuh"));
    assert.ok(result.content.includes('• '), `bullet points missing for ${tpl.id}`);

    // Verify at least the first provided field value appears in the generated text
    const firstVal = Object.values(sampleValues[tpl.id])[0];
    assert.ok(
      result.content.includes(firstVal) || result.title.includes(firstVal),
      `input value "${firstVal}" missing for ${tpl.id}`
    );
  }
});

test('Roman month and official letter numbering pad cleanly and clamp bounds', () => {
  assert.equal(buildRomanMonth(0), 'I');
  assert.equal(buildRomanMonth(11), 'XII');
  assert.equal(buildRomanMonth(-2), 'I');
  assert.equal(buildRomanMonth(99), 'XII');
  assert.equal(formatOfficialLetterNumber(3, 0, 2027), '421.3/003/SMPN8-BTN/I/2027');
});
