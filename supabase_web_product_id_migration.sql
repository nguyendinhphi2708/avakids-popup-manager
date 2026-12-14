-- ============================================================================
-- AVAKIDS POPUP PRO - BỔ SUNG MÃ WEB 6 SỐ (web_product_id) CHO product_catalog
-- An toàn chạy lại nhiều lần trong Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

ALTER TABLE public.product_catalog
  ADD COLUMN IF NOT EXISTS web_product_id text;

CREATE INDEX IF NOT EXISTS idx_product_catalog_web_product_id
  ON public.product_catalog (web_product_id)
  WHERE web_product_id IS NOT NULL;
