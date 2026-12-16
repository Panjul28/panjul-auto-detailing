# Panjul Auto Detailing — starter aplikasi online

## Yang sudah disiapkan
- Website pelanggan untuk mengirim booking.
- Data booking disimpan di Supabase (cloud).
- Login admin memakai Supabase Auth.
- Admin dapat melihat booking, mengubah jadwal, menyetujui/menolak, mengubah status, dan membuka WhatsApp Click-to-Chat.

## Belum live
Saya tidak dapat menerbitkan website ke akun hosting atau membuat project Supabase tanpa akses dan persetujuan pemilik akun. File ini siap dijadikan starter deployment, tetapi perlu langkah setup berikut.

## Langkah 1 — Supabase
1. Buat project di https://supabase.com/dashboard
2. Buka SQL Editor, jalankan isi `supabase/schema.sql`.
3. Di Project Settings > API, salin Project URL dan `anon`/publishable key.
4. Buat file `.env` dari `.env.example`, isi URL dan key.
5. Authentication > Users: buat user admin dengan email dan password.
6. Untuk mengamankan panel admin, terapkan policy admin berikut setelah membuat user:
   - Simpan UUID user admin dari Authentication > Users.
   - Jalankan SQL ini dengan mengganti UUID:
```
create policy "Admin can read bookings" on public.bookings
for select to authenticated using (auth.uid() = 'GANTI-UUID-ADMIN'::uuid);

create policy "Admin can update bookings" on public.bookings
for update to authenticated using (auth.uid() = 'GANTI-UUID-ADMIN'::uuid)
with check (auth.uid() = 'GANTI-UUID-ADMIN'::uuid);
```
   - Jangan pernah menaruh `service_role` key di frontend atau file `.env` yang dipublikasikan.
7. Catatan: kebijakan admin di atas membatasi admin ke satu UUID yang ditentukan. Untuk beberapa admin, buat tabel roles dan policy khusus.

## Langkah 2 — Tes lokal
1. Install Node.js LTS dari https://nodejs.org
2. Di folder proyek, jalankan:
```
npm install
npm run dev
```
3. Buka alamat lokal yang ditampilkan Vite.

## Langkah 3 — Deploy Vercel
1. Upload folder proyek ke repository GitHub.
2. Import repository ke https://vercel.com/new
3. Framework preset: Vite.
4. Tambahkan Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy. Setelah berhasil, Vercel memberikan alamat `*.vercel.app`.

## Penting
- Jangan bagikan password admin, anon key bersama akun, atau service role key.
- `anon`/publishable key memang digunakan di browser; keamanan data bergantung pada Row Level Security (RLS).
- Uji booking dan login admin setelah deploy.
- Harga layanan adalah harga contoh; ubah melalui tabel `services` di Supabase.
- Belum ada pengiriman WhatsApp otomatis; admin menekan tombol WhatsApp lalu menekan Send.
