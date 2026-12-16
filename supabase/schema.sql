-- Jalankan di Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.services (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 description text not null default '',
 price integer not null default 0 check(price >= 0),
 active boolean not null default true,
 created_at timestamptz not null default now()
);

create table if not exists public.bookings (
 id uuid primary key default gen_random_uuid(),
 booking_code text unique not null,
 customer_name text not null,
 phone text not null,
 car text not null,
 plate text,
 service_id uuid references public.services(id),
 service_name text not null,
 price integer not null default 0,
 requested_date date not null,
 requested_time text not null,
 final_date date,
 final_time text,
 notes text,
 status text not null default 'Menunggu'
   check(status in ('Menunggu','Disetujui','Diproses','Selesai','Ditolak')),
 created_at timestamptz not null default now()
);

insert into public.services(name,description,price) values
('Cuci Mobil','Cuci eksterior dan interior standar',50000),
('Premium Wash','Pembersihan lebih detail',100000),
('Full Detailing','Pembersihan menyeluruh interior dan eksterior',350000),
('Poles Mobil','Perawatan dan pemulihan kilap cat',500000),
('Nano Ceramic Coating','Perlindungan cat dan kilap',1500000)
on conflict do nothing;

alter table public.services enable row level security;
alter table public.bookings enable row level security;

-- Publik hanya dapat melihat layanan aktif.
create policy "Public can read active services" on public.services
 for select to anon, authenticated using (active = true);

-- Publik dapat mengirim booking. Tidak ada akses publik untuk membaca/edit booking.
create policy "Public can submit booking" on public.bookings
 for insert to anon, authenticated with check (
   status = 'Menunggu' and final_date is null and final_time is null
 );

-- Admin: buat user admin lewat Authentication > Users.
-- Untuk akses admin, gunakan policy berbasis JWT claim role/admin atau RPC server-side.
-- Jangan menambahkan policy UPDATE/SELECT publik ke bookings.
