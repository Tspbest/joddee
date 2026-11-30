# map.md — แผนที่โปรเจกต์จดดี

อ่านไฟล์นี้ก่อนเริ่มงาน แล้วเปิดเฉพาะช่วงบรรทัดที่เกี่ยวข้อง ไม่ต้องอ่าน `index.html` ทั้งไฟล์

> เลขบรรทัดเป็นค่าโดยประมาณ (ณ commit `ed2c33d`) ถ้าคลาดไป ให้ `grep` หา **id** หรือ **คอมเมนต์หัวข้อ** ที่ระบุไว้แทน ซึ่งไม่ค่อยเปลี่ยน
> แก้โครงสร้างไฟล์เมื่อไหร่ ให้อัปเดต map นี้ด้วย

## ไฟล์ทั้งหมด

| ไฟล์ | หน้าที่ |
|---|---|
| `index.html` | **ทั้งแอปอยู่ที่นี่** (~657 บรรทัด): CSS + HTML + JS ในไฟล์เดียว |
| `sw.js` | Service worker: cache แอปไว้ใช้ออฟไลน์ (`CACHE='joddee-v1'`) หน้าเว็บใช้ network ก่อน ฟอนต์และไฟล์อื่นใช้ cache ก่อน |
| `manifest.webmanifest` | ข้อมูล PWA (ชื่อ สี ไอคอน) |
| `icon.svg`, `icon-180/192/512.png` | ไอคอนแอป |
| `PRODUCT.md` | ผู้ใช้คือใคร ปัญหาอะไร หลักการออกแบบ **อ่านก่อนตัดสินใจเรื่อง UX หรือสูตรเงิน** |
| `README.md` | คำอธิบายสั้น |
| `spike/`, `.impeccable/`, `.claude/` | ไฟล์ทดลองและเครื่องมือ (อยู่ใน `.gitignore`) ไม่ใช่ส่วนของแอป |

## `index.html` แบ่งเป็น 3 ส่วน

### 1. CSS (`<style>` บรรทัด ~18–229)

| บรรทัด | ส่วน | หา |
|---|---|---|
| 19–30 | Design tokens: สี ฟอนต์ ระยะห่าง มุมโค้ง | `:root{` |
| 31–43 | พื้นฐาน body, `.fig` (ฟอนต์ตัวเลข), `.wrap` | |
| 45–57 | หัวแอป + ปุ่มเลื่อนวัน | `/* header */` |
| 59–84 | Hero: ตัวเลข "ใช้ได้วันนี้" + แถบมอเตอร์ไซค์วิ่ง | `/* hero */` |
| 86–91 | กรอบ section / panel | `/* sections */` |
| 93–134 | บันทึกรายการ: แท็บประเภท ช่องเงิน ปุ่มลัด รายการ ปุ่ม `.btn` | `/* logging */` |
| 136–147 | สรุปวันนี้ | `/* summary */` |
| 149–155 | กราฟแท่งรายเดือน | `/* month */` |
| 157–175 | การ์ดเป้าหมาย | `/* goals */` |
| 177–186 | ช่องกรอก `.field`, `.lbl`, `.form` | `/* fields */` |
| 188–199 | ตั้งค่า + footer | `/* settings */` |
| 201–217 | Bottom sheet (`<dialog>`) | `/* sheet (dialog) */` |
| 219–228 | Toast + reduced-motion | `/* toast */` |

สีประเภทรายการ: `--c-income` เขียว, `--c-credit` ม่วง, `--c-fuel` ส้ม, `--c-other` แดง

### 2. HTML (บรรทัด ~231–387)

| บรรทัด | ส่วนบนหน้าจอ | id สำคัญ |
|---|---|---|
| 232–238 | SVG symbol (มอเตอร์ไซค์, ลูกศร) | `#scooter`, `#chev` |
| 241–251 | หัวแอป + เลือกวัน | `prev`, `next`, `dateLabel` |
| 253–266 | Hero "ใช้ได้วันนี้" | `spendable`, `status`, `laneFill`, `rider`, `pct`, `netMeta`, `needMeta`, `setupGoal` |
| 268–286 | บันทึกรายการ | `seg` (แท็บ `data-t`), `addForm`, `amount`, `quick`, `list`, `countLbl` |
| 288–301 | สรุปวันนี้ | `bIncome`, `bCost`, `bNet`, `bSave`, `bSpend`, `commit`, `commitHint` |
| 303–314 | เดือนนี้ | `bars`, `lastDay`, `mNet`, `mSaved`, `mDays`, `monthLbl` |
| 316–320 | เป้าหมายเก็บเงิน | `goals`, `addGoal`, `goalCount` |
| 322–343 | ตั้งค่าและสำรองข้อมูล (`<details>`) | `pCredit`, `pFuel`, `savePresets`, `exportBtn`, `importBtn`, `importFile`, `backupNote` |
| 349–368 | Sheet แก้ไขรายการ | `entrySheet`, `entryForm`, `eTypes`, `eAmt`, `eMemo`, `eDelete` |
| 370–384 | Sheet เป้าหมาย | `goalSheet`, `goalForm`, `gName`, `gAmt`, `gPeriod`, `gPreview`, `gDelete` |
| 386–387 | Toast + confetti | `toast`, `toastMsg`, `toastBtn`, `confetti` |

### 3. JavaScript (`<script>` บรรทัด ~389–655)

| บรรทัด | ส่วน | ฟังก์ชัน / ตัวแปร |
|---|---|---|
| 390–397 | **Storage** | `KEY='joddee-v1'`, `blank()`, `load()`, `save()`, state หลัก `S` |
| 399–409 | Helpers | `$`, `fmt` (฿), `iso` (วันที่ → `YYYY-MM-DD`), `esc`, `NAME`, `ORDER`, `uid`, `reduced`; สถานะ UI `cur` (วันที่ดูอยู่), `tab`, `newId` |
| 411–424 | **สูตรเงิน** | `periodKey`, `daysLeft`, `savedIn`, `dailyNeed`, `dayTotals` |
| 426–490 | `render()` วาดทั้งหน้า | แบ่งย่อย `/* hero */` ~439, `/* logging */` ~454, `/* summary */` ~477 |
| 492–505 | `renderMonth(d)` | กราฟแท่ง + สถิติเดือน |
| 507–521 | `renderGoals(d)` | การ์ดเป้าหมาย |
| 523–535 | **Actions** | `stamp()`, `addEntry(t,amt)`, `commitToday()` (กดอีกครั้ง = ยกเลิก) |
| 537–557 | Sheet แก้ไขรายการ | `openEntry(id)`, submit/ลบ ของ `entryForm` |
| 558–590 | Sheet เป้าหมาย | `openGoal(id)`, `goalPreview()`, submit/ลบ ของ `goalForm`, ปิด dialog |
| 591–611 | สำรองข้อมูล | export JSON, import (`importFile`), `renderBackupNote()` |
| 613–621 | `toast(msg,action,fn)` | มีปุ่ม action (เช่น เลิกทำ) ได้ |
| 622–636 | Motion | `animateNum(id,to)`, `confetti()` |
| 638–655 | **Wiring** | ผูก event ปุ่มทั้งหมด, ข้ามเที่ยงคืน (`visibilitychange`), ลงทะเบียน service worker |

## โครงสร้างข้อมูล (`S` ใน localStorage key `joddee-v1`)

```js
{
  v: 1,
  days:      { "2026-11-30": [ {id, t:'income'|'credit'|'fuel'|'other', amt, ts, memo?} ] },
  goals:     [ {id, name, amount, period:'month'|'year', saved:{ "YYYY-MM-DD": บาท }} ],
  committed: { "YYYY-MM-DD": ยอดที่กันเข้าเป้าวันนั้น },
  presets:   { credit, fuel },   // ปุ่มลัด
  lastBackup?                     // เวลาที่ export ล่าสุด
}
```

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
| เปลี่ยนรูปแบบข้อมูลที่บันทึก | `blank()`, `load()` + ต้องรองรับข้อมูลเก่าและไฟล์ backup (import ใช้ `Object.assign(blank(),data)`) |
| แอนิเมชัน | CSS hero/`.rider`, JS `animateNum`, `confetti` |
| ออฟไลน์ / อัปเดตไม่ขึ้น | `sw.js` เปลี่ยนชื่อ `CACHE` เพื่อบังคับล้าง cache; ถ้าเพิ่มไฟล์ใหม่ให้ใส่ใน `SHELL` |

## รันดูในเครื่อง

เปิดผ่าน HTTP (service worker ไม่ทำงานบน `file://`):

```bash
python3 -m http.server 5178
```

แล้วเปิด http://localhost:5178
