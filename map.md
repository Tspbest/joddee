# map.md — แผนที่โปรเจกต์จดดี

อ่านไฟล์นี้ก่อนเริ่มงาน แล้วเปิดเฉพาะช่วงบรรทัดที่เกี่ยวข้อง ไม่ต้องอ่าน `index.html` ทั้งไฟล์

> เลขบรรทัดเป็นค่าโดยประมาณ (ณ branch `feat/cloud-sync`) ถ้าคลาดไป ให้ `grep` หา **id** หรือ **คอมเมนต์หัวข้อ** ที่ระบุไว้แทน ซึ่งไม่ค่อยเปลี่ยน
> แก้โครงสร้างไฟล์เมื่อไหร่ ให้อัปเดต map นี้ด้วย

## ไฟล์ทั้งหมด

| ไฟล์ | หน้าที่ |
|---|---|
| `index.html` | **แอปเกือบทั้งหมดอยู่ที่นี่** (~974 บรรทัด): CSS + HTML + JS |
| `goals.js` | **สูตรเป้าหมายเก็บเงิน** (`window.JGoals`): รอบของเป้า, เงินต่อวัน, แบ่งกำไรเข้ากองเงินเก็บ (สุ่มไม่เกิน N กอง/วัน) |
| `missions.js` | **ภารกิจ + สุ่มรางวัล** (`window.JMissions`): ภารกิจสัปดาห์/เดือน/ลับรายวัน, `roll` รางวัล |
| `sync.js` | Login + ซิงก์กับ Supabase (`window.JSync`) **ใส่ `SUPABASE_URL` / `SUPABASE_ANON_KEY` ที่บรรทัด ~31** |
| `supabase/schema.sql` | ตาราง `user_data` + Row Level Security ให้รันใน Supabase SQL Editor |
| `tests/` | `goals.test.cjs` (สูตรเป้า + `spread`), `missions.test.cjs` (ภารกิจ), `sync.test.cjs` (ซิงก์) รันด้วย `node --test tests/` |
| `sw.js` | Service worker: cache แอปไว้ใช้ออฟไลน์ (`CACHE='joddee-v4'`) หน้าเว็บกับไฟล์ `.js` ของแอปใช้ network ก่อน, ฟอนต์/CDN/ไฟล์อื่นใช้ cache ก่อน, ไม่ cache `*.supabase.co` |
| `manifest.webmanifest` | ข้อมูล PWA (ชื่อ สี ไอคอน) |
| `icon.svg`, `icon-180/192/512.png` | ไอคอนแอป |
| `PRODUCT.md` | ผู้ใช้คือใคร ปัญหาอะไร หลักการออกแบบ **อ่านก่อนตัดสินใจเรื่อง UX หรือสูตรเงิน** |
| `README.md` | คำอธิบายสั้น + วิธีตั้งค่า Supabase + งานแอดมิน |
| `docs/superpowers/` | design และแผนลงมือของฟีเจอร์ซิงก์ |
| `spike/`, `.impeccable/`, `.claude/`, `.superpowers/` | ไฟล์ทดลองและเครื่องมือ ไม่ใช่ส่วนของแอป |

## `index.html` แบ่งเป็น 3 ส่วน

### 1. CSS (`<style>` บรรทัด ~18–274)

| บรรทัด | ส่วน | หา |
|---|---|---|
| 19–30 | Design tokens: สี ฟอนต์ ระยะห่าง มุมโค้ง | `:root{` |
| 31–43 | พื้นฐาน body, `.fig` (ฟอนต์ตัวเลข), `.wrap`, `[hidden]` | |
| 45–~80 | หัวแอป + ปุ่มเลื่อนวัน + กระดิ่งแจ้งเตือน (`.top-r`, `.bell`, `.ndrop`) | `/* header */`, `/* notifications dropdown */` |
| 59–84 | Hero: ตัวเลข "ใช้ได้วันนี้" + แถบมอเตอร์ไซค์วิ่ง | `/* hero */` |
| 86–91 | กรอบ section / panel | `/* sections */` |
| 93–134 | บันทึกรายการ: แท็บประเภท (3 แท็บ) ช่องเงิน ปุ่มลัด รายการ ปุ่ม `.btn` | `/* logging */` |
| 136–154 | สรุปวันนี้ + รายการโอนเข้ากอง `.xfer` | `/* summary */` |
| 156–189 | ภารกิจ `.pend` (เงินรางวัลรอโอนออก), `.miss`, `.tag.week/.month/.rand`, `.badges`, sheet รางวัล `.reward/.r-ico`, แถวแก้ปุ่มลัด `.qrow` | `/* missions */` |
| 191–197 | กราฟแท่งรายเดือน | `/* month */` |
| 199–218 | การ์ดเป้าหมาย (`.per.month/.year/.span`) | `/* goals */` |
| 220–229 | ช่องกรอก `.field`, `.lbl`, `.form`, `.full` | `/* fields */` |
| 231–244 | ตั้งค่า (รวม `#acctMsg`), `.row2` + footer | `/* settings */` |
| 246–262 | Bottom sheet (`<dialog>`) | `/* sheet (dialog) */` |
| 264–273 | Toast + reduced-motion | `/* toast */` |

สีประเภทรายการ: `--c-income` เขียว, `--c-fuel` ส้ม, `--c-other` แดง · สีเป้า: เดือน `--teal`, ปี `--violet`, กำหนดเดือน `--c-fuel`

### 2. HTML (บรรทัด ~276–494)

| บรรทัด | ส่วนบนหน้าจอ | id สำคัญ |
|---|---|---|
| ~277–283 | SVG symbol (มอเตอร์ไซค์, ลูกศร) | `#scooter`, `#chev` |
| ~306–325 | หัวแอป + เลือกวัน + แจ้งเตือน | `prev`, `next`, `dateLabel`, `bell`, `bellDot` (จำนวนยังไม่อ่าน), `ndrop`, `nlist` |
| 298–311 | Hero "ใช้ได้วันนี้" | `spendable`, `status`, `laneFill`, `rider`, `pct`, `netMeta`, `needMeta`, `setupGoal` |
| 313–330 | บันทึกรายการ (รายได้ / น้ำมัน / อื่นๆ) | `seg` (แท็บ `data-t`), `addForm`, `amount`, `quick` (ปุ่มลัด + ปุ่ม "แก้ไขปุ่มลัด"), `list`, `countLbl` |
| 332–347 | สรุปวันนี้ + โอนเข้ากองเงินเก็บ | `bIncome`, `bCost`, `bNet`, `bSave` (รวมยอดรางวัลที่แอบเพิ่ม), `bSpend`, `xfer`, `xferH`, `xferList`, `xferNone`, `commit` (class `go` = ปุ่มเขียวเด่น + เรืองแสง, `done` = กดแล้ว), `commitHint` |
| 349–356 | ภารกิจ | `missLbl`, `pending` (เงินรางวัลรอโอนออก), `miss`, `badges` (ดาว + เหรียญ) |
| 358–369 | เดือนนี้ | `bars`, `lastDay`, `mNet`, `mSaved`, `mDays`, `monthLbl` |
| 371–375 | เป้าหมายเก็บเงิน | `goals`, `addGoal`, `goalCount` |
| 377–420 | บัญชี ตั้งค่า และสำรองข้อมูล (`<details id="settings">`) | |
| ~380–393 | ↳ บัญชีและซิงก์ (ซ่อนถ้ายังไม่ใส่ key) | `acct`, `acctOut` (form), `aUser`, `aPass`, `signInBtn`, `signUpBtn`, `acctMsg`, `acctHelp`, `acctIn`, `acctName`, `syncStatus`, `signOutBtn` |
| 395–402 | ↳ ปุ่มลัดค่าใช้จ่าย (เพิ่ม/ลบ/ตั้งชื่อ) | `qEdit` (แถว `.qrow` สร้างด้วย JS), `qAdd`, `savePresets` |
| 404–407 | ↳ โอนเข้ากองเงินเก็บ: กี่กองต่อวัน | `xMax` (2 / 3 / 0=ทุกกอง) |
| ~409–419 | ↳ สำรองข้อมูล + ติดตั้ง | `exportBtn`, `importBtn`, `importFile`, `backupNote` |
| ~422 | Footer | `foot` |
| 426–444 | Sheet แก้ไขรายการ | `entrySheet`, `entryForm`, `eTypes`, `eAmt`, `eMemo`, `eDelete` |
| 446–464 | Sheet เป้าหมาย | `goalSheet`, `goalForm`, `gName`, `gAmt`, `gPeriod` (`month`/`year`/`span`), `gSpan`, `gMonths`, `gRepeat`, `gPreview`, `gDelete` |
| 466–475 | Sheet ข้อมูลไม่ตรงกัน (เครื่อง vs บัญชี) | `syncSheet`, `sMsg`, `useLocal`, `useCloud` |
| 477–487 | Sheet รางวัลภารกิจ | `rewardSheet`, `rewardForm`, `rIco`, `rMain`, `rSub`, `rPay` (`value=pay` = โอนเงินรางวัลออกแล้ว), `rOk` (ไม่บอกยอดที่แอบเก็บ) |
| ~489–490 | Toast + confetti | `toast`, `toastMsg`, `toastBtn`, `confetti` |

### 3. JavaScript (บรรทัด ~492–972)

| บรรทัด | ส่วน | ฟังก์ชัน / ตัวแปร |
|---|---|---|
| 492–495 | โหลด supabase-js (CDN, async) + `goals.js` + `sync.js` + `missions.js` | |
| 496–514 | **Storage** | `KEY='joddee-v1'`, `blank()`, `upgrade()` (เติมฟิลด์ใหม่ให้ข้อมูลเก่า ไม่ save), `load()`, `SYNC`, `save({fromCloud})`, state หลัก `S` |
| 516–526 | Helpers | `$`, `fmt` (฿), `iso`, `esc`, `NAME`, `ORDER`, `uid`, `reduced`; สถานะ UI `cur`, `tab`, `newId` |
| ~528–560 | **สูตรเงิน** | ดึงจาก `goals.js`; `plan(d,net)` = `spread` ตาม `S.xferMax`; **เงินรางวัลแบบซ่อน**: `hideAmt(c)`, `fitHidden(key,room)` (รางวัลที่ค้างและกำไรวันนี้พอ), `extraFor(key,net,base)`, `withExtra(xs,extra)` (บวกเข้ากองที่ยอดมากสุด), `bonusOn(key)`; `dayTotals` |
| 539–609 | `render()` วาดทั้งหน้า | `/* hero */`, `/* logging */` (ปุ่มลัดจาก `S.quick`), `/* summary */` (`xfer` ใช้ `plan`), แล้วเรียก `renderMissions`, `renderMonth`, `renderGoals` |
| 611–624 | `renderMonth(d)` | กราฟแท่ง + สถิติเดือน (เก็บเข้าเป้ารวม bonus) |
| 626–644 | `renderGoals(d)` | การ์ดเป้าหมาย |
| 646–658 | **Actions** | `stamp()`, `addEntry(t,amt,memo)`, `commitToday()` ใช้ `plan` + บันทึกยอดซ่อนลง `g.bonus[key]` และ `c.paid=key` (กดอีกครั้ง = ยกเลิกทั้งหมดของวันนั้น) |
| 660–680 | Sheet แก้ไขรายการ | `openEntry(id)`, submit/ลบ |
| 681–723 | Sheet เป้าหมาย | `openGoal(id)`, `goalFields()`, `goalPreview()`, submit/ลบ, ปิด dialog |
| 724–748 | สำรองข้อมูล | `downloadBackup`, export, import, `renderBackupNote()` |
| 749–835 | **บัญชี + ซิงก์** | `renderSyncStatus`, `renderAccount`, `useCloud`, `askSide`, `syncOnLogin`, `doAuth`, sign out |
| 837–850 | แก้ปุ่มลัด (ตั้งค่า) | `QT`, `qRow(p)`, `renderQuickEdit()` (วาดตอนเปิด `#settings`) |
| 852–908 | **ภารกิจ + รางวัล** | `stat(key)` → `{ride,commit,met,net,incN}`, `openPots()`, `renderMissions()`, `cashPot(amt)` (กองที่มีเงินพอ + รอบเหลือ ≥ 3 วัน), `claim(m)` (สุ่มรางวัล + ตั้ง `due` ให้ยอดซ่อน; ไม่มีกองพอ → ได้ดาวแทน), `showReward(id)`, `cashOut(id)` (บันทึก `g.out[วันนี้]`, มีเลิกทำ), `pendingCash()` |
| (ก่อน toast) | **แจ้งเตือน** | `NKEY='joddee-notif'` (อ่านแล้ว/เด้ง toast แล้ว เก็บต่อเครื่อง), `notifs()` (ลงรายได้ 1–3 วันก่อนแต่ไม่กดเก็บ, ภารกิจพิเศษวันนี้มา, ภารกิจสำเร็จรอเปิดรางวัล), `renderNotifs()`, `toggleNotifs(force)`, `goTo(id)`, `remind()` (เด้ง toast + กระดิ่งสั่น ครั้งเดียวต่อเรื่อง ตอนเปิดแอป/ข้ามวัน) |
| ~ | `toast(msg,action,fn)` | |
| 919–933 | Motion | `animateNum`, `confetti()` |
| 935–944 | ลบรายการเครดิตเก่า | `dropCredit()` |
| 946–972 | **Wiring** | ผูก event ปุ่มทั้งหมด (รวม `savePresets`, `qAdd`, `xMax`, toggle ของ `#settings`), ข้ามเที่ยงคืน, `upgrade()` ตอนเปิด, service worker |

## `goals.js`

| ฟังก์ชัน | ทำอะไร |
|---|---|
| `periodRange(g, d)` → `{start, end, active}` | รอบของเป้าที่ครอบวัน d; `active=false` = ยังไม่ถึงวันเริ่ม หรือเป้าครั้งเดียวที่เลยกำหนด |
| `addMonths(d, n)` | บวกเดือนแบบไม่ล้น (31 ม.ค. + 1 = 28 ก.พ.) |
| `daysLeft`, `savedIn(g,d,beforeToday)`, `dailyNeed` | วันที่เหลือในรอบ, ยอดที่เก็บในรอบ, เงินต่อวัน |
| `allocate(goals, d, net)` → `[{id,name,amt}]` | แบ่งกำไรเข้ากองตามลำดับเป้า (ทุกกอง) |
| `spread(goals, d, net, max)` → `[{id,name,amt}]` | **ที่แอปใช้จริง**: ยอดรวมเท่า `allocate` แต่ลงแค่ไม่เกิน `max` กอง สุ่มแบบคงที่ตามวัน (ถ่วงด้วยเป้ารายวัน) กองที่เหลือ ≤ 3 วันได้เสมอ เป็นบาทเต็ม; `max=0` = ทุกกอง |
| `rng(seed)` | ตัวสุ่มที่ได้ผลเดิมเมื่อ seed เดิม |
| `periodLabel(g)` | `รายเดือน` / `รายปี` / `6 เดือน` / `ทุก 3 เดือน` |
| `savedIn` | `g.saved` + `g.bonus` − `g.out` (เงินรางวัลที่โอนออก) → เป้ารายวันวันหลังสูงขึ้นเองให้ครบตอนสิ้นรอบ |

## `missions.js`

| ฟังก์ชัน | ทำอะไร |
|---|---|
| `list(today, stat, claimed)` | ภารกิจที่แสดง: 2 ภารกิจสัปดาห์ (เริ่มจันทร์) + 2 ภารกิจเดือน (สุ่มจาก `ride`/`commit`/`met` คงที่ต่อรอบ) + ภารกิจรายวัน (สุ่ม 2–3 วันต่อสัปดาห์ด้วย `dailyDays(ws)`: กำไรถึง X / รายได้ N รอบ / กดเก็บเข้าเป้า) + ของรอบก่อนที่สำเร็จแต่ยังไม่เปิดรางวัล |
| `roll(kind, owned, r)` | สุ่มรางวัลที่ผู้ขับเห็น: `cash` (เงินรางวัล ให้โอนออกจากกองมาใช้, ~50%) / `badge` / `star` + อาจมี `hide` = ยอดที่**แอบ**รวมเข้ารายการโอนเข้ากองของวัน (ไม่บอกว่าเป็นรางวัล) ตาม `TABLE` |
| `weekStart(d)` | วันจันทร์ของสัปดาห์ |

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
  presets:   { fuel },           // เก่า: ไม่ใช้แล้ว (upgrade() แปลงเป็น quick)
  quick:     [ {id, name, t:'fuel'|'other'|'income', amt} ],   // ปุ่มลัด ตั้งชื่อได้ (ชื่อ ≠ ชื่อประเภท → ใส่เป็น memo)
  xferMax:   3,                  // โอนเข้ากองไม่เกินกี่กองต่อวัน (0 = ทุกกอง)
  missions:  { claimed: { "<missionId>": {type:'cash'|'badge'|'star'|'treat', amt?, goal?, goalName?, cashed?:'YYYY-MM-DD', badge?, stars?, hide?, due?, paid?:'YYYY-MM-DD', at, from} }, badges: ['🔥',…], stars },
             // cash = เงินรางวัลให้โอนออกจากกอง goal (cashed = วันที่โอนออก); paid = วันที่ยอดซ่อน hide ถูกโอนเข้า
             // hide = ยอดเงินรางวัลที่แอบรวมเข้ารายการโอน; type 'save' = รูปแบบเก่า (ถือเป็น hide)
             // goals[].bonus: { "YYYY-MM-DD": บาท } = ยอดซ่อนที่โอนแล้ววันนั้น (นับเป็นเงินเก็บ)
             // goals[].out:   { "YYYY-MM-DD": บาท } = เงินรางวัลที่โอนออกจากกองวันนั้น (หักจากเงินเก็บ)
  lastBackup?,                    // เวลาที่ export ล่าสุด
  updatedAt                       // เวลาแก้ล่าสุด (ms) ใช้ตัดสินทิศทางซิงก์
}
```

localStorage อื่น: `joddee-auth` (session ของ Supabase), `joddee-sync` (สถานะซิงก์ของเครื่อง ดู `meta()`), `joddee-notif` (`{seen, toasted}` แจ้งเตือนที่อ่าน/เด้งแล้ว ไม่ซิงก์)

## สูตรหลัก (ดู `goals.js` + ต้น `render()`)

**เครดิต Grab ไม่ใช่รายจ่าย** (เป็นเงินประกันที่ได้คืนจากลูกค้า) แอปจึงไม่บันทึกเครดิตเลย


- `net` = รายได้ − (น้ำมัน + อื่นๆ) → `dayTotals`
- เป้าต่อวันของแต่ละเป้า = (ยอดเป้า − ที่เก็บแล้วในรอบนี้ก่อนวันนี้) ÷ วันที่เหลือในรอบ → `dailyNeed` (รอบ: เดือน/ปีปฏิทิน หรือ N เดือนนับจากวันสร้างเป้า)
- `need` = ผลรวม `dailyNeed` ทุกเป้า
- **ใช้ได้วันนี้** = `net − need − ยอดรางวัลที่แอบเก็บวันนั้น` (ยอดซ่อนรวมอยู่ใน "กันไว้เก็บตามเป้า" และรายการโอน ไม่แยกแสดง; เพิ่มได้เฉพาะเมื่อกำไรพอหลังกันเป้าปกติแล้ว ไม่งั้นรอวันอื่น)
- `spread` (ผ่าน `plan`) แบ่งยอดเก็บของวันลงไม่เกิน `S.xferMax` กอง → แสดงใน "ต้องโอนเข้ากองเงินเก็บ" และ `commitToday` บันทึกตามนั้น กองที่ไม่ได้วันนี้ `dailyNeed` จะสูงขึ้นเอง จึงครบทุกกองตอนถึงกำหนด

## งานที่เจอบ่อย → ไปที่ไหน

| อยากทำ | แก้ที่ |
|---|---|
| เปลี่ยนสี / ฟอนต์ / ระยะห่าง | CSS `:root` |
| เพิ่มประเภทรายการใหม่ | HTML `#seg` + `#eTypes`, JS `NAME`/`ORDER`, CSS `.seg`/`.types` (จำนวนคอลัมน์ + ความกว้าง `.thumb`), `--c-*` และ `.d-*` |
| เปลี่ยนสูตรเงินที่ใช้ได้ / เป้าต่อวัน / รอบของเป้า | `goals.js` (+ เทส `tests/goals.test.cjs`) + ต้น `render()` |
| ข้อความสถานะใต้ตัวเลขใหญ่ | `render()` ส่วน `/* hero */` (`#status`) |
| ปุ่มลัดจำนวนเงิน | `render()` ส่วน `/* logging */` (`#quick`) + `qRow`/`renderQuickEdit`/`savePresets` |
| ภารกิจ / รางวัล / ความยาก | `missions.js` (`CAT`, `N`, `secret`, `TABLE`, `BADGES`) + เทส; UI ที่ JS `/* missions + rewards */` |
| เพิ่มเรื่องแจ้งเตือน | JS `notifs()` (ลำดับในลิสต์ = ความสำคัญของ toast) |
| จำนวนกองที่โอนต่อวัน | `spread` ใน `goals.js` + ตั้งค่า `#xMax` |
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
