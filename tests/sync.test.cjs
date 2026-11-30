const test = require('node:test');
const assert = require('node:assert/strict');
const { normUser, validUser, validPass, toEmail, hasData, decide } = require('../sync.js');

const S0 = { v: 1, days: {}, goals: [], committed: {}, presets: { credit: 0, fuel: 0 } };
const withDay = t => ({ ...S0, days: { '2026-11-30': [{ id: 'a', t: 'income', amt: 500, ts: 1 }] }, updatedAt: t });

test('normalizes case and whitespace', () => {
  assert.equal(normUser(' Best_01 '), 'best_01');
  assert.equal(toEmail(' Best_01 '), 'best_01@users.joddee.app');
});
test('validUser', () => {
  assert.ok(validUser('rider_1'));
  assert.ok(!validUser('ab'));
  assert.ok(!validUser('ไรเดอร์'));
  assert.ok(!validUser('a'.repeat(21)));
  assert.ok(!validUser('a b c'));
});
test('validPass', () => {
  assert.ok(validPass('12345678'));
  assert.ok(!validPass('1234567'));
});
test('hasData', () => {
  assert.ok(!hasData(S0));
  assert.ok(!hasData({ ...S0, days: { '2026-11-30': [] } }));
  assert.ok(hasData(withDay(1)));
  assert.ok(hasData({ ...S0, goals: [{ id: 'g' }] }));
});
// decide(st): st = {userId, owner, base, dirty, localHas, cloudAt, cloudHas}
const st = o => ({ userId: 'B', owner: null, base: null, dirty: false, localHas: false, cloudAt: null, cloudHas: false, ...o });

test('both empty → none', () => assert.equal(decide(st({})), 'none'));
test('cloud empty + local data → push', () => {
  assert.equal(decide(st({ localHas: true, dirty: true })), 'push');
  assert.equal(decide(st({ localHas: true, cloudAt: 't1', cloudHas: false })), 'push');
});
test('local blank → pull', () => assert.equal(decide(st({ cloudAt: 't1', cloudHas: true })), 'pull'));
test('unlinked both have data → ask', () => assert.equal(decide(st({ localHas: true, dirty: true, cloudAt: 't1', cloudHas: true })), 'ask'));
test('linked, cloud unchanged, clean → same', () => assert.equal(decide(st({ owner: 'B', base: 't1', localHas: true, cloudAt: 't1' })), 'same'));
test('linked, cloud unchanged, dirty → push', () => assert.equal(decide(st({ owner: 'B', base: 't1', dirty: true, localHas: true, cloudAt: 't1' })), 'push'));
test('linked, cloud changed, clean → pull', () => assert.equal(decide(st({ owner: 'B', base: 't1', localHas: true, cloudAt: 't2', cloudHas: true })), 'pull'));
test('linked, cloud changed, dirty (offline edits on two phones) → ask', () =>
  assert.equal(decide(st({ owner: 'B', base: 't1', dirty: true, localHas: true, cloudAt: 't2', cloudHas: true })), 'ask'));
test('decision ignores device clocks (only server version strings compared)', () =>
  assert.equal(decide(st({ owner: 'B', base: 't9', dirty: false, localHas: true, cloudAt: 't1', cloudHas: true })), 'pull'));
test('local data owned by another account + empty new account → ask, never copy silently', () =>
  assert.equal(decide(st({ owner: 'A', base: 'x', localHas: true })), 'ask'));
test('local data owned by another account + account with data → ask', () =>
  assert.equal(decide(st({ owner: 'A', localHas: true, cloudAt: 't1', cloudHas: true })), 'ask'));
test('linked, local emptied by user, cloud unchanged → push the deletion', () =>
  assert.equal(decide(st({ owner: 'B', base: 't1', dirty: true, localHas: false, cloudAt: 't1' })), 'push'));
