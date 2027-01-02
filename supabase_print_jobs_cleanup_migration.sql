-- Tu dong don rac bang print_jobs cu hon 7 ngay de giam dung luong database
-- Co the chay thu cong hoac bat pg_cron tren Supabase Dashboard -> SQL Editor

create index if not exists idx_print_jobs_status_created_at
    on public.print_jobs (status, created_at);

create or replace function public.cleanup_old_print_jobs(days_to_keep integer default 7)
returns integer
language plpgsql
security definer
as $$
declare
    deleted_count integer;
begin
    delete from public.print_jobs
    where status in ('done', 'error')
      and created_at < now() - make_interval(days => greatest(1, days_to_keep));
    get diagnostics deleted_count = row_count;
    return deleted_count;
end;
$$;

-- Neu da bat extension pg_cron tren Supabase, bo comment 2 dong duoi de tu dong don luc 03:00 sang hang ngay:
-- select cron.schedule('cleanup-old-print-jobs', '0 3 * * *', $$select public.cleanup_old_print_jobs(7);$$);
