const test = require('node:test');
const assert = require('node:assert/strict');
const { addMonths, periodRange, daysLeft, savedIn, dailyNeed, allocate, periodLabel } = require('../goals.js');

const D = (y, m, d) => new Date(y, m - 1, d);
const ymd = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
const span = (o) => ({ id: 'g', name: 'g', amount: 3000, period: 'span', months: 6, repeat: false, start: '2026-01-31', saved: {}, ...o });

test('addMonths clamps to month end', () => {
  assert.equal(ymd(addMonths(D(2026, 1, 31), 1)), '2026-02-28');
  assert.equal(ymd(addMonths(D(2026, 1, 15), 3)), '2026-04-15');
  assert.equal(ymd(addMonths(D(2026, 11, 30), 2)), '2027-01-30');
});

test('monthly goal: calendar month', () => {
  const r = periodRange({ period: 'month' }, D(2026, 11, 30));
  assert.equal(ymd(r.start), '2026-11-01'); assert.equal(ymd(r.end), '2026-11-30'); assert.ok(r.active);
  assert.equal(daysLeft({ period: 'month' }, D(2026, 11, 30)), 1);
  assert.equal(daysLeft({ period: 'month' }, D(2026, 11, 1)), 30);
});

test('yearly goal: calendar year', () => {
  assert.equal(daysLeft({ period: 'year' }, D(2026, 12, 31)), 1);
  assert.equal(daysLeft({ period: 'year' }, D(2026, 1, 1)), 365);
});

test('one-time N months: from start to the day before start + N months', () => {
  const g = span({});
  const r = periodRange(g, D(2026, 1, 31));
  assert.equal(ymd(r.start), '2026-01-31'); assert.equal(ymd(r.end), '2026-07-30'); assert.ok(r.active);
  assert.equal(daysLeft(g, D(2026, 1, 31)), 181);
});

test('one-time goal after its end: inactive, no daily need', () => {
  const g = span({});
  const r = periodRange(g, D(2026, 8, 5));
  assert.ok(!r.active); assert.equal(ymd(r.end), '2026-07-30');
  assert.equal(daysLeft(g, D(2026, 8, 5)), 0);
  assert.equal(dailyNeed(g, D(2026, 8, 5)), 0);
});

test('goal before its start date: no daily need', () => {
  assert.equal(dailyNeed(span({ start: '2026-12-01' }), D(2026, 11, 30)), 0);
});

test('repeating every 3 months rolls into the current round', () => {
  const g = span({ months: 3, repeat: true, start: '2026-01-15' });
  const r = periodRange(g, D(2026, 5, 1));
  assert.equal(ymd(r.start), '2026-04-15'); assert.equal(ymd(r.end), '2026-07-14'); assert.ok(r.active);
});

test('savedIn only counts the current round', () => {
  const g = span({ months: 3, repeat: true, start: '2026-01-15', saved: { '2026-04-10': 100, '2026-04-20': 50, '2026-05-01': 7 } });
  assert.equal(savedIn(g, D(2026, 5, 1), false), 57);
  assert.equal(savedIn(g, D(2026, 5, 1), true), 50);
});

test('dailyNeed spreads what is left over the days left', () => {
  assert.equal(dailyNeed(span({ months: 1, start: '2026-11-01' }), D(2026, 11, 1)), 100);
  assert.equal(dailyNeed({ amount: 300, period: 'month', saved: { '2026-11-01': 210 } }, D(2026, 11, 28)), 30);
  assert.equal(dailyNeed({ amount: 300, period: 'month', saved: { '2026-11-01': 999 } }, D(2026, 11, 28)), 0);
});

test('allocate fills goals in order up to the day profit', () => {
  const d = D(2026, 11, 1);
  const a = { id: 'a', name: 'A', amount: 3000, period: 'month', saved: {} };   // 100/day
  const b = { id: 'b', name: 'B', amount: 1500, period: 'month', saved: {} };   // 50/day
  assert.deepEqual(allocate([a, b], d, 120).map(x => [x.id, x.amt]), [['a', 100], ['b', 20]]);
  assert.deepEqual(allocate([a, b], d, 500).map(x => [x.id, x.amt]), [['a', 100], ['b', 50]]);
  assert.deepEqual(allocate([a, b], d, -5), []);
});

test('periodLabel', () => {
  assert.equal(periodLabel({ period: 'month' }), 'รายเดือน');
  assert.equal(periodLabel({ period: 'year' }), 'รายปี');
  assert.equal(periodLabel(span({ months: 6 })), '6 เดือน');
  assert.equal(periodLabel(span({ months: 3, repeat: true })), 'ทุก 3 เดือน');
});

const { spread } = require('../goals.js');
const mk = (id, amount) => ({ id, name: id, amount, period: 'month', saved: {} });

test('spread: at most max pots per day, same total as allocate', () => {
  const gs = ['a', 'b', 'c', 'd', 'e'].map(id => mk(id, 3000));
  const d = D(2026, 12, 1), net = 1000;
  const xs = spread(gs, d, net, 3);
  assert.ok(xs.length <= 3 && xs.length > 0);
  const want = Math.round(allocate(gs, d, net).reduce((a, x) => a + x.amt, 0));
  assert.equal(xs.reduce((a, x) => a + x.amt, 0), want);
  xs.forEach(x => assert.ok(Number.isInteger(x.amt)));
  assert.deepEqual(spread(gs, d, net, 3), xs, 'stable for the same day');
});

test('spread: max 0 or few pots = every pot', () => {
  const gs = [mk('a', 3100), mk('b', 3100)];
  assert.equal(spread(gs, D(2026, 12, 1), 1000, 3).length, 2);
  assert.equal(spread(gs.concat(mk('c', 3100), mk('d', 3100)), D(2026, 12, 1), 1000, 0).length, 4);
});

test('spread: pots due within 3 days are always paid', () => {
  const gs = ['a', 'b', 'c', 'd'].map(id => mk(id, 3000));
  const xs = spread(gs, D(2026, 12, 30), 99999, 2); // monthly pots: 2 days left
  assert.equal(xs.length, 4);
});

test('spread over a whole month fills every pot', () => {
  const gs = ['a', 'b', 'c', 'd', 'e', 'f'].map(id => mk(id, 1500));
  for (let i = 1; i <= 31; i++) {
    const d = D(2026, 12, i);
    for (const x of spread(gs, d, 5000, 3)) gs.find(g => g.id === x.id).saved[ymd(d)] = x.amt;
  }
  gs.forEach(g => assert.ok(Math.abs(savedIn(g, D(2026, 12, 31), false) - 1500) <= 1, g.id + ' ' + savedIn(g, D(2026, 12, 31), false)));
});

test('bonus counts as saved', () => {
  const g = { ...mk('a', 1000), bonus: { '2026-12-01': 100 } };
  assert.equal(savedIn(g, D(2026, 12, 5), false), 100);
});

test('reward withdrawal lowers saved and raises the daily need so the month still ends on target', () => {
  const g = { ...mk('a', 3000), saved: {}, out: {} };
  for (let i = 1; i <= 31; i++) {
    const d = D(2026, 12, i), k = ymd(d);
    g.saved[k] = dailyNeed(g, d);
    if (i === 10) g.out[k] = 200;  // cash reward taken out of this pot
  }
  assert.ok(Math.abs(savedIn(g, D(2026, 12, 31), false) - 3000) < 0.01);
});
