-- Bang theo doi trang thai Online/Offline cua Tram In (print-bridge) tai tung cua hang
create table if not exists public.print_bridge_heartbeats (
    shop_id text primary key,
    printer1_ip text default '',
    printer2_ip text default '',
    printer_a4_name text default '',
    pid integer,
    last_seen_at timestamptz not null default now()
);

create index if not exists idx_print_bridge_heartbeats_last_seen
    on public.print_bridge_heartbeats (last_seen_at desc);

alter table public.print_bridge_heartbeats enable row level security;

drop policy if exists "Allow anon read bridge heartbeats" on public.print_bridge_heartbeats;
create policy "Allow anon read bridge heartbeats"
    on public.print_bridge_heartbeats
    for select
    to anon, authenticated
    using (true);

drop policy if exists "Allow bridge upsert heartbeat" on public.print_bridge_heartbeats;
create policy "Allow bridge upsert heartbeat"
    on public.print_bridge_heartbeats
    for insert
    to anon, authenticated
    with check (true);

drop policy if exists "Allow bridge update heartbeat" on public.print_bridge_heartbeats;
create policy "Allow bridge update heartbeat"
    on public.print_bridge_heartbeats
    for update
    to anon, authenticated
    using (true)
    with check (true);
