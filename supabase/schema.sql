-- จดดี: ตารางเก็บข้อมูลผู้ใช้สำหรับซิงก์ข้ามเครื่อง
--
-- วิธีใช้:
--   1. เปิด Supabase project → SQL Editor → New query
--   2. วางไฟล์นี้ทั้งไฟล์ แล้วกด Run (รันซ้ำได้ ไม่ทำให้ข้อมูลหาย)
--   3. ไปที่ Authentication → Sign In / Providers → Email
--      แล้วปิด "Confirm email" (แอปใช้ username ไม่ได้ใช้อีเมลจริง)
--
-- รหัสผ่านไม่ได้อยู่ในตารางนี้ Supabase Auth เก็บไว้แบบ hash (bcrypt) ไม่มีใครดูรหัสจริงได้
-- แต่ละคนอ่าน/เขียนได้เฉพาะแถวของตัวเอง (Row Level Security)

create table if not exists public.user_data (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_data enable row level security;

drop policy if exists "select own" on public.user_data;
drop policy if exists "insert own" on public.user_data;
drop policy if exists "update own" on public.user_data;

create policy "select own" on public.user_data
  for select to authenticated
  using (auth.uid() = user_id);

create policy "insert own" on public.user_data
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy "update own" on public.user_data
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ไม่มี policy สำหรับ delete: ลบบัญชีที่ Authentication → Users แล้วแถวนี้จะถูกลบตาม (on delete cascade)
