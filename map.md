# map.md — แผนที่โปรเจกต์จดดี

อ่านไฟล์นี้ก่อนเริ่มงาน แล้วเปิดเฉพาะช่วงบรรทัดที่เกี่ยวข้อง ไม่ต้องอ่าน `index.html` ทั้งไฟล์

> เลขบรรทัดเป็นค่าโดยประมาณ (ณ branch `feat/cloud-sync`) ถ้าคลาดไป ให้ `grep` หา **id** หรือ **คอมเมนต์หัวข้อ** ที่ระบุไว้แทน ซึ่งไม่ค่อยเปลี่ยน
> แก้โครงสร้างไฟล์เมื่อไหร่ ให้อัปเดต map นี้ด้วย

## ไฟล์ทั้งหมด

| ไฟล์ | หน้าที่ |
|---|---|
| `index.html` | **แอปเกือบทั้งหมดอยู่ที่นี่** (~770 บรรทัด): CSS + HTML + JS |
| `sync.js` | Login + ซิงก์กับ Supabase (`window.JSync`) **ใส่ `SUPABASE_URL` / `SUPABASE_ANON_KEY` ที่บรรทัด ~31** |
| `supabase/schema.sql` | ตาราง `user_data` + Row Level Security ให้รันใน Supabase SQL Editor |
| `tests/sync.test.cjs` | เทสฟังก์ชันล้วนใน `sync.js` รันด้วย `node --test tests/` |
| `sw.js` | Service worker: cache แอปไว้ใช้ออฟไลน์ (`CACHE='joddee-v2'`) หน้าเว็บกับ `sync.js` ใช้ network ก่อน, ฟอนต์/CDN/ไฟล์อื่นใช้ cache ก่อน, ไม่ cache `*.supabase.co` |
| `manifest.webmanifest` | ข้อมูล PWA (ชื่อ สี ไอคอน) |
| `icon.svg`, `icon-180/192/512.png` | ไอคอนแอป |
| `PRODUCT.md` | ผู้ใช้คือใคร ปัญหาอะไร หลักการออกแบบ **อ่านก่อนตัดสินใจเรื่อง UX หรือสูตรเงิน** |
| `README.md` | คำอธิบายสั้น + วิธีตั้งค่า Supabase + งานแอดมิน |
| `docs/superpowers/` | design และแผนลงมือของฟีเจอร์ซิงก์ |
| `spike/`, `.impeccable/`, `.claude/`, `.superpowers/` | ไฟล์ทดลองและเครื่องมือ ไม่ใช่ส่วนของแอป |

## `index.html` แบ่งเป็น 3 ส่วน

### 1. CSS (`<style>` บรรทัด ~18–231)

| บรรทัด | ส่วน | หา |
|---|---|---|
| 19–30 | Design tokens: สี ฟอนต์ ระยะห่าง มุมโค้ง | `:root{` |
| 31–43 | พื้นฐาน body, `.fig` (ฟอนต์ตัวเลข), `.wrap`, `[hidden]` | |
| 45–57 | หัวแอป + ปุ่มเลื่อนวัน | `/* header */` |
| 59–84 | Hero: ตัวเลข "ใช้ได้วันนี้" + แถบมอเตอร์ไซค์วิ่ง | `/* hero */` |
| 86–91 | กรอบ section / panel | `/* sections */` |
| 93–134 | บันทึกรายการ: แท็บประเภท ช่องเงิน ปุ่มลัด รายการ ปุ่ม `.btn` | `/* logging */` |
| 136–147 | สรุปวันนี้ | `/* summary */` |
| 149–155 | กราฟแท่งรายเดือน | `/* month */` |
| 157–175 | การ์ดเป้าหมาย | `/* goals */` |
| 177–186 | ช่องกรอก `.field`, `.lbl`, `.form`, `.full` | `/* fields */` |
| 188–201 | ตั้งค่า (รวม `#acctMsg`) + footer | `/* settings */` |
| 203–219 | Bottom sheet (`<dialog>`) | `/* sheet (dialog) */` |
| 221–230 | Toast + reduced-motion | `/* toast */` |

สีประเภทรายการ: `--c-income` เขียว, `--c-credit` ม่วง, `--c-fuel` ส้ม, `--c-other` แดง

### 2. HTML (บรรทัด ~233–416)

| บรรทัด | ส่วนบนหน้าจอ | id สำคัญ |
|---|---|---|
| 234–240 | SVG symbol (มอเตอร์ไซค์, ลูกศร) | `#scooter`, `#chev` |
| 243–253 | หัวแอป + เลือกวัน | `prev`, `next`, `dateLabel` |
| 255–268 | Hero "ใช้ได้วันนี้" | `spendable`, `status`, `laneFill`, `rider`, `pct`, `netMeta`, `needMeta`, `setupGoal` |
| 270–288 | บันทึกรายการ | `seg` (แท็บ `data-t`), `addForm`, `amount`, `quick`, `list`, `countLbl` |
| 290–303 | สรุปวันนี้ | `bIncome`, `bCost`, `bNet`, `bSave`, `bSpend`, `commit`, `commitHint` |
| 305–316 | เดือนนี้ | `bars`, `lastDay`, `mNet`, `mSaved`, `mDays`, `monthLbl` |
| 318–322 | เป้าหมายเก็บเงิน | `goals`, `addGoal`, `goalCount` |
| 324–361 | บัญชี ตั้งค่า และสำรองข้อมูล (`<details id="settings">`) | |
| 327–341 | ↳ บัญชีและซิงก์ (ซ่อนถ้ายังไม่ใส่ key) | `acct`, `acctOut` (form), `aUser`, `aPass`, `signInBtn`, `signUpBtn`, `acctMsg`, `acctHelp`, `acctIn`, `acctName`, `syncStatus`, `signOutBtn` |
| 342–360 | ↳ ปุ่มลัด + สำรองข้อมูล + ติดตั้ง | `pCredit`, `pFuel`, `savePresets`, `exportBtn`, `importBtn`, `importFile`, `backupNote` |
| 363 | Footer | `foot` |
| 367–386 | Sheet แก้ไขรายการ | `entrySheet`, `entryForm`, `eTypes`, `eAmt`, `eMemo`, `eDelete` |
| 388–402 | Sheet เป้าหมาย | `goalSheet`, `goalForm`, `gName`, `gAmt`, `gPeriod`, `gPreview`, `gDelete` |
| 404–413 | Sheet ข้อมูลไม่ตรงกัน (เครื่อง vs บัญชี) | `syncSheet`, `sMsg`, `useLocal`, `useCloud` |
| 415–416 | Toast + confetti | `toast`, `toastMsg`, `toastBtn`, `confetti` |

### 3. JavaScript (บรรทัด ~418–767)

| บรรทัด | ส่วน | ฟังก์ชัน / ตัวแปร |
|---|---|---|
| 418–419 | โหลด supabase-js (CDN, async) + `sync.js` | |
| 421–433 | **Storage** | `KEY='joddee-v1'`, `blank()`, `load()`, `SYNC` (= `JSync` หรือ null), `save({fromCloud})` ตั้ง `S.updatedAt` + สั่ง push, state หลัก `S` |
| 435–445 | Helpers | `$`, `fmt` (฿), `iso` (วันที่ → `YYYY-MM-DD`), `esc`, `NAME`, `ORDER`, `uid`, `reduced`; สถานะ UI `cur` (วันที่ดูอยู่), `tab`, `newId` |
| 447–460 | **สูตรเงิน** | `periodKey`, `daysLeft`, `savedIn`, `dailyNeed`, `dayTotals` |
| 462–526 | `render()` วาดทั้งหน้า | แบ่งย่อย `/* hero */` ~475, `/* logging */` ~490, `/* summary */` ~513 |
| 528–541 | `renderMonth(d)` | กราฟแท่ง + สถิติเดือน |
| 543–557 | `renderGoals(d)` | การ์ดเป้าหมาย |
| 559–571 | **Actions** | `stamp()`, `addEntry(t,amt)`, `commitToday()` (กดอีกครั้ง = ยกเลิก) |
| 573–593 | Sheet แก้ไขรายการ | `openEntry(id)`, submit/ลบ ของ `entryForm` |
| 594–626 | Sheet เป้าหมาย | `openGoal(id)`, `goalPreview()`, submit/ลบ ของ `goalForm` (ต้องมี submitter `value=save`), ปิด dialog |
| 627–650 | สำรองข้อมูล | `downloadBackup(data,label)`, export, import (`importFile`), `renderBackupNote()` |
| 652–724 | **บัญชี + ซิงก์** | `renderSyncStatus`, `renderAccount`, `useCloud`, `askSide(cloudData, foreign)`, `syncOnLogin`, `doAuth('in'|'up')`, sign out, เริ่มตอน `load` และซิงก์ใหม่ตอนกลับเข้าแอป |
| 726–733 | `toast(msg,action,fn)` | มีปุ่ม action (เช่น เลิกทำ) ได้ |
| 735–749 | Motion | `animateNum(id,to)`, `confetti()` |
| 751–767 | **Wiring** | ผูก event ปุ่มทั้งหมด, ข้ามเที่ยงคืน (`visibilitychange`), ลงทะเบียน service worker |

## `sync.js`

| ส่วน | ฟังก์ชัน |
|---|---|
| pure helpers (มีเทส) | `normUser`, `validUser` (`^[a-z0-9_]{3,20}$`), `validPass` (≥ 8), `toEmail` (`<user>@users.joddee.app`), `hasData`, `decide(st)` → `none/push/pull/same/ask` |
| สถานะเครื่อง | `meta()` / `setMeta(p)` / `markDirty()` เก็บใน localStorage `joddee-sync` = `{user: เจ้าของข้อมูลในเครื่อง, base: updated_at ของ cloud ที่ซิงก์ล่าสุด, dirty}` |
| Supabase | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `enabled`, `init`, `signUp`, `signIn`, `signOut`, `head` (updated_at อย่างเดียว), `pull` → `{data, at}`, `push(s, base)` (**เขียนเฉพาะเมื่อ cloud ยังเป็น `base`** ไม่งั้นโยน `e.conflict`), `pushNow`, `schedulePush(getS, onStatus, onConflict)` (debounce 2 วิ), `flush` (ตอน online / ตอนแอปถูกพับ), `hold(true)` = ห้าม push อัตโนมัติ, getter `user`, `pending` |

กติกาซิงก์ (ห้ามทำข้อมูลหาย):
- เทียบเวอร์ชันด้วย `updated_at` ของ cloud แบบ "เท่ากันไหม" เท่านั้น ไม่เทียบนาฬิกาเครื่อง
- ไม่มีการเขียนทับ cloud แบบไม่ดูก่อน: push เป็น update แบบมีเงื่อนไข `updated_at = base`
- `syncOnLogin` (index.html) รันตอน login / เปิดแอป / กลับเข้าแอป: `hold` → `head` → (ถ้า cloud เปลี่ยน) `pull` → `decide` → push / pull / ถามด้วย `syncSheet` (ดาวน์โหลดไฟล์สำรองฝั่งที่ถูกทับก่อน)
- ปิด `syncSheet` โดยไม่เลือก = ยัง `hold` อยู่ ไม่มีอะไรถูกส่งขึ้นจนกว่าจะเลือก
- ข้อมูลในเครื่องเป็นของบัญชีอื่น (`meta.user` ≠ คนที่ login) → ถามเสมอ
- ออกจากระบบ: เสนอให้ล้างข้อมูลในเครื่องได้เฉพาะเมื่อซิงก์ครบแล้ว

## โครงสร้างข้อมูล

`S` ใน localStorage key `joddee-v1` และในคอลัมน์ `user_data.data` บน Supabase:

```js
{
  v: 1,
  days:      { "2026-11-30": [ {id, t:'income'|'credit'|'fuel'|'other', amt, ts, memo?} ] },
  goals:     [ {id, name, amount, period:'month'|'year', saved:{ "YYYY-MM-DD": บาท }} ],
  committed: { "YYYY-MM-DD": ยอดที่กันเข้าเป้าวันนั้น },
  presets:   { credit, fuel },   // ปุ่มลัด
  lastBackup?,                    // เวลาที่ export ล่าสุด
  updatedAt                       // เวลาแก้ล่าสุด (ms) ใช้ตัดสินทิศทางซิงก์
}
```

localStorage อื่น: `joddee-auth` (session ของ Supabase), `joddee-sync` (สถานะซิงก์ของเครื่อง ดู `meta()`)

## สูตรหลัก (ดู `money math` + ต้น `render()`)

- `net` = รายได้ − (เครดิต + น้ำมัน + อื่นๆ) → `dayTotals`
- เป้าต่อวันของแต่ละเป้า = (ยอดเป้า − ที่เก็บแล้วในงวดนี้ก่อนวันนี้) ÷ วันที่เหลือในงวด → `dailyNeed`
- `need` = ผลรวม `dailyNeed` ทุกเป้า
- **ใช้ได้วันนี้** = `net − need`
- `commitToday` แบ่ง `net` เข้าเป้าตามลำดับใน `S.goals` จนหมด

## งานที่เจอบ่อย → ไปที่ไหน

| อยากทำ | แก้ที่ |
|---|---|
| เปลี่ยนสี / ฟอนต์ / ระยะห่าง | CSS `:root` |
| เพิ่มประเภทรายการใหม่ | HTML `#seg` + `#eTypes`, JS `NAME`/`ORDER`, CSS `--c-*` และ `.d-*`, `dayTotals` |
| เปลี่ยนสูตรเงินที่ใช้ได้ / เป้าต่อวัน | JS `money math` + ต้น `render()` |
| ข้อความสถานะใต้ตัวเลขใหญ่ | `render()` ส่วน `/* hero */` (`#status`) |
| ปุ่มลัดจำนวนเงิน | `render()` ส่วน `/* logging */` (`#quick`) + ตั้งค่า `pCredit`/`pFuel` |
| เพิ่มฟิลด์ในเป้าหมาย | HTML `goalSheet`, JS `openGoal` / submit `goalForm`, `renderGoals` |
| เปลี่ยนรูปแบบข้อมูลที่บันทึก | `blank()`, `load()` + ต้องรองรับข้อมูลเก่า ไฟล์ backup และข้อมูลบน cloud (import/pull ใช้ `Object.assign(blank(),data)`) |
| ใส่ / เปลี่ยน Supabase project | `sync.js` ค่าคงที่ `SUPABASE_URL`, `SUPABASE_ANON_KEY` |
| แก้ login / กติกา username / การซิงก์ | `sync.js` (+ เทสใน `tests/sync.test.cjs`), UI ที่ JS `/* account + sync */` และ HTML `#acct`, `#syncSheet` |
| สิทธิ์ในฐานข้อมูล | `supabase/schema.sql` แล้วรันใหม่ใน SQL Editor |
| แอนิเมชัน | CSS hero/`.rider`, JS `animateNum`, `confetti` |
| ออฟไลน์ / อัปเดตไม่ขึ้น | `sw.js` เปลี่ยนชื่อ `CACHE` เพื่อบังคับล้าง cache; ถ้าเพิ่มไฟล์ใหม่ให้ใส่ใน `SHELL` |

## รันดูในเครื่อง / เทส

เปิดผ่าน HTTP (service worker ไม่ทำงานบน `file://`):

```bash
python3 -m http.server 5178
```

แล้วเปิด http://localhost:5178

```bash
node --test tests/
```
