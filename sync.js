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

  // ทิศทางซิงก์ตอน login / เปิดแอป / กลับเข้าแอป
  // st.owner  = บัญชีที่ข้อมูลในเครื่องนี้เป็นของ (null = ยังไม่เคยผูก)
  // st.base   = updated_at ของ cloud ตอนซิงก์สำเร็จครั้งล่าสุด (string จากเซิร์ฟเวอร์ เทียบแบบเท่ากันเท่านั้น ไม่พึ่งนาฬิกาเครื่อง)
  // st.dirty  = เครื่องนี้มีการแก้ที่ยังไม่ได้ส่งขึ้น
  // st.cloudAt / st.cloudHas = updated_at ปัจจุบันบน cloud / cloud มีข้อมูลไหม (cloudHas ใช้เมื่อไม่ใช่กรณีลัด)
  function decide(st) {
    const linked = st.owner === st.userId;
    if (st.owner && !linked && st.localHas) return 'ask';               // ข้อมูลในเครื่องเป็นของบัญชีอื่น
    if (linked && st.cloudAt && st.cloudAt === st.base) return st.dirty ? 'push' : 'same';
    if (!st.cloudHas) return st.localHas ? 'push' : 'none';
    if (!st.localHas) return 'pull';
    if (!linked) return 'ask';
    return st.dirty ? 'ask' : 'pull';                                    // cloud เปลี่ยน + เครื่องนี้ก็แก้ = ต้องถาม
  }

  /* ---------- Supabase (browser only) ---------- */
  // ใส่ค่าจาก Supabase → Project Settings → API (anon key เปิดเผยได้ ความปลอดภัยอยู่ที่ RLS)
  const SUPABASE_URL = 'https://xslgfnzmifjvdgotigoo.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_MSk7gMu5ipt4S6XpoDyAqg_dssVlOfK';

  const META_KEY = 'joddee-sync';
  const PUSH_DELAY = 2000;
  let sb = null, user = null, timer = null, held = false, getS = null, onStatus = () => {}, onConflict = () => {};

  const enabled = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY && root.supabase && root.supabase.createClient);
  const asUser = u => u ? { id: u.id, username: String(u.email || '').split('@')[0] } : null;
  const NET = 'ต่อเน็ตไม่ได้ ลองใหม่อีกครั้ง';

  function thError(err) {
    const code = err && (err.code || ''), msg = String(err && err.message || '');
    const e = new Error(msg || code);
    if (code === 'user_already_exists' || /already registered/i.test(msg)) e.th = 'มีคนใช้ชื่อนี้แล้ว ลองชื่ออื่น';
    else if (code === 'invalid_credentials' || /invalid login/i.test(msg)) e.th = 'username หรือรหัสผ่านไม่ถูกต้อง';
    else if (err && (err.status === 0 || err.name === 'TypeError' || /fetch|network/i.test(msg))) e.th = NET;
    else e.th = 'เกิดข้อผิดพลาด ลองใหม่อีกครั้ง';
    return e;
  }
  const conflict = () => { const e = new Error('cloud changed'); e.conflict = true; e.th = 'ข้อมูลในบัญชีเปลี่ยนจากเครื่องอื่น'; return e; };

  // สถานะซิงก์ของเครื่องนี้ เก็บถาวรใน localStorage (อยู่รอดการ reload)
  //   user: บัญชีเจ้าของข้อมูลในเครื่อง, base: updated_at ของ cloud ที่ซิงก์ล่าสุด, dirty: มีการแก้ที่ยังไม่ส่ง
  const META0 = { user: null, base: null, dirty: false };
  function meta() { try { return Object.assign({}, META0, JSON.parse(localStorage.getItem(META_KEY)) || {}); } catch (e) { return Object.assign({}, META0); } }
  function setMeta(p) { const m = Object.assign(meta(), p); try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (e) {} return m; }
  const markDirty = () => setMeta({ dirty: true });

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
    clearTimeout(timer); timer = null; held = false;
    if (sb) await sb.auth.signOut({ scope: 'local' }).catch(() => {});
    user = null;
  }

  // updated_at บน cloud อย่างเดียว (เบา ใช้เช็กว่ามีอะไรเปลี่ยนไหม)
  async function head() {
    const { data, error } = await sb.from('user_data').select('updated_at').eq('user_id', user.id).maybeSingle();
    if (error) throw thError(error);
    return data ? data.updated_at : null;
  }

  async function pull() {
    const { data, error } = await sb.from('user_data').select('data,updated_at').eq('user_id', user.id).maybeSingle();
    if (error) throw thError(error);
    return data ? { data: data.data, at: data.updated_at } : null;
  }

  // เขียนขึ้น cloud ก็ต่อเมื่อ cloud ยังเป็นเวอร์ชัน base อยู่ (ไม่มีเครื่องอื่นเขียนทับไปก่อน)
  // คืน updated_at ใหม่, โยน e.conflict ถ้า cloud เปลี่ยนไปแล้ว
  async function push(s, base) {
    const row = { data: s, updated_at: new Date().toISOString() };
    const q = base
      ? sb.from('user_data').update(row).eq('user_id', user.id).eq('updated_at', base)
      : sb.from('user_data').insert(Object.assign({ user_id: user.id }, row));
    const { data, error } = await q.select('updated_at');
    if (error) { if (error.code === '23505') throw conflict(); throw thError(error); }
    if (!data || !data.length) throw conflict();
    return data[0].updated_at;
  }

  // push แล้วผูกเครื่องนี้กับบัญชี; ถ้ามีการแก้ระหว่างส่ง ให้ยัง dirty ไว้
  async function pushNow(s, base) {
    const sentAt = s.updatedAt;
    const at = await push(s, base);
    setMeta({ user: user.id, base: at, dirty: s.updatedAt !== sentAt });
    return at;
  }

  async function send() {
    clearTimeout(timer); timer = null;
    const m = meta();
    if (!user || !getS || held || m.user !== user.id || !m.dirty) return;
    onStatus('saving');
    try { await pushNow(getS(), m.base); onStatus('saved', Date.now()); }
    catch (e) {
      if (e.conflict) { onStatus('error'); onConflict(); }
      else onStatus(root.navigator && navigator.onLine === false || e.th === NET ? 'offline' : 'error');
    }
  }

  function schedulePush(get, status, conflictFn) {
    getS = get; if (status) onStatus = status; if (conflictFn) onConflict = conflictFn;
    if (!user) return;
    clearTimeout(timer);
    timer = setTimeout(send, PUSH_DELAY);
  }

  const flush = () => (user ? send() : Promise.resolve());
  const hold = v => { held = !!v; };   // true = ห้าม push อัตโนมัติ (รอผู้ใช้เลือกฝั่งข้อมูล)

  if (root.addEventListener) {
    root.addEventListener('online', flush);
    root.document && document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  }

  const api = {
    normUser, validUser, validPass, toEmail, hasData, decide,
    enabled, init, signUp, signIn, signOut, head, pull, push, pushNow, schedulePush, flush, hold,
    meta, setMeta, markDirty,
    get user() { return user; }, get pending() { return meta().dirty; }
  };

  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.JSync = api;
})(typeof self !== 'undefined' ? self : this);
