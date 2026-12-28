import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MELAYU_PANTUN_BANK,
  formatPantunCopyText,
  getDailyPantun,
  getDailyPantunIndex,
  getDayOfYear,
  parseCustomPantun,
} from './melayuPantun.ts';

test('bank pantun memuat tepat 24 pantun Melayu lengkap 4 baris', () => {
  assert.equal(MELAYU_PANTUN_BANK.length, 24);
  const seenIds = new Set<string>();

  for (const pantun of MELAYU_PANTUN_BANK) {
    assert.ok(pantun.id.trim().length > 0);
    assert.equal(seenIds.has(pantun.id), false, `ID duplikat: ${pantun.id}`);
    seenIds.add(pantun.id);
    assert.ok(pantun.theme.trim().length > 0);
    assert.equal(pantun.lines.length, 4);
    for (const line of pantun.lines) {
      assert.ok(line.trim().length >= 8, `Baris terlalu pendek pada ${pantun.id}`);
    }
  }
});

test('getDayOfYear menghitung hari dalam setahun dengan akurat', () => {
  assert.equal(getDayOfYear(new Date(2026, 0, 1)), 1);
  assert.equal(getDayOfYear(new Date(2026, 11, 31)), 365);
  assert.equal(getDayOfYear(new Date(2024, 11, 31)), 366);
});

test('getDailyPantun stabil pada hari yang sama dan berganti keesokan harinya', () => {
  const morning = new Date(2026, 4, 12, 7, 15);
  const evening = new Date(2026, 4, 12, 21, 45);
  const nextDay = new Date(2026, 4, 13, 8, 0);

  const pMorning = getDailyPantun(morning);
  const pEvening = getDailyPantun(evening);
  const pNext = getDailyPantun(nextDay);

  assert.equal(pMorning.id, pEvening.id);
  assert.notEqual(pMorning.id, pNext.id);
  assert.equal(
    getDailyPantunIndex(new Date(2026, 0, 1 + 24)),
    getDailyPantunIndex(new Date(2026, 0, 1))
  );
});

test('pantun pilihan khusus CMS diprioritaskan jika minimal 2 baris tidak kosong', () => {
  const customText = 'Air tenang di selat Bantan\nPerahu berlabuh menjelang senja\nMari belajar penuh ketekunan\nAgar cerah masa depan kita';
  const result = getDailyPantun(new Date(2026, 4, 12), customText);

  assert.equal(result.isCustom, true);
  assert.equal(result.id, 'custom-cms');
  assert.equal(result.lines[0], 'Air tenang di selat Bantan');
  assert.equal(result.lines[3], 'Agar cerah masa depan kita');

  assert.equal(parseCustomPantun(''), null);
  assert.equal(parseCustomPantun('Hanya satu baris saja'), null);

  const fallback = getDailyPantun(new Date(2026, 4, 12), 'Hanya satu baris');
  assert.equal(Boolean(fallback.isCustom), false);
  assert.equal(fallback.id, MELAYU_PANTUN_BANK[getDailyPantunIndex(new Date(2026, 4, 12))].id);
});

test('formatPantunCopyText menghasilkan teks siap salin yang rapi', () => {
  const copied = formatPantunCopyText(MELAYU_PANTUN_BANK[0]);
  assert.ok(copied.includes(MELAYU_PANTUN_BANK[0].lines[0]));
  assert.ok(copied.includes('SMPN 8 Bantan'));
});
