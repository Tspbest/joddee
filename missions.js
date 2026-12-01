/* จดดี: ภารกิจรายสัปดาห์ / รายเดือน / ภารกิจลับรายวัน + สุ่มรางวัล (window.JMissions, และ Node สำหรับเทส)
   stat(key) → {ride, commit, met, net, incN}
   ภารกิจรายวันโผล่แค่ 2–3 วันต่อสัปดาห์  สถิติของวัน 'YYYY-MM-DD' (index.html เป็นคนคำนวณ)
   ภารกิจคิดจากข้อมูลที่จดอยู่แล้ว ผู้ขับไม่ต้องกดอะไรเพิ่ม เก็บแค่ว่ารับรางวัลแล้วหรือยัง */
(function (root) {
  'use strict';
  const G = typeof module === 'object' && module.exports ? require('./goals.js') : root.JGoals;
  const { iso, rng } = G;
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const day = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const weekStart = d => addDays(day(d), -((d.getDay() + 6) % 7)); // จันทร์

  const CAT = {
    ride: n => `ออกวิ่งครบ ${n} วัน`,
    commit: n => `กดเก็บเข้าเป้าครบ ${n} วัน`,
    met: n => `กำไรถึงเป้าเก็บรายวันครบ ${n} วัน`,
  };
  const N = {
    week: { ride: [4, 5, 6], commit: [4, 5, 6], met: [3, 4, 5] },
    month: { ride: [18, 20, 22], commit: [15, 18, 20], met: [12, 15, 18] },
  };
  const KIND = { week: 'สัปดาห์นี้', month: 'เดือนนี้', rand: 'วันนี้' };
  const LATE = { week: 'สัปดาห์ก่อน', month: 'เดือนก่อน', rand: 'เมื่อวาน' };

  function count(stat, k, start, end) {
    let c = 0;
    for (let d = start; d <= end; d = addDays(d, 1)) if (stat(iso(d))[k]) c++;
    return c;
  }

  function period(kind, start, end, today, stat) {
    const r = rng(kind + iso(start)), keys = Object.keys(CAT);
    keys.splice(r() * 3 | 0, 1); // 2 ภารกิจจาก 3 แบบ
    const upto = end < today ? end : today;
    return keys.map(k => {
      const need = N[kind][k][r() * 3 | 0], have = count(stat, k, start, upto);
      return { id: `${kind}:${iso(start)}:${k}`, kind, title: CAT[k](need), have, need, done: have >= need, end, over: end < today };
    });
  }

  // วันที่มีภารกิจรายวัน: สุ่ม 2–3 วันต่อสัปดาห์ (คงที่ต่อสัปดาห์) คืนเลขวัน 0=จันทร์ … 6=อาทิตย์
  function dailyDays(ws) {
    const r = rng('days' + iso(ws)), idx = [0, 1, 2, 3, 4, 5, 6], out = [], n = r() < 0.5 ? 2 : 3;
    while (out.length < n) out.push(idx.splice(r() * idx.length | 0, 1)[0]);
    return out.sort();
  }

  // ภารกิจรายวัน: โผล่มาแบบสุ่ม 2–3 วันต่อสัปดาห์ เป้าอิงจากผลงานย้อนหลัง 14 วัน
  function secret(d, stat) {
    d = day(d); const ws = weekStart(d);
    if (!dailyDays(ws).includes(Math.round((d - ws) / 864e5))) return null;
    const r = rng('rand' + iso(d));
    const hist = [];
    for (let i = 1; i <= 14; i++) { const s = stat(iso(addDays(d, -i))); if (s.ride) hist.push(s); }
    const avg = f => hist.length ? hist.reduce((a, s) => a + f(s), 0) / hist.length : 0;
    const s = stat(iso(d)), id = 'rand:' + iso(d), base = { id, kind: 'rand', end: d };
    const pick = r();
    if (pick < 0.4) {
      const x = Math.max(300, Math.ceil(avg(s => s.net) * 1.15 / 50) * 50);
      return { ...base, title: `ทำกำไรวันนี้ให้ถึง ฿${x.toLocaleString('th-TH')}`, have: Math.max(0, Math.round(s.net)), need: x, money: true };
    }
    if (pick < 0.75) {
      const n = Math.max(3, Math.round(avg(s => s.incN)) + 1);
      return { ...base, title: `บันทึกรายได้ให้ครบ ${n} รอบวันนี้`, have: s.incN, need: n };
    }
    return { ...base, title: 'กดเก็บเงินเข้าเป้าวันนี้', have: s.commit ? 1 : 0, need: 1 };
  }

  // ภารกิจที่แสดง: ของรอบนี้ทั้งหมด + ของรอบก่อนที่ทำสำเร็จแต่ยังไม่เปิดรางวัล
  function list(today, stat, claimed) {
    today = day(today); claimed = claimed || {};
    const ws = weekStart(today), ms = new Date(today.getFullYear(), today.getMonth(), 1);
    const pw = addDays(ws, -7), pm = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const late = [...period('week', pw, addDays(ws, -1), today, stat), ...period('month', pm, addDays(ms, -1), today, stat)];
    const y = secret(addDays(today, -1), stat); if (y) { y.over = true; late.push(y); }
    const now = [...period('week', ws, addDays(ws, 6), today, stat), ...period('month', ms, new Date(today.getFullYear(), today.getMonth() + 1, 0), today, stat)];
    const t = secret(today, stat); if (t) now.unshift(t);
    return [...late.filter(m => m.done && !claimed[m.id]), ...now].map(m => ({ ...m, claimed: !!claimed[m.id], label: (m.over ? LATE : KIND)[m.kind] }));
  }

  // hide = โอกาสที่จะแอบเพิ่มเงินเก็บ, save = ยอดที่แอบเพิ่ม, cash = เงินรางวัลที่ให้โอนออกจากกองมาใช้, stars = ดาวที่ได้
  const TABLE = {
    week: { hide: 0.8, save: [30, 50, 80, 100], cash: [40, 60, 80, 100], stars: 3 },
    month: { hide: 0.9, save: [100, 150, 200, 300], cash: [100, 150, 200], stars: 10 },
    rand: { hide: 0.7, save: [10, 20, 30, 50], cash: [20, 30, 50], stars: 1 },
  };
  const BADGES = ['🏍️', '⛽', '🌟', '🔥', '💎', '🏆', '🥇', '🍀', '🚀', '🎯', '🧧', '👑', '🐯', '🌈', '⚡'];

  // สุ่มรางวัล: ผู้ขับเห็น cash (เงินรางวัล ให้โอนออกจากกองเงินเก็บมาใช้) / badge (เหรียญสะสม) / star (ดาว)
  // และอาจได้ hide = ยอดที่แอบรวมเข้าไปในรายการโอนเข้ากองเงินเก็บของวัน โดยไม่บอกว่าเป็นรางวัล
  // owned = เหรียญที่มีแล้ว, r = ฟังก์ชันสุ่ม 0..1
  function roll(kind, owned, r) {
    const t = TABLE[kind], pick = a => a[r() * a.length | 0];
    const free = BADGES.filter(b => !(owned || []).includes(b)), w = r();
    const out = w < 0.5 ? { type: 'cash', amt: pick(t.cash) }
      : w < 0.75 && free.length ? { type: 'badge', badge: pick(free) }
      : { type: 'star', stars: t.stars };
    if (r() < t.hide) out.hide = pick(t.save);
    return out;
  }

  const api = { weekStart, dailyDays, list, roll, BADGES };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.JMissions = api;
})(typeof self !== 'undefined' ? self : this);
