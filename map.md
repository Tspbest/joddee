# map.md — แผนที่โปรเจกต์จดดี

อ่านไฟล์นี้ก่อนเริ่มงาน แล้วเปิดเฉพาะช่วงบรรทัดที่เกี่ยวข้อง ไม่ต้องอ่าน `index.html` ทั้งไฟล์

> เลขบรรทัดเป็นค่าโดยประมาณ (ณ branch `feat/cloud-sync`) ถ้าคลาดไป ให้ `grep` หา **id** หรือ **คอมเมนต์หัวข้อ** ที่ระบุไว้แทน ซึ่งไม่ค่อยเปลี่ยน
> แก้โครงสร้างไฟล์เมื่อไหร่ ให้อัปเดต map นี้ด้วย

## ไฟล์ทั้งหมด

| ไฟล์ | หน้าที่ |
|---|---|
| `index.html` | **แอปเกือบทั้งหมดอยู่ที่นี่** (~817 บรรทัด): CSS + HTML + JS |
| `goals.js` | **สูตรเป้าหมายเก็บเงิน** (`window.JGoals`): รอบของเป้า, เงินต่อวัน, แบ่งกำไรเข้ากองเงินเก็บ |
| `sync.js` | Login + ซิงก์กับ Supabase (`window.JSync`) **ใส่ `SUPABASE_URL` / `SUPABASE_ANON_KEY` ที่บรรทัด ~31** |
| `supabase/schema.sql` | ตาราง `user_data` + Row Level Security ให้รันใน Supabase SQL Editor |
| `tests/` | `goals.test.cjs` (สูตรเป้า), `sync.test.cjs` (ซิงก์) รันด้วย `node --test tests/` |
| `sw.js` | Service worker: cache แอปไว้ใช้ออฟไลน์ (`CACHE='joddee-v3'`) หน้าเว็บกับไฟล์ `.js` ของแอปใช้ network ก่อน, ฟอนต์/CDN/ไฟล์อื่นใช้ cache ก่อน, ไม่ cache `*.supabase.co` |
| `manifest.webmanifest` | ข้อมูล PWA (ชื่อ สี ไอคอน) |
| `icon.svg`, `icon-180/192/512.png` | ไอคอนแอป |
| `PRODUCT.md` | ผู้ใช้คือใคร ปัญหาอะไร หลักการออกแบบ **อ่านก่อนตัดสินใจเรื่อง UX หรือสูตรเงิน** |
| `README.md` | คำอธิบายสั้น + วิธีตั้งค่า Supabase + งานแอดมิน |
| `docs/superpowers/` | design และแผนลงมือของฟีเจอร์ซิงก์ |
| `spike/`, `.impeccable/`, `.claude/`, `.superpowers/` | ไฟล์ทดลองและเครื่องมือ ไม่ใช่ส่วนของแอป |

## `index.html` แบ่งเป็น 3 ส่วน

### 1. CSS (`<style>` บรรทัด ~18–239)

| บรรทัด | ส่วน | หา |
|---|---|---|
| 19–30 | Design tokens: สี ฟอนต์ ระยะห่าง มุมโค้ง | `:root{` |
| 31–43 | พื้นฐาน body, `.fig` (ฟอนต์ตัวเลข), `.wrap`, `[hidden]` | |
| 45–57 | หัวแอป + ปุ่มเลื่อนวัน | `/* header */` |
| 59–84 | Hero: ตัวเลข "ใช้ได้วันนี้" + แถบมอเตอร์ไซค์วิ่ง | `/* hero */` |
| 86–91 | กรอบ section / panel | `/* sections */` |
| 93–134 | บันทึกรายการ: แท็บประเภท (3 แท็บ) ช่องเงิน ปุ่มลัด รายการ ปุ่ม `.btn` | `/* logging */` |
| 136–154 | สรุปวันนี้ + รายการโอนเข้ากอง `.xfer` | `/* summary */` |
| 156–162 | กราฟแท่งรายเดือน | `/* month */` |
| 164–183 | การ์ดเป้าหมาย (`.per.month/.year/.span`) | `/* goals */` |
| 185–194 | ช่องกรอก `.field`, `.lbl`, `.form`, `.full` | `/* fields */` |
| 196–209 | ตั้งค่า (รวม `#acctMsg`), `.row2` + footer | `/* settings */` |
| 211–227 | Bottom sheet (`<dialog>`) | `/* sheet (dialog) */` |
| 229–238 | Toast + reduced-motion | `/* toast */` |

สีประเภทรายการ: `--c-income` เขียว, `--c-fuel` ส้ม, `--c-other` แดง · สีเป้า: เดือน `--teal`, ปี `--violet`, กำหนดเดือน `--c-fuel`

### 2. HTML (บรรทัด ~241–424)

| บรรทัด | ส่วนบนหน้าจอ | id สำคัญ |
|---|---|---|
| 242–248 | SVG symbol (มอเตอร์ไซค์, ลูกศร) | `#scooter`, `#chev` |
| 251–261 | หัวแอป + เลือกวัน | `prev`, `next`, `dateLabel` |
| 263–276 | Hero "ใช้ได้วันนี้" | `spendable`, `status`, `laneFill`, `rider`, `pct`, `netMeta`, `needMeta`, `setupGoal` |
| 278–295 | บันทึกรายการ (รายได้ / น้ำมัน / อื่นๆ) | `seg` (แท็บ `data-t`), `addForm`, `amount`, `quick`, `list`, `countLbl` |
| 297–311 | สรุปวันนี้ + โอนเข้ากองเงินเก็บ | `bIncome`, `bCost`, `bNet`, `bSave`, `bSpend`, `xfer`, `xferH`, `xferList`, `xferNone`, `commit`, `commitHint` |
| 313–324 | เดือนนี้ | `bars`, `lastDay`, `mNet`, `mSaved`, `mDays`, `monthLbl` |
| 326–330 | เป้าหมายเก็บเงิน | `goals`, `addGoal`, `goalCount` |
| 332–366 | บัญชี ตั้งค่า และสำรองข้อมูล (`<details id="settings">`) | |
| 335–349 | ↳ บัญชีและซิงก์ (ซ่อนถ้ายังไม่ใส่ key) | `acct`, `acctOut` (form), `aUser`, `aPass`, `signInBtn`, `signUpBtn`, `acctMsg`, `acctHelp`, `acctIn`, `acctName`, `syncStatus`, `signOutBtn` |
| 351–365 | ↳ ปุ่มลัดค่าน้ำมัน + สำรองข้อมูล + ติดตั้ง | `pFuel`, `savePresets`, `exportBtn`, `importBtn`, `importFile`, `backupNote` |
| 368 | Footer | `foot` |
| 372–390 | Sheet แก้ไขรายการ | `entrySheet`, `entryForm`, `eTypes`, `eAmt`, `eMemo`, `eDelete` |
| 392–410 | Sheet เป้าหมาย | `goalSheet`, `goalForm`, `gName`, `gAmt`, `gPeriod` (`month`/`year`/`span`), `gSpan`, `gMonths`, `gRepeat`, `gPreview`, `gDelete` |
| 412–421 | Sheet ข้อมูลไม่ตรงกัน (เครื่อง vs บัญชี) | `syncSheet`, `sMsg`, `useLocal`, `useCloud` |
| 423–424 | Toast + confetti | `toast`, `toastMsg`, `toastBtn`, `confetti` |

### 3. JavaScript (บรรทัด ~426–815)

| บรรทัด | ส่วน | ฟังก์ชัน / ตัวแปร |
|---|---|---|
| 426–428 | โหลด supabase-js (CDN, async) + `goals.js` + `sync.js` | |
| 430–442 | **Storage** | `KEY='joddee-v1'`, `blank()`, `load()`, `SYNC` (= `JSync` หรือ null), `save({fromCloud})` ตั้ง `S.updatedAt` + สั่ง push, state หลัก `S` |
| 444–454 | Helpers | `$`, `fmt` (฿), `iso` (วันที่ → `YYYY-MM-DD`), `esc`, `NAME`, `ORDER` (income/fuel/other), `uid`, `reduced`; สถานะ UI `cur` (วันที่ดูอยู่), `tab`, `newId` |
| 456–462 | **สูตรเงิน** | ดึง `daysLeft`, `savedIn`, `dailyNeed`, `allocate`, `periodRange`, `periodLabel` จาก `goals.js`; `dayTotals` |
| 464–533 | `render()` วาดทั้งหน้า | แบ่งย่อย `/* hero */` ~477, `/* logging */` ~492, `/* summary */` ~515 (รวมรายการโอน `xfer`) |
| 535–548 | `renderMonth(d)` | กราฟแท่ง + สถิติเดือน |
| 550–568 | `renderGoals(d)` | การ์ดเป้าหมาย: ป้ายรอบ, เงินต่อวัน, วันครบกำหนด, เริ่ม/หมดเวลา |
| 570–582 | **Actions** | `stamp()`, `addEntry(t,amt)`, `commitToday()` ใช้ `allocate` (กดอีกครั้ง = ยกเลิก) |
| 584–604 | Sheet แก้ไขรายการ | `openEntry(id)`, submit/ลบ ของ `entryForm` |
| 605–647 | Sheet เป้าหมาย | `openGoal(id)`, `goalFields()`, `goalPreview()`, submit/ลบ ของ `goalForm` (ต้องมี submitter `value=save`), ปิด dialog |
| 648–671 | สำรองข้อมูล | `downloadBackup(data,label)`, export, import (`importFile`), `renderBackupNote()` |
| 673–759 | **บัญชี + ซิงก์** | `renderSyncStatus`, `renderAccount`, `useCloud`, `askSide(cloudData, foreign)`, `syncOnLogin`, `doAuth('in'|'up')`, sign out, เริ่มตอน `load` และซิงก์ใหม่ตอนกลับเข้าแอป |
| 761–768 | `toast(msg,action,fn)` | มีปุ่ม action (เช่น เลิกทำ) ได้ |
| 770–784 | Motion | `animateNum(id,to)`, `confetti()` |
| 786–795 | ลบรายการเครดิตเก่า | `dropCredit()` ดาวน์โหลดไฟล์สำรองก่อน แล้วลบ `t:'credit'` (เรียกตอนเปิดแอป, import, ดึงจาก cloud) |
| 797–814 | **Wiring** | ผูก event ปุ่มทั้งหมด, ข้ามเที่ยงคืน (`visibilitychange`), ลงทะเบียน service worker |

## `goals.js`

| ฟังก์ชัน | ทำอะไร |
|---|---|
| `periodRange(g, d)` → `{start, end, active}` | รอบของเป้าที่ครอบวัน d; `active=false` = ยังไม่ถึงวันเริ่ม หรือเป้าครั้งเดียวที่เลยกำหนด |
| `addMonths(d, n)` | บวกเดือนแบบไม่ล้น (31 ม.ค. + 1 = 28 ก.พ.) |
| `daysLeft`, `savedIn(g,d,beforeToday)`, `dailyNeed` | วันที่เหลือในรอบ, ยอดที่เก็บในรอบ, เงินต่อวัน |
| `allocate(goals, d, net)` → `[{id,name,amt}]` | แบ่งกำไรเข้ากองตามลำดับเป้า ใช้ทั้งรายการโอนและปุ่มเก็บเข้าเป้า |
| `periodLabel(g)` | `รายเดือน` / `รายปี` / `6 เดือน` / `ทุก 3 เดือน` |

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
  days:      { "2026-11-30": [ {id, t:'income'|'fuel'|'other', amt, ts, memo?} ] },
  goals:     [ {id, name, amount, period:'month'|'year'|'span', months?, repeat?, start?, saved:{ "YYYY-MM-DD": บาท }} ],
             // span = กำหนดจำนวนเดือน: months, start 'YYYY-MM-DD', repeat (true = ครบแล้วเริ่มรอบใหม่)
  committed: { "YYYY-MM-DD": ยอดที่กันเข้าเป้าวันนั้น },
  presets:   { fuel },           // ปุ่มลัด
  lastBackup?,                    // เวลาที่ export ล่าสุด
  updatedAt                       // เวลาแก้ล่าสุด (ms) ใช้ตัดสินทิศทางซิงก์
}
```

localStorage อื่น: `joddee-auth` (session ของ Supabase), `joddee-sync` (สถานะซิงก์ของเครื่อง ดู `meta()`)

## สูตรหลัก (ดู `goals.js` + ต้น `render()`)

**เครดิต Grab ไม่ใช่รายจ่าย** (เป็นเงินประกันที่ได้คืนจากลูกค้า) แอปจึงไม่บันทึกเครดิตเลย


- `net` = รายได้ − (น้ำมัน + อื่นๆ) → `dayTotals`
- เป้าต่อวันของแต่ละเป้า = (ยอดเป้า − ที่เก็บแล้วในรอบนี้ก่อนวันนี้) ÷ วันที่เหลือในรอบ → `dailyNeed` (รอบ: เดือน/ปีปฏิทิน หรือ N เดือนนับจากวันสร้างเป้า)
- `need` = ผลรวม `dailyNeed` ทุกเป้า
- **ใช้ได้วันนี้** = `net − need`
- `allocate` แบ่ง `net` เข้ากองตามลำดับใน `S.goals` → แสดงใน "ต้องโอนเข้ากองเงินเก็บ" และ `commitToday` บันทึกตามนั้น

## งานที่เจอบ่อย → ไปที่ไหน

| อยากทำ | แก้ที่ |
|---|---|
| เปลี่ยนสี / ฟอนต์ / ระยะห่าง | CSS `:root` |
| เพิ่มประเภทรายการใหม่ | HTML `#seg` + `#eTypes`, JS `NAME`/`ORDER`, CSS `.seg`/`.types` (จำนวนคอลัมน์ + ความกว้าง `.thumb`), `--c-*` และ `.d-*` |
| เปลี่ยนสูตรเงินที่ใช้ได้ / เป้าต่อวัน / รอบของเป้า | `goals.js` (+ เทส `tests/goals.test.cjs`) + ต้น `render()` |
| ข้อความสถานะใต้ตัวเลขใหญ่ | `render()` ส่วน `/* hero */` (`#status`) |
| ปุ่มลัดจำนวนเงิน | `render()` ส่วน `/* logging */` (`#quick`) + ตั้งค่า `pFuel` |
| เพิ่มฟิลด์ในเป้าหมาย | HTML `goalSheet`, JS `openGoal` / `goalFields` / submit `goalForm`, `renderGoals` |
| รายการโอนเข้ากองเงินเก็บ | `render()` ส่วน `/* summary */` (`xfer`) + `allocate` ใน `goals.js` |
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
