const test = require('node:test');
const assert = require('node:assert/strict');
const { weekStart, list, roll, BADGES } = require('../missions.js');
const { rng } = require('../goals.js');
const D = (y, m, d) => new Date(y, m - 1, d);
const empty = () => ({ ride: false, commit: false, met: false, net: 0, incN: 0 });
const busy = () => ({ ride: true, commit: true, met: true, net: 800, incN: 6 });

test('week starts on Monday', () => {
  assert.equal(weekStart(D(2026, 12, 6)).getDate(), 30); // Sun 6 Dec → Mon 30 Nov
  assert.equal(weekStart(D(2026, 12, 7)).getDate(), 7);
});

test('2 weekly + 2 monthly missions, stable per period, none done with no data', () => {
  const a = list(D(2026, 12, 3), empty), b = list(D(2026, 12, 4), empty);
  assert.equal(a.filter(m => m.kind === 'week').length, 2);
  assert.equal(a.filter(m => m.kind === 'month').length, 2);
  assert.deepEqual(a.filter(m => m.kind !== 'rand').map(m => m.id), b.filter(m => m.kind !== 'rand').map(m => m.id));
  assert.ok(a.every(m => !m.done));
});

test('busy rider completes weekly missions; last week shows until claimed', () => {
  const ms = list(D(2026, 12, 7), busy); // Monday: last week fully done
  const late = ms.filter(m => m.over && m.kind === 'week');
  assert.equal(late.length, 2);
  const claimed = Object.fromEntries(late.map(m => [m.id, {}]));
  assert.equal(list(D(2026, 12, 7), busy, claimed).filter(m => m.over && m.kind === 'week').length, 0);
});

test('roll: visible reward is cash/badge/star; hide is a positive amount', () => {
  const r = rng('x'); let hid = 0;
  for (let i = 0; i < 200; i++) {
    const x = roll('week', [], r);
    assert.ok(['badge', 'star', 'cash'].includes(x.type));
    if (x.hide) { hid++; assert.ok(x.hide > 0); }
  }
  assert.ok(hid > 100 && hid < 200);
  for (let i = 0; i < 20; i++) assert.notEqual(roll('rand', BADGES, r).type, 'badge');
});

test('daily missions appear 2-3 days per week, stable', () => {
  const { dailyDays } = require('../missions.js');
  for (let w = 0; w < 30; w++) {
    const ws = D(2026, 11, 30 + 7 * w), ds = dailyDays(ws);
    assert.ok(ds.length === 2 || ds.length === 3);
    assert.deepEqual(dailyDays(ws), ds);
    let n = 0;
    for (let i = 0; i < 7; i++) if (list(D(2026, 11, 30 + 7 * w + i), empty).some(m => m.kind === 'rand' && !m.over)) n++;
    assert.equal(n, ds.length);
  }
});
