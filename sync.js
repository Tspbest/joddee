/* จดดี: login + ซิงก์ข้อมูลกับ Supabase
   ใช้ได้ทั้งในเบราว์เซอร์ (window.JSync) และใน Node สำหรับเทส (module.exports) */
(function (root) {
  'use strict';

  /* ---------- pure helpers (tested in tests/sync.test.cjs) ---------- */
  const EMAIL_DOMAIN = '@users.joddee.app';
  const normUser = u => String(u || '').trim().toLowerCase();
  const validUser = u => /^[a-z0-9_]{3,20}$/.test(normUser(u));
  const validPass = p => String(p || '').length >= 8;
  const toEmail = u => normUser(u) + EMAIL_DOMAIN;

  function hasData(s) {
    if (!s) return false;
    if (Array.isArray(s.goals) && s.goals.length) return true;
    return Object.values(s.days || {}).some(d => Array.isArray(d) && d.length);
  }

  // ทิศทางซิงก์ตอน login / เปิดแอป
  function decide(local, cloud, linked) {
    if (!hasData(cloud)) return hasData(local) ? 'push' : 'none';
    if (!hasData(local)) return 'pull';
    const lt = local.updatedAt || 0, ct = cloud.updatedAt || 0;
    if (lt === ct) return 'same';
    if (!linked) return 'ask';
    return lt > ct ? 'push' : 'pull';
  }

  const api = { normUser, validUser, validPass, toEmail, hasData, decide };

  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.JSync = api;
})(typeof self !== 'undefined' ? self : this);
