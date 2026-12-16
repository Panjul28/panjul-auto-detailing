-- Jalankan sekali di Supabase SQL Editor.
-- Ganti UUID-ADMIN dengan UUID akun admin dari Authentication > Users.
-- Kebijakan ini memberi admin tersebut hak mengelola layanan dan harga.

create policy "Admin can add services"
on public.services
for insert to authenticated
with check (auth.uid() = 'UUID-ADMIN'::uuid);

create policy "Admin can update services"
on public.services
for update to authenticated
using (auth.uid() = 'UUID-ADMIN'::uuid)
with check (auth.uid() = 'UUID-ADMIN'::uuid);

create policy "Admin can delete services"
on public.services
for delete to authenticated
using (auth.uid() = 'UUID-ADMIN'::uuid);
