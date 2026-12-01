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
    // bonus = เงินรางวัลที่แอบเก็บเพิ่ม (+), out = เงินรางวัลที่โอนออกไปใช้ (−)
    for (const [m, sign] of [[g.saved, 1], [g.bonus, 1], [g.out, -1]])
      for (const [k, v] of Object.entries(m || {})) if (k >= a && k <= b && (!beforeToday || k < t)) s += sign * v;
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

  // สุ่มแบบคงที่: seed เดิม = ผลเดิมทุกครั้ง (รายการโอนไม่สลับไปมาทุกครั้งที่เปิดแอป)
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; }
  function rng(seed) {
    let a = hash(String(seed));
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  // แบ่งเงินเก็บของวันลงแค่ไม่เกิน max กอง (สุ่มตามวัน) ยอดรวมเท่ากับ allocate
  // กองที่วันนี้ไม่ได้ เป้ารายวันจะสูงขึ้นเองในวันถัดไป ทุกกองจึงครบเมื่อถึงกำหนด
  // กองที่เหลือ ≤ 3 วันจะครบกำหนดต้องได้เสมอ (แม้จะเกิน max)
  // คืน [{id, name, amt}] เป็นบาทเต็ม เรียงจากมากไปน้อย
  function spread(goals, d, net, max) {
    const list = goals.map(g => ({ g, dn: dailyNeed(g, d), room: Math.max(0, g.amount - savedIn(g, d, true)), left: daysLeft(g, d) })).filter(x => x.dn > 0);
    const total = Math.round(Math.min(Math.max(0, net), list.reduce((a, x) => a + x.dn, 0)));
    if (total <= 0) return [];
    let chosen;
    if (!max || list.length <= max) chosen = list.slice();
    else {
      const r = rng(iso(day(d)) + '|' + list.map(x => x.g.id).join(','));
      chosen = list.filter(x => x.left <= 3);
      const pool = list.filter(x => x.left > 3);
      while (chosen.length < max && pool.length) {
        let w = pool.reduce((a, x) => a + x.dn, 0) * r(), i = 0;
        while (i < pool.length - 1 && (w -= pool[i].dn) > 0) i++;
        chosen.push(pool.splice(i, 1)[0]);
      }
    }
    // แบ่งตามสัดส่วนเป้ารายวัน ไม่เกินยอดที่กองยังขาด ส่วนเกินไหลไปกองอื่น
    const amt = new Map(); let rest = total;
    for (const set of [chosen, list]) {
      for (let pass = 0; pass < 4 && rest > 0.5; pass++) {
        const open = set.filter(x => x.room - (amt.get(x) || 0) > 0.5);
        const w = open.reduce((a, x) => a + x.dn, 0); if (!w) break;
        let given = 0;
        for (const x of open) {
          const cur = amt.get(x) || 0, add = Math.min(x.room - cur, rest * x.dn / w);
          amt.set(x, cur + add); given += add;
        }
        rest -= given;
      }
    }
    // ปัดเป็นบาทเต็มโดยให้ผลรวมคงเดิม
    const xs = [...amt].map(([x, v]) => ({ x, v, f: Math.floor(v) }));
    let diff = Math.round(xs.reduce((a, y) => a + y.v, 0)) - xs.reduce((a, y) => a + y.f, 0);
    xs.sort((p, q) => (q.v - q.f) - (p.v - p.f)).forEach(y => { if (diff > 0) { y.f++; diff--; } });
    return xs.filter(y => y.f > 0).map(y => ({ id: y.x.g.id, name: y.x.g.name, amt: y.f })).sort((p, q) => q.amt - p.amt);
  }

  function periodLabel(g) {
    if (g.period === 'month') return 'รายเดือน';
    if (g.period === 'year') return 'รายปี';
    return (g.repeat ? 'ทุก ' : '') + g.months + ' เดือน';
  }

  const api = { iso, parse, addMonths, periodRange, daysLeft, savedIn, dailyNeed, allocate, spread, rng, periodLabel };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.JGoals = api;
})(typeof self !== 'undefined' ? self : this);
