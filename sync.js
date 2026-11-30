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

  /* ---------- Supabase (browser only) ---------- */
  // ใส่ค่าจาก Supabase → Project Settings → API (anon key เปิดเผยได้ ความปลอดภัยอยู่ที่ RLS)
  const SUPABASE_URL = '';
  const SUPABASE_ANON_KEY = '';

  const LINK_KEY = 'joddee-sync-linked';
  const PUSH_DELAY = 2000;
  let sb = null, user = null, timer = null, pending = false, getS = null, onStatus = () => {};

  const enabled = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY && root.supabase && root.supabase.createClient);
  const asUser = u => u ? { id: u.id, username: String(u.email || '').split('@')[0] } : null;

  function thError(err) {
    const code = err && (err.code || ''), msg = String(err && err.message || '');
    const e = new Error(msg || code);
    if (code === 'user_already_exists' || /already registered/i.test(msg)) e.th = 'มีคนใช้ชื่อนี้แล้ว ลองชื่ออื่น';
    else if (code === 'invalid_credentials' || /invalid login/i.test(msg)) e.th = 'username หรือรหัสผ่านไม่ถูกต้อง';
    else if (err && (err.status === 0 || err.name === 'TypeError' || /fetch|network/i.test(msg))) e.th = 'ต่อเน็ตไม่ได้ ลองใหม่อีกครั้ง';
    else e.th = 'เกิดข้อผิดพลาด ลองใหม่อีกครั้ง';
    return e;
  }

  async function init() {
    if (!enabled()) return null;
    if (!sb) sb = root.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'joddee-auth' }
    });
    const { data } = await sb.auth.getSession();
    user = asUser(data.session && data.session.user);
    return user;
  }

  async function signUp(u, p) {
    await init();
    const { data, error } = await sb.auth.signUp({ email: toEmail(u), password: p });
    if (error) throw thError(error);
    if (!data.session) { const e = new Error('no session'); e.th = 'ระบบยังเปิดยืนยันอีเมลอยู่ ให้แอดมินปิด "Confirm email" ใน Supabase'; throw e; }
    return (user = asUser(data.user));
  }

  async function signIn(u, p) {
    await init();
    const { data, error } = await sb.auth.signInWithPassword({ email: toEmail(u), password: p });
    if (error) throw thError(error);
    return (user = asUser(data.user));
  }

  async function signOut() {
    clearTimeout(timer); pending = false;
    if (sb) await sb.auth.signOut({ scope: 'local' }).catch(() => {});
    user = null;
  }

  async function pull() {
    if (!user) return null;
    const { data, error } = await sb.from('user_data').select('data').eq('user_id', user.id).maybeSingle();
    if (error) throw thError(error);
    return data ? data.data : null;
  }

  async function push(s) {
    if (!user) return;
    const { error } = await sb.from('user_data')
      .upsert({ user_id: user.id, data: s, updated_at: new Date().toISOString() });
    if (error) throw thError(error);
  }

  async function send() {
    if (!user || !getS) return;
    clearTimeout(timer); timer = null;
    onStatus('saving');
    try { await push(getS()); pending = false; onStatus('saved', Date.now()); }
    catch (e) { pending = true; onStatus(root.navigator && navigator.onLine === false || e.th === 'ต่อเน็ตไม่ได้ ลองใหม่อีกครั้ง' ? 'offline' : 'error'); }
  }

  function schedulePush(get, status) {
    if (!user) return;
    getS = get; if (status) onStatus = status;
    pending = true; clearTimeout(timer);
    timer = setTimeout(send, PUSH_DELAY);
  }

  const flush = () => (pending && user ? send() : Promise.resolve());

  function linkedUser() { try { return localStorage.getItem(LINK_KEY); } catch (e) { return null; } }
  function setLinked(id) { try { id ? localStorage.setItem(LINK_KEY, id) : localStorage.removeItem(LINK_KEY); } catch (e) {} }

  if (root.addEventListener) {
    root.addEventListener('online', flush);
    root.document && document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  }

  const api = {
    normUser, validUser, validPass, toEmail, hasData, decide,
    enabled, init, signUp, signIn, signOut, pull, push, schedulePush, flush, linkedUser, setLinked,
    get user() { return user; }, get pending() { return pending; }
  };

  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.JSync = api;
})(typeof self !== 'undefined' ? self : this);
