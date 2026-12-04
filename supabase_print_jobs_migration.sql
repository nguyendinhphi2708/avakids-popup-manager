-- ============================================================================
-- AVAKIDS ORDER PRINT BRIDGE - MIGRATION HÀNG ĐỢI IN QUA MẠNG LAN (WINDOWS BRIDGE)
-- Chạy 1 lần trong Supabase Dashboard -> SQL Editor -> Run
-- Cho phép điện thoại Android / iOS / Laptop bấm in thẳng tới EPSON TM-T81III (TCP 9100)
-- thông qua máy tính Windows thu ngân đang kết nối chung mạng LAN tại shop.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.print_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id TEXT NOT NULL,
    shop_name TEXT,
    printer_slot SMALLINT DEFAULT 1,
    printer_name TEXT,
    printer_ip TEXT NOT NULL,
    printer_port INTEGER NOT NULL DEFAULT 9100,
    paper_width_mm INTEGER NOT NULL DEFAULT 80,
    image_base64 TEXT NOT NULL,
    order_summary JSONB DEFAULT '{}'::jsonb,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'printing', 'done', 'error')),
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    printed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_print_jobs_shop_status_created
    ON public.print_jobs (shop_id, status, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_print_jobs_created_at
    ON public.print_jobs (created_at DESC);

ALTER TABLE public.print_jobs ENABLE ROW LEVEL SECURITY;

-- Cho phép web app (anon + authenticated) tạo lệnh in mới và theo dõi trạng thái đơn mình vừa gửi
DROP POLICY IF EXISTS "Allow web insert print_jobs" ON public.print_jobs;
CREATE POLICY "Allow web insert print_jobs"
    ON public.print_jobs
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);

DROP POLICY IF EXISTS "Allow read print_jobs" ON public.print_jobs;
CREATE POLICY "Allow read print_jobs"
    ON public.print_jobs
    FOR SELECT
    TO anon, authenticated
    USING (true);

-- Cho phép Trạm In Bridge (dùng anon key hoặc service_role) cập nhật trạng thái pending -> printing -> done/error
DROP POLICY IF EXISTS "Allow update print_jobs status" ON public.print_jobs;
CREATE POLICY "Allow update print_jobs status"
    ON public.print_jobs
    FOR UPDATE
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

-- Hàm dọn dẹp các lệnh in cũ quá 24 giờ (giữ DB nhẹ)
CREATE OR REPLACE FUNCTION public.prune_old_print_jobs(keep_hours INTEGER DEFAULT 24)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM public.print_jobs
    WHERE created_at < (NOW() - make_interval(hours => GREATEST(keep_hours, 1)));
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$;
