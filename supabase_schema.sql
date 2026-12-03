-- VaxtAl.az MVP — Supabase Veritabanı Şeması ve Başlangıç Verileri
-- Bu dosyanın tamamını kopyalayıp Supabase -> SQL Editor -> New Query ekranına yapıştırın ve RUN'a basın.

create extension if not exists "pgcrypto";

-- 1. Klinikler / Güzellik Merkezleri
create table if not exists public.clinics (
  id text primary key,
  sector text not null check (sector in ('dental', 'beauty')),
  brand_name text not null,
  location_az text not null,
  location_ru text not null,
  badge_az text not null,
  badge_ru text not null,
  wa_reminder_24h boolean default true,
  wa_instant_confirm boolean default true,
  wa_auto_cancel boolean default true,
  ig_auto_comment boolean default true,
  ig_dm_booking boolean default true,
  created_at timestamptz default now()
);

-- 2. Uzmanlar / Doktorlar
create table if not exists public.specialists (
  id text primary key,
  clinic_id text not null references public.clinics(id) on delete cascade,
  name text not null,
  role_az text not null,
  role_ru text not null
);

-- 3. Hizmetler ve Fiyat Listesi (AZ / RU)
create table if not exists public.services (
  id text primary key,
  clinic_id text not null references public.clinics(id) on delete cascade,
  name_az text not null,
  name_ru text not null,
  duration_min int not null default 45,
  price_azn numeric(10,2) not null
);

-- 4. Randevular
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  clinic_id text not null references public.clinics(id) on delete cascade,
  specialist_id text not null references public.specialists(id) on delete cascade,
  service_id text not null references public.services(id) on delete cascade,
  appt_date date not null,
  appt_time text not null,
  client_name text not null,
  client_phone text not null,
  status text not null default 'pending' check (status in ('confirmed', 'pending', 'completed', 'cancelled')),
  wa_state text not null default 'none' check (wa_state in ('none', 'sent', 'replied')),
  note text default '',
  created_at timestamptz default now()
);

-- Pilot aşamada kolay erişim için RLS politikaları (Canlıda Auth ile kısıtlanacaktır)
alter table public.clinics enable row level security;
alter table public.specialists enable row level security;
alter table public.services enable row level security;
alter table public.appointments enable row level security;

drop policy if exists "pilot_all_clinics" on public.clinics;
create policy "pilot_all_clinics" on public.clinics for all using (true) with check (true);

drop policy if exists "pilot_all_specialists" on public.specialists;
create policy "pilot_all_specialists" on public.specialists for all using (true) with check (true);

drop policy if exists "pilot_all_services" on public.services;
create policy "pilot_all_services" on public.services for all using (true) with check (true);

drop policy if exists "pilot_all_appointments" on public.appointments;
create policy "pilot_all_appointments" on public.appointments for all using (true) with check (true);

-- Başlangıç Verileri: Diş Kliniği & Güzellik Merkezi
insert into public.clinics (id, sector, brand_name, location_az, location_ru, badge_az, badge_ru)
values
  ('dental_1', 'dental', 'Baku Smile Dental', 'Nərimanov r., Bakı', 'Наримановский р-н, Баку', 'Stomatoloji Klinika', 'Стоматологическая клиника'),
  ('beauty_1', 'beauty', 'Lale Beauty Studio', '28 May, Bakı', '28 Мая, Баку', 'Gözəllik Mərkəzi', 'Центр красоты')
on conflict (id) do nothing;

insert into public.specialists (id, clinic_id, name, role_az, role_ru)
values
  ('d1', 'dental_1', 'Dr. Rəşad Əliyev', 'İmplantoloq', 'Имплантолог'),
  ('d2', 'dental_1', 'Dr. Leyla Həsənova', 'Ortodont', 'Ортодонт'),
  ('d3', 'dental_1', 'Dr. Tural Məmmədov', 'Terapevt', 'Терапевт'),
  ('b1', 'beauty_1', 'Günay Sultanova', 'Lazer & Kosmetoloq', 'Лазер и косметолог'),
  ('b2', 'beauty_1', 'Nərmin Vəliyeva', 'Saç & Kolorist', 'Стилист-колорист'),
  ('b3', 'beauty_1', 'Zəhra Əhmədova', 'Manikür ustası', 'Мастер маникюра')
on conflict (id) do nothing;

insert into public.services (id, clinic_id, name_az, name_ru, duration_min, price_azn)
values
  ('s1', 'dental_1', 'Diş daşı təmizliyi (AirFlow)', 'Проф. чистка зубов (AirFlow)', 45, 60),
  ('s2', 'dental_1', 'Müayinə və Rentgen', 'Осмотр и рентген', 30, 25),
  ('s3', 'dental_1', 'Estetik Plomb', 'Эстетическая пломба', 60, 85),
  ('s4', 'dental_1', 'Diş ağartma (Zoom)', 'Отбеливание зубов (Zoom)', 75, 220),
  ('bs1', 'beauty_1', 'Lazer epilyasiya (Bütöv bədən)', 'Лазерная эпиляция (Всё тело)', 60, 65),
  ('bs2', 'beauty_1', 'Gel-lak + Manikür', 'Маникюр + Гель-лак', 60, 30),
  ('bs3', 'beauty_1', 'Saç kəsimi və Ukladka', 'Стрижка и укладка волос', 45, 35),
  ('bs4', 'beauty_1', 'Üz təmizləmə (HydraFacial)', 'Чистка лица (HydraFacial)', 60, 80)
on conflict (id) do nothing;

insert into public.appointments (clinic_id, specialist_id, service_id, appt_date, appt_time, client_name, client_phone, status, wa_state, note)
values
  ('dental_1', 'd3', 's1', current_date, '10:00', 'Aynur Məmmədova', '+994 50 312 45 67', 'confirmed', 'replied', 'Həssas diş əti'),
  ('dental_1', 'd1', 's3', current_date, '13:00', 'Elvin Quliyev', '+994 55 890 12 34', 'pending', 'sent', 'Sağ alt azı dişi'),
  ('beauty_1', 'b3', 'bs2', current_date, '11:30', 'Mədinə Əliyeva', '+994 50 511 22 33', 'confirmed', 'replied', 'VIP müştəri'),
  ('beauty_1', 'b1', 'bs1', current_date + 3, '15:00', 'Günel Həsənli', '+994 55 344 78 90', 'pending', 'none', '4-cü seans');
