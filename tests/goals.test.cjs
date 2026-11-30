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
