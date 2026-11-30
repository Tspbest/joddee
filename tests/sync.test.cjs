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
test('both empty → none', () => assert.equal(decide(S0, null, false), 'none'));
test('cloud empty + local data → push', () => {
  assert.equal(decide(withDay(5), null, false), 'push');
  assert.equal(decide(withDay(5), S0, false), 'push');
});
test('local blank → pull', () => assert.equal(decide(S0, withDay(5), false), 'pull'));
test('same updatedAt → same', () => assert.equal(decide(withDay(5), withDay(5), false), 'same'));
test('unlinked both have data → ask', () => assert.equal(decide(withDay(9), withDay(5), false), 'ask'));
test('linked newer local → push', () => assert.equal(decide(withDay(9), withDay(5), true), 'push'));
test('linked newer cloud → pull', () => assert.equal(decide(withDay(5), withDay(9), true), 'pull'));
test('missing updatedAt counts as 0', () => assert.equal(decide(withDay(undefined), withDay(9), true), 'pull'));
