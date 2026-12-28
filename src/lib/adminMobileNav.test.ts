import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMobileBottomNavItems } from './adminMobileNav';

test('SUPER_ADMIN receives overview, mading, spmb, complaints, and menu with badges', () => {
  const items = buildMobileBottomNavItems(['SUPER_ADMIN'], {
    madingPending: 2,
    spmbPending: 5,
    complaintsOpen: 0,
  });

  assert.deepEqual(
    items.map((i) => i.id),
    ['overview', 'mading', 'spmb', 'complaints', 'menu']
  );
  assert.equal(items.find((i) => i.id === 'mading')?.badge, 2);
  assert.equal(items.find((i) => i.id === 'spmb')?.badge, 5);
  assert.equal(items.find((i) => i.id === 'complaints')?.badge, undefined);
});

test('KEPALA_SEKOLAH and ADMIN_GURU get the same 5 quick mobile slots', () => {
  for (const role of ['KEPALA_SEKOLAH', 'ADMIN_GURU'] as const) {
    const items = buildMobileBottomNavItems([role], { complaintsOpen: 3 });
    assert.deepEqual(
      items.map((i) => i.id),
      ['overview', 'mading', 'spmb', 'complaints', 'menu']
    );
    assert.equal(items.find((i) => i.id === 'complaints')?.badge, 3);
  }
});

test('OSIS only sees Mading and Menu', () => {
  const items = buildMobileBottomNavItems(['OSIS'], { madingPending: 1, spmbPending: 9 });
  assert.deepEqual(
    items.map((i) => i.id),
    ['mading', 'menu']
  );
  assert.equal(items[0].badge, 1);
});

test('BENDAHARA only sees overview, finance, and menu', () => {
  const items = buildMobileBottomNavItems(['BENDAHARA'], { spmbPending: 4 });
  assert.deepEqual(
    items.map((i) => i.id),
    ['overview', 'finance', 'menu']
  );
});

test('GURU_BK prioritizes complaints, discipline, and siakad', () => {
  const items = buildMobileBottomNavItems(['GURU_BK'], { complaintsOpen: 4, madingPending: 2 });
  assert.deepEqual(
    items.map((i) => i.id),
    ['overview', 'complaints', 'discipline', 'siakad', 'menu']
  );
  assert.equal(items.find((i) => i.id === 'complaints')?.badge, 4);
});

test('Combined roles never exceed 5 total slots and always end with menu', () => {
  const items = buildMobileBottomNavItems(['BENDAHARA', 'GURU_BK', 'ADMIN_GURU', 'OSIS']);
  assert.ok(items.length <= 5);
  assert.equal(items[items.length - 1].id, 'menu');
});

test('Empty roles falls back safely to menu only', () => {
  assert.deepEqual(buildMobileBottomNavItems([]), [{ id: 'menu', label: 'Menu' }]);
});
