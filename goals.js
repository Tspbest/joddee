/* จดดี: สูตรเป้าหมายเก็บเงิน (ใช้ได้ทั้งในเบราว์เซอร์เป็น window.JGoals และใน Node สำหรับเทส)
   goal = {id, name, amount, period, saved:{'YYYY-MM-DD': บาท}}
     period 'month' = ทุกเดือน (ตามเดือนปฏิทิน), 'year' = ทุกปี (ตามปีปฏิทิน)
     period 'span'  = กำหนดจำนวนเดือน: + months, start 'YYYY-MM-DD', repeat (true = ครบแล้วเริ่มรอบใหม่, false = ครบแล้วจบ) */
(function (root) {
  'use strict';
  const DAY = 864e5;
  const day = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const iso = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  const parse = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

  // บวกเดือนแบบไม่ล้นเดือน: 31 ม.ค. + 1 เดือน = 28 ก.พ.
  function addMonths(d, n) {
    const y = d.getFullYear(), m = d.getMonth() + n;
    const last = new Date(y, m + 1, 0).getDate();
    return new Date(y, m, Math.min(d.getDate(), last));
  }

  // รอบของเป้าที่ครอบวัน d: {start, end, active}
  // active = false เมื่อยังไม่ถึงวันเริ่ม หรือเป้าแบบครั้งเดียวที่เลยกำหนดแล้ว (คืนรอบแรก/รอบสุดท้ายให้ใช้แสดงผล)
  function periodRange(g, d) {
    d = day(d);
    if (g.period === 'month') return { start: new Date(d.getFullYear(), d.getMonth(), 1), end: new Date(d.getFullYear(), d.getMonth() + 1, 0), active: true };
    if (g.period === 'year') return { start: new Date(d.getFullYear(), 0, 1), end: new Date(d.getFullYear(), 11, 31), active: true };
    const s0 = parse(g.start), n = Math.max(1, g.months | 0);
    let k = 0, start = s0, end = addDays(addMonths(s0, n), -1);
    if (d < s0) return { start, end, active: false };
    while (end < d) {
      if (!g.repeat) return { start, end, active: false };
      k++; start = addMonths(s0, n * k); end = addDays(addMonths(s0, n * (k + 1)), -1);
    }
    return { start, end, active: true };
  }

  function daysLeft(g, d) {
    const r = periodRange(g, d);
    return r.active ? Math.round((r.end - day(d)) / DAY) + 1 : 0;
  }

  // ยอดที่เก็บเข้าเป้าในรอบปัจจุบัน (beforeToday = ไม่นับวัน d)
  function savedIn(g, d, beforeToday) {
    const r = periodRange(g, d), a = iso(r.start), b = iso(r.end), t = iso(day(d));
    let s = 0;
    for (const [k, v] of Object.entries(g.saved || {})) if (k >= a && k <= b && (!beforeToday || k < t)) s += v;
    return s;
  }

  function dailyNeed(g, d) {
    const left = daysLeft(g, d);
    return left ? Math.max(0, (g.amount - savedIn(g, d, true)) / left) : 0;
  }

  // แบ่งกำไรของวันเข้ากองเงินเก็บตามลำดับเป้า: [{id, name, amt}] เฉพาะกองที่ได้เงิน
  function allocate(goals, d, net) {
    let pool = Math.max(0, net); const out = [];
    for (const g of goals) {
      const amt = Math.min(pool, dailyNeed(g, d));
      if (amt > 0) { out.push({ id: g.id, name: g.name, amt }); pool -= amt; }
    }
    return out;
  }

  function periodLabel(g) {
    if (g.period === 'month') return 'รายเดือน';
    if (g.period === 'year') return 'รายปี';
    return (g.repeat ? 'ทุก ' : '') + g.months + ' เดือน';
  }

  const api = { iso, parse, addMonths, periodRange, daysLeft, savedIn, dailyNeed, allocate, periodLabel };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.JGoals = api;
})(typeof self !== 'undefined' ? self : this);
