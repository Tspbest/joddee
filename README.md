# จดดี

แอปจดรายได้ไรเดอร์ เก็บเงินตามเป้ารายเดือน/รายปี และบอกว่าวันนี้ใช้ได้เท่าไหร่

- หน้าเว็บ static (`index.html` + `sync.js`) ข้อมูลเก็บในเครื่องก่อนเสมอ ใช้ได้แม้ไม่ login หรือไม่มีเน็ต
- Login แล้วข้อมูลซิงก์ขึ้น Supabase เปลี่ยนมือถือก็ไม่หาย
- ติดตั้งลงหน้าจอมือถือได้ (PWA) และเปิดได้แม้ไม่มีเน็ต

## ตั้งค่าซิงก์ (Supabase)

ถ้ายังไม่ตั้งค่า แอปจะทำงานแบบเก็บในเครื่องอย่างเดียว และซ่อนส่วนบัญชีไว้

1. สมัคร [supabase.com](https://supabase.com) แล้วสร้าง project (region: Singapore)
2. **SQL Editor** → วาง `supabase/schema.sql` ทั้งไฟล์ → Run
3. **Authentication → Sign In / Providers → Email** → ปิด **Confirm email**
4. **Project Settings → API** → copy *Project URL* และ *anon public key* ไปใส่ใน `sync.js` ที่ `SUPABASE_URL` และ `SUPABASE_ANON_KEY`
5. เอาแอปขึ้นเว็บแบบ HTTPS (เช่น GitHub Pages / Netlify)

anon key เปิดเผยได้ ความปลอดภัยของข้อมูลอยู่ที่ Row Level Security ใน `schema.sql` ห้ามใส่ `service_role` key ในแอปเด็ดขาด

## งานแอดมิน (ใน Supabase dashboard)

- **Authentication → Users**: ดูรายชื่อผู้ใช้ (username คือส่วนหน้า `@users.joddee.app`), รีเซ็ตรหัสผ่านให้คนที่ลืม, ลบบัญชี
- **Table Editor → user_data**: ดูข้อมูลของแต่ละคน (`data`) และเวลาซิงก์ล่าสุด (`updated_at`)
- รหัสผ่านเก็บแบบ hash ไม่มีใครดูรหัสจริงได้ รวมถึงแอดมิน

## พัฒนา

```bash
node --test tests/
```

ดู `map.md` สำหรับตำแหน่งโค้ดแต่ละส่วน
