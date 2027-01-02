-- Migration bao mat Row Level Security (RLS) cho AVAKids Popup Manager
-- Luu y: Chay file nay tren Supabase SQL Editor sau khi da cau hinh Supabase Auth cho Admin.
-- Muc tieu:
--   1. Quay van doc duoc danh muc gia/qua tang va tao/cap nhat lenh in (print_jobs).
--   2. Chi Admin da dang nhap (authenticated) moi duoc sua/xoa du lieu lich su gia & qua tang.

alter table if exists public.price_history enable row level security;
alter table if exists public.gift_catalog enable row level security;
alter table if exists public.print_jobs enable row level security;

-- price_history: moi nguoi doc duoc, chi authenticated duoc ghi/sua/xoa
drop policy if exists "Public read price_history" on public.price_history;
create policy "Public read price_history"
    on public.price_history for select
    to anon, authenticated
    using (true);

drop policy if exists "Authenticated write price_history" on public.price_history;
create policy "Authenticated write price_history"
    on public.price_history for all
    to authenticated
    using (true)
    with check (true);

-- gift_catalog: moi nguoi doc duoc, chi authenticated duoc ghi/sua/xoa
drop policy if exists "Public read gift_catalog" on public.gift_catalog;
create policy "Public read gift_catalog"
    on public.gift_catalog for select
    to anon, authenticated
    using (true);

drop policy if exists "Authenticated write gift_catalog" on public.gift_catalog;
create policy "Authenticated write gift_catalog"
    on public.gift_catalog for all
    to authenticated
    using (true)
    with check (true);

-- print_jobs: quay & tram in can doc, tao va cap nhat trang thai lenh in; khong cho xoa tuy tien tu anon
drop policy if exists "Shop read print_jobs" on public.print_jobs;
create policy "Shop read print_jobs"
    on public.print_jobs for select
    to anon, authenticated
    using (true);

drop policy if exists "Shop create print_jobs" on public.print_jobs;
create policy "Shop create print_jobs"
    on public.print_jobs for insert
    to anon, authenticated
    with check (true);

drop policy if exists "Shop update print_jobs" on public.print_jobs;
create policy "Shop update print_jobs"
    on public.print_jobs for update
    to anon, authenticated
    using (true)
    with check (true);
