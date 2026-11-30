# Login + ซิงก์ข้อมูลข้ามเครื่อง Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ผู้ใช้ login ด้วย username + password แล้วข้อมูล `S` ซิงก์ขึ้น Supabase เปิดจากเครื่องไหนก็ได้ โดยแอปยังใช้งานแบบออฟไลน์และไม่ login ได้เหมือนเดิม

**Architecture:** ตรรกะซิงก์แยกไว้ใน `sync.js` (ไฟล์เดียว ใช้ได้ทั้งในเบราว์เซอร์เป็น `window.JSync` และใน Node สำหรับเทส) ส่วนที่ตัดสินใจ (ตรวจ username, เลือกทิศทางซิงก์) เป็นฟังก์ชันล้วนที่เทสด้วย `node --test` ส่วนที่คุย Supabase เป็นชั้นบางๆ ที่ทดสอบในเบราว์เซอร์ `index.html` เรียกใช้ผ่าน `save()` และส่วน UI ใหม่ใน settings

**Tech Stack:** HTML/CSS/JS ล้วน, `@supabase/supabase-js@2.45.4` (UMD จาก jsdelivr), Supabase Postgres + Auth, Node 26 `node:test`

**Spec:** `docs/superpowers/specs/2026-11-30-cloud-sync-design.md`

## Global Constraints

- Login ไม่บังคับ: ทุก flow เดิมต้องทำงานได้โดยไม่ login และไม่มีเน็ต
- `save()` เขียน localStorage ทันทีเสมอ การส่งขึ้น cloud ต้องไม่ทำให้การจดช้าลง (debounce 2000 ms)
- Username: `^[a-z0-9_]{3,20}$` (แปลงเป็นตัวเล็กก่อนตรวจ), password อย่างน้อย 8 ตัว
- อีเมลภายใน: `<username>@users.joddee.app` ผู้ใช้ไม่เห็น
- ตาราง `user_data(user_id uuid pk → auth.users on delete cascade, data jsonb not null, updated_at timestamptz not null default now())` + RLS เฉพาะ `auth.uid() = user_id`
- ข้อความทั้งหมดในแอปเป็นภาษาไทย ใช้ class/token เดิม (`.btn`, `.btn.sub`, `.field`, `.lbl`, `.form`, `dialog`)
- Service worker: `CACHE='joddee-v2'`, `sync.js` อยู่ใน `SHELL`, cache-first ให้ `cdn.jsdelivr.net`, ห้าม cache request ไป `*.supabase.co`
- ห้ามแอดมินหรือ client เห็นรหัสผ่าน ห้ามเก็บรหัสผ่านใน localStorage
- ก่อนทับข้อมูลฝั่งใดจากการเลือกใน conflict ให้ดาวน์โหลดไฟล์สำรองของฝั่งที่ถูกทับอัตโนมัติ

## Review Focus

1. **Login ครั้งแรกบนเครื่องที่มีข้อมูลอยู่แล้ว + บัญชีว่าง**: ข้อมูลในเครื่องต้องถูกส่งขึ้น ไม่หาย → `decide` test `cloud empty + local data → push` (Task 2)
2. **เครื่องใหม่ที่ว่าง login บัญชีที่มีข้อมูล**: ต้องดึงลงมา ไม่ส่งข้อมูลว่างขึ้นไปทับ → test `local blank → pull` (Task 2)
3. **Login บนเครื่องที่ไม่เคยผูกกับบัญชีนี้ และทั้งสองฝั่งมีข้อมูล**: ต้องถาม ไม่ตัดสินเองจากเวลา → test `unlinked both have data → ask` (Task 2)
4. **ไม่มีเน็ตตอนจด**: บันทึกในเครื่องสำเร็จ, push ล้มเหลวแบบเงียบ, แล้วส่งเมื่อ `online` → ตรวจในเบราว์เซอร์ด้วย DevTools offline (Task 4 Step 6)
5. **Username ตัวใหญ่ / มีช่องว่างหัวท้าย**: `" Best_01 "` ต้องกลายเป็น `best_01` ไม่ใช่สร้างบัญชีซ้ำ → test `normalizes case and whitespace` (Task 2)

---

## File Structure

| ไฟล์ | หน้าที่ |
|---|---|
| Create `supabase/schema.sql` | ตาราง + RLS ให้ผู้ใช้ copy ไปรัน |
| Create `sync.js` | ฟังก์ชันล้วน + ชั้นคุย Supabase + debounce push |
| Create `tests/sync.test.cjs` | เทสฟังก์ชันล้วนด้วย `node --test` |
| Modify `index.html` | โหลดสคริปต์, `S.updatedAt` ใน `save()`, ส่วน "บัญชีและซิงก์", dialog conflict, wiring |
| Modify `sw.js` | cache v2 + CDN |
| Modify `map.md`, `README.md` | อัปเดตแผนที่และวิธีตั้งค่า Supabase |

---

### Task 1: Schema ฝั่ง Supabase

**Files:**
- Create: `supabase/schema.sql`

**Interfaces:**
- Produces: ตาราง `public.user_data` ตาม Global Constraints; policies `select own`, `insert own`, `update own` ทั้งหมดใช้ `auth.uid() = user_id`

- [ ] **Step 1: เขียน `supabase/schema.sql`**

`create table if not exists`, `alter table ... enable row level security`, สาม policy (`for select using`, `for insert with check`, `for update using ... with check`) ทั้งหมด `to authenticated` ไม่มี policy delete (ลบบัญชีผ่าน dashboard แล้ว cascade) หัวไฟล์มีคอมเมนต์ภาษาไทย: วิธีรันใน SQL Editor และเตือนให้ปิด Authentication → Sign In / Providers → Email → "Confirm email"

- [ ] **Step 2: ตรวจไวยากรณ์**

Run: `grep -c "create policy" supabase/schema.sql`
Expected: `3` (รันจริงได้เมื่อเจ้าของสร้าง project แล้ว)

- [ ] **Step 3: Commit**

```bash
git add supabase/schema.sql
git commit -m "feat(sync): add Supabase schema with row-level security"
```

---

### Task 2: ฟังก์ชันล้วนใน `sync.js`

**Files:**
- Create: `sync.js`
- Test: `tests/sync.test.cjs`

**Interfaces:**
- Produces (บน `window.JSync` และ `module.exports`):
  - `normUser(u: string) -> string` — trim + lowercase
  - `validUser(u: string) -> boolean` — ตรวจ `normUser(u)` กับ regex
  - `validPass(p: string) -> boolean` — `p.length >= 8`
  - `toEmail(u: string) -> string` — `normUser(u) + '@users.joddee.app'`
  - `hasData(s) -> boolean` — มีรายการใน `days` อย่างน้อย 1 วันที่ไม่ว่าง หรือมี `goals` อย่างน้อย 1
  - `decide(local, cloud, linked: boolean) -> 'none'|'push'|'pull'|'same'|'ask'` — `local` คือ `S`, `cloud` คือ `data` jsonb จาก cloud หรือ `null`

- [ ] **Step 1: เขียนเทสที่ล้ม**

`tests/sync.test.cjs` ใช้ `require('node:test')`, `require('node:assert/strict')`, `require('../sync.js')`:

```js
const S0={v:1,days:{},goals:[],committed:{},presets:{credit:0,fuel:0}};
const withDay=(t)=>({...S0,days:{'2026-11-30':[{id:'a',t:'income',amt:500,ts:1}]},updatedAt:t});
test('normalizes case and whitespace',()=>{assert.equal(normUser(' Best_01 '),'best_01');assert.equal(toEmail(' Best_01 '),'best_01@users.joddee.app')});
test('validUser',()=>{assert.ok(validUser('rider_1'));assert.ok(!validUser('ab'));assert.ok(!validUser('ไรเดอร์'));assert.ok(!validUser('a'.repeat(21)));assert.ok(!validUser('a b c'))});
test('validPass',()=>{assert.ok(validPass('12345678'));assert.ok(!validPass('1234567'))});
test('hasData',()=>{assert.ok(!hasData(S0));assert.ok(!hasData({...S0,days:{'2026-11-30':[]}}));assert.ok(hasData(withDay(1)));assert.ok(hasData({...S0,goals:[{id:'g'}]}))});
test('both empty → none',()=>assert.equal(decide(S0,null,false),'none'));
test('cloud empty + local data → push',()=>{assert.equal(decide(withDay(5),null,false),'push');assert.equal(decide(withDay(5),S0,false),'push')});
test('local blank → pull',()=>assert.equal(decide(S0,withDay(5),false),'pull'));
test('same updatedAt → same',()=>assert.equal(decide(withDay(5),withDay(5),false),'same'));
test('unlinked both have data → ask',()=>assert.equal(decide(withDay(9),withDay(5),false),'ask'));
test('linked newer local → push',()=>assert.equal(decide(withDay(9),withDay(5),true),'push'));
test('linked newer cloud → pull',()=>assert.equal(decide(withDay(5),withDay(9),true),'pull'));
test('missing updatedAt counts as 0',()=>assert.equal(decide(withDay(undefined),withDay(9),true),'pull'));
```

- [ ] **Step 2: รันให้ล้ม**

Run: `node --test tests/`
Expected: FAIL — `Cannot find module '../sync.js'`

- [ ] **Step 3: เขียนฟังก์ชันใน `sync.js`**

ห่อด้วย `(function(root){ ... ; if(typeof module==='object'&&module.exports)module.exports=api; else root.JSync=api; })(typeof self!=='undefined'?self:this);` ลำดับใน `decide`: cloud ว่าง (`!cloud||!hasData(cloud)`) → `hasData(local)?'push':'none'`; local ว่าง → `'pull'`; `updatedAt` เท่ากัน → `'same'`; `!linked` → `'ask'`; แล้วเทียบ `(local.updatedAt||0)` กับ `(cloud.updatedAt||0)`

- [ ] **Step 4: รันให้ผ่าน**

Run: `node --test tests/`
Expected: PASS ทั้ง 12 tests

- [ ] **Step 5: Commit**

```bash
git add sync.js tests/sync.test.cjs
git commit -m "feat(sync): add pure username and sync-direction helpers"
```

---

### Task 3: ชั้นคุย Supabase ใน `sync.js`

**Files:**
- Modify: `sync.js`

**Interfaces:**
- Consumes: `toEmail`, `normUser` (Task 2); global `supabase` จาก CDN UMD
- Produces (บน `JSync`):
  - ค่าคงที่ด้านบนไฟล์ `SUPABASE_URL=''`, `SUPABASE_ANON_KEY=''` (เจ้าของใส่เอง); `enabled() -> boolean` คือทั้งสองค่าไม่ว่างและมี `window.supabase`
  - `init() -> Promise<{id:string,username:string}|null>` — สร้าง client (`persistSession:true`, storageKey `joddee-auth`), คืน user ปัจจุบันจาก `auth.getSession()`
  - `signUp(u,p) -> Promise<user>`, `signIn(u,p) -> Promise<user>`, `signOut() -> Promise<void>` — โยน `Error` ที่มี `.th` เป็นข้อความไทย: บัญชีมีอยู่แล้ว / username หรือรหัสผ่านไม่ถูกต้อง / ต่อเน็ตไม่ได้
  - `pull() -> Promise<object|null>` — `select data` ของตัวเอง (`maybeSingle`)
  - `push(s) -> Promise<void>` — `upsert({user_id, data:s, updated_at:new Date().toISOString()})`
  - `schedulePush(getS: ()=>object, onStatus: (state:'saving'|'saved'|'offline'|'error', at?:number)=>void) -> void` — debounce 2000 ms; ล้มเหลวเพราะเน็ต → ตั้ง `pending=true` และ `onStatus('offline')`
  - `flush() -> Promise<void>` — ถ้า `pending` ให้ push ทันที; ผูกเองกับ `window 'online'` และ `document 'visibilitychange'` (เมื่อกลับมาแสดง)
  - `linkedUser() -> string|null`, `setLinked(id: string|null)` — เก็บใน localStorage key `joddee-sync-linked`

- [ ] **Step 1: เขียนโค้ดตาม Interfaces** (`username` ใน user ได้จากตัดส่วนก่อน `@` ของ email)

- [ ] **Step 2: เทสเดิมยังผ่านใน Node (ไม่มี `window.supabase`)**

Run: `node --test tests/`
Expected: PASS 12 tests; `require` ไม่ throw

- [ ] **Step 3: Commit**

```bash
git add sync.js
git commit -m "feat(sync): add Supabase auth and debounced push"
```

---

### Task 4: UI บัญชีและซิงก์ใน `index.html`

**Files:**
- Modify: `index.html` — `<head>` (สคริปต์), HTML settings ~322–343, dialog ใหม่หลัง `goalSheet` ~384, JS storage ~390–397, backup ~591–611, wiring ~638–655, footer ~345

**Interfaces:**
- Consumes: ทุกอย่างใน `JSync` (Task 2–3)
- Produces: `downloadBackup(data, label: string)` (แยกจาก `exportBtn` เดิม), `renderAccount()`, `syncOnLogin(user)`

- [ ] **Step 1: โหลดสคริปต์** — ก่อน `<script>` หลักใส่ `<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>` และ `<script src="sync.js"></script>` (ถ้า CDN โหลดไม่ได้ แอปต้องยังทำงาน: ทุกที่เช็ก `JSync.enabled()`)

- [ ] **Step 2: `save()`** — ตั้ง `S.updatedAt=Date.now()` ก่อนเขียน localStorage; หลังเขียนสำเร็จ ถ้ามี user ให้ `JSync.schedulePush(()=>S, renderSyncStatus)` ยกเว้นการ save ที่มาจากการ pull (ใช้พารามิเตอร์ `save({fromCloud:true})` ที่ไม่แตะ `updatedAt` และไม่ push)

- [ ] **Step 3: HTML ส่วน "บัญชีและซิงก์"** — `<h4>` แรกใน `.set-body` สองสถานะ:
  - ยังไม่ login (`#acctOut`): `.form` มี `#aUser` (autocomplete `username`, autocapitalize off), `#aPass` (type password, autocomplete `current-password`), ปุ่ม `#signInBtn` "เข้าสู่ระบบ", `#signUpBtn` (`.btn.sub`) "สมัครใหม่", `<p id="acctMsg" role="alert">`
  - login แล้ว (`#acctIn`): "เข้าสู่ระบบเป็น **{username}**", `#syncStatus` (เช่น "ซิงก์แล้ว 14:05" / "กำลังบันทึก…" / "ออฟไลน์ จะซิงก์เมื่อมีเน็ต"), ปุ่ม `#signOutBtn` "ออกจากระบบ"
  - ถ้า `!JSync.enabled()` ซ่อนทั้งส่วน; `#foot` และ `#backupNote` เปลี่ยนเป็น "ซิงก์กับบัญชี {username}" เมื่อ login

- [ ] **Step 4: dialog `#syncSheet`** — หัว "ข้อมูลไม่ตรงกัน", สองปุ่ม `#useLocal` "ใช้ข้อมูลในเครื่องนี้ (แก้ล่าสุด {วันเวลา})" และ `#useCloud` "ใช้ข้อมูลในบัญชี (แก้ล่าสุด {วันเวลา})", ข้อความ "ข้อมูลอีกฝั่งจะถูกดาวน์โหลดเป็นไฟล์สำรองไว้ก่อน" ปิดด้วย Esc/backdrop = ยังไม่ซิงก์ (ไม่ setLinked) แล้วถามใหม่ครั้งหน้า

- [ ] **Step 5: `syncOnLogin(user)`** — `cloud=await JSync.pull()`; `d=decide(S,cloud,JSync.linkedUser()===user.id)`:
  `push` → `JSync.push(S)`; `pull` → `S=Object.assign(blank(),cloud);save({fromCloud:true});render();renderBackupNote()`; `ask` → เปิด `#syncSheet` (เลือกแล้ว `downloadBackup` ฝั่งที่ถูกทับ แล้ว push/pull); ทุกกรณีที่สำเร็จ `JSync.setLinked(user.id)` เรียกตอน `init()` คืน user, หลัง signIn/signUp และตอน `visibilitychange` กลับมาแสดง (ก่อน push ค้าง)
  Sign out: `confirm('ล้างข้อมูลในเครื่องนี้ด้วยไหม? (ข้อมูลยังอยู่ในบัญชี)')` → ใช่: `S=blank()` แล้ว save; ทั้งสองกรณี `JSync.setLinked(null)`, `JSync.signOut()`

- [ ] **Step 6: ตรวจในเบราว์เซอร์** (ต้องมี URL + key ของ Supabase จริง; ถ้ายังไม่มี ตรวจเฉพาะข้อ a)
  a. ค่าว่าง → ส่วนบัญชีซ่อน, จด/แก้/ลบรายการ/เป้า/backup ทำงานเหมือนเดิม, console ไม่มี error
  b. สมัคร `testrider1` บนเครื่องที่มีข้อมูล → Table Editor มีแถว `user_data` ที่ `data.days` ตรงกัน
  c. หน้าต่าง incognito login บัญชีเดิม → เห็นข้อมูลเดียวกัน
  d. DevTools offline → จดรายการ → สถานะ "ออฟไลน์…" → online → "ซิงก์แล้ว" และ cloud อัปเดต
  e. login ผิดรหัส → ข้อความไทย ไม่ crash; username `ab` → ปุ่มไม่ส่ง และบอกกติกา

- [ ] **Step 7: Commit**

```bash
git add index.html
git commit -m "feat(sync): add account section, conflict prompt and cloud sync wiring"
```

---

### Task 5: Service worker + เอกสาร

**Files:**
- Modify: `sw.js`, `map.md`, `README.md`

- [ ] **Step 1: `sw.js`** — `CACHE='joddee-v2'`, เพิ่ม `'sync.js'` ใน `SHELL`, เงื่อนไข cache-first เพิ่ม `url.host==='cdn.jsdelivr.net'`, ข้าม (`return` ไม่ respondWith) ถ้า `url.host.endsWith('.supabase.co')`

- [ ] **Step 2: ตรวจออฟไลน์** — เปิดแอปครั้งหนึ่งออนไลน์ แล้ว DevTools offline + reload → แอปเปิดได้, `JSync` มีอยู่, จดรายการได้

- [ ] **Step 3: `map.md`** — เพิ่ม `sync.js`, `supabase/`, `tests/`, `docs/` ในตารางไฟล์; อัปเดตเลขบรรทัดและ id ใหม่ (`acctOut`, `acctIn`, `syncStatus`, `syncSheet`, …); เพิ่มแถวงาน "แก้การซิงก์ / login → `sync.js`" และ `node --test tests/`

- [ ] **Step 4: `README.md`** — หัวข้อ "ตั้งค่าซิงก์ (Supabase)" สี่ขั้นตามสเปก "สิ่งที่เจ้าของต้องทำเอง" + "แอดมิน: Authentication → Users / Table Editor → user_data"; แก้บรรทัด "ไม่มีเซิร์ฟเวอร์" ให้ตรงความจริง

- [ ] **Step 5: Commit**

```bash
git add sw.js map.md README.md
git commit -m "feat(sync): cache sync script offline and document setup"
```
