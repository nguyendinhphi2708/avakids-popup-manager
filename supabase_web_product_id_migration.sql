-- ============================================================================
-- AVAKIDS POPUP PRO - BẢNG RIÊNG LƯU MÃ WEB 6 SỐ (KHÔNG BỊ GHI ĐÈ KHI CÀO GIÁ 7H)
-- An toàn chạy lại nhiều lần trong Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.product_web_ids (
  product_code text PRIMARY KEY,
  web_product_id text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.product_web_ids ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'product_web_ids'
      AND policyname = 'Allow public read product_web_ids'
  ) THEN
    CREATE POLICY "Allow public read product_web_ids"
      ON public.product_web_ids
      FOR SELECT
      USING (true);
  END IF;
END $$;
