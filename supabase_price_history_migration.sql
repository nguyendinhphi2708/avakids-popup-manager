-- ============================================================================
-- AVAKIDS POPUP PRO - MIGRATION LỊCH SỬ GIÁ, KHUYẾN MÃI & LINK SP (7 NGÀY)
-- An toàn chạy lại nhiều lần trong Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

-- 1. Bảng lưu lịch sử giá + khuyến mãi mỗi ngày theo từng SKU
CREATE TABLE IF NOT EXISTS public.price_history_daily (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sku TEXT NOT NULL,
    price_date DATE NOT NULL,
    product_name TEXT,
    category_group TEXT,
    sub_category TEXT,
    brand TEXT,
    original_price NUMERIC(14, 2) DEFAULT 0,
    sale_price NUMERIC(14, 2) NOT NULL,
    is_flash_sale BOOLEAN DEFAULT FALSE,
    promo_text TEXT DEFAULT 'Không có',
    product_url TEXT,
    image_url TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_price_history_sku_date UNIQUE (sku, price_date)
);

-- Bổ sung cột nếu bảng đã được tạo từ phiên bản migration trước
ALTER TABLE public.price_history_daily
    ADD COLUMN IF NOT EXISTS promo_text TEXT DEFAULT 'Không có';
ALTER TABLE public.price_history_daily
    ADD COLUMN IF NOT EXISTS product_url TEXT;
ALTER TABLE public.price_history_daily
    ADD COLUMN IF NOT EXISTS image_url TEXT;

ALTER TABLE public.product_catalog
    ADD COLUMN IF NOT EXISTS product_url TEXT;
ALTER TABLE public.product_catalog
    ADD COLUMN IF NOT EXISTS image_url TEXT;

CREATE INDEX IF NOT EXISTS idx_price_history_date_sku
    ON public.price_history_daily (price_date DESC, sku);

CREATE INDEX IF NOT EXISTS idx_price_history_sku_date
    ON public.price_history_daily (sku, price_date DESC);

-- 2. Bảo mật RLS: Cho phép web đọc (SELECT), chỉ cho phép service_role (Apps Script) ghi
ALTER TABLE public.price_history_daily ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read price_history_daily" ON public.price_history_daily;
CREATE POLICY "Allow public read price_history_daily"
    ON public.price_history_daily
    FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "Allow service_role manage price_history_daily" ON public.price_history_daily;
CREATE POLICY "Allow service_role manage price_history_daily"
    ON public.price_history_daily
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- 3. Hàm dọn lịch sử quá cũ (mặc định giữ 35 ngày gần nhất để tối ưu Supabase Free Tier)
CREATE OR REPLACE FUNCTION public.prune_price_history_daily(keep_days INTEGER DEFAULT 35)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM public.price_history_daily
    WHERE price_date < ((NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - GREATEST(keep_days, 7));
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$;

REVOKE ALL ON FUNCTION public.prune_price_history_daily(INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.prune_price_history_daily(INTEGER) TO service_role;

-- 4. View phân tích biến động giá & khuyến mãi hôm nay vs hôm qua vs trung bình 7 ngày
DROP VIEW IF EXISTS public.v_price_analytics_today;
CREATE VIEW public.v_price_analytics_today AS
WITH tz AS (
    SELECT (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS today_date
),
today_history AS (
    SELECT DISTINCT ON (h.sku)
        h.sku,
        h.product_url,
        h.image_url
    FROM public.price_history_daily h
    CROSS JOIN tz
    WHERE h.price_date = tz.today_date
      AND (NULLIF(TRIM(h.product_url), '') IS NOT NULL OR NULLIF(TRIM(h.image_url), '') IS NOT NULL)
    ORDER BY h.sku, h.updated_at DESC
),
history_window AS (
    SELECT
        h.sku,
        h.price_date,
        h.sale_price,
        COALESCE(NULLIF(TRIM(h.promo_text), ''), 'Không có') AS promo_text,
        h.product_url,
        h.image_url
    FROM public.price_history_daily h
    CROSS JOIN tz
    WHERE h.price_date < tz.today_date
      AND h.price_date >= (tz.today_date - 7)
      AND h.sale_price > 0
),
hist_agg AS (
    SELECT
        hw.sku,
        (ARRAY_AGG(hw.sale_price ORDER BY hw.price_date DESC))[1] AS prev_day_price,
        (ARRAY_AGG(hw.price_date ORDER BY hw.price_date DESC))[1] AS prev_price_date,
        (ARRAY_AGG(hw.promo_text ORDER BY hw.price_date DESC))[1] AS prev_promo_text,
        (ARRAY_AGG(hw.product_url ORDER BY hw.price_date DESC) FILTER (WHERE NULLIF(TRIM(hw.product_url), '') IS NOT NULL))[1] AS hist_product_url,
        (ARRAY_AGG(hw.image_url ORDER BY hw.price_date DESC) FILTER (WHERE NULLIF(TRIM(hw.image_url), '') IS NOT NULL))[1] AS hist_image_url,
        ROUND(AVG(hw.sale_price), 0) AS avg_7d_price,
        COUNT(*)::INTEGER AS sample_days_7d,
        MIN(hw.sale_price) AS hist_min_7d_price
    FROM history_window hw
    GROUP BY hw.sku
)
SELECT
    pc.id,
    pc.product_code AS sku,
    pc.product_name,
    pc.category_group,
    pc.sub_category,
    pc.brand,
    COALESCE(pc.original_price, 0)::NUMERIC(14, 2) AS original_price,
    COALESCE(pc.sale_price, 0)::NUMERIC(14, 2) AS current_price,
    COALESCE(pc.discount_pct, 0)::NUMERIC(6, 2) AS discount_pct,
    pc.price_type,
    COALESCE(NULLIF(TRIM(pc.promo_text), ''), 'Không có') AS promo_text,
    COALESCE(pc.is_flash_sale, FALSE) AS is_flash_sale,
    pc.updated_at,
    COALESCE(
        NULLIF(TRIM(pc.product_url), ''),
        NULLIF(TRIM(th.product_url), ''),
        NULLIF(TRIM(ha.hist_product_url), ''),
        'https://www.avakids.com/tim-kiem?key=' || COALESCE(pc.product_code, '')
    ) AS product_url,
    COALESCE(
        NULLIF(TRIM(pc.image_url), ''),
        NULLIF(TRIM(th.image_url), ''),
        NULLIF(TRIM(ha.hist_image_url), '')
    ) AS image_url,
    tz.today_date AS price_date,
    ha.prev_day_price,
    ha.prev_price_date,
    ha.prev_promo_text,
    (COALESCE(NULLIF(TRIM(pc.promo_text), ''), 'Không có') <> 'Không có') AS has_promo,
    (
        ha.prev_promo_text IS NOT NULL
        AND COALESCE(NULLIF(TRIM(pc.promo_text), ''), 'Không có') <> COALESCE(NULLIF(TRIM(ha.prev_promo_text), ''), 'Không có')
    ) AS promo_changed,
    ha.avg_7d_price,
    COALESCE(ha.sample_days_7d, 0) AS sample_days_7d,
    CASE
        WHEN ha.hist_min_7d_price IS NOT NULL THEN LEAST(pc.sale_price, ha.hist_min_7d_price)
        ELSE pc.sale_price
    END::NUMERIC(14, 2) AS min_7d_price,
    CASE
        WHEN ha.prev_day_price IS NOT NULL THEN (pc.sale_price - ha.prev_day_price)
        ELSE NULL
    END::NUMERIC(14, 2) AS diff_vs_prev,
    CASE
        WHEN ha.prev_day_price IS NOT NULL AND ha.prev_day_price > 0
            THEN ROUND(((pc.sale_price - ha.prev_day_price) / ha.prev_day_price) * 100.0, 2)
        ELSE NULL
    END::NUMERIC(8, 2) AS pct_vs_prev,
    CASE
        WHEN ha.avg_7d_price IS NOT NULL THEN (pc.sale_price - ha.avg_7d_price)
        ELSE NULL
    END::NUMERIC(14, 2) AS diff_vs_avg7d,
    CASE
        WHEN ha.avg_7d_price IS NOT NULL AND ha.avg_7d_price > 0
            THEN ROUND(((pc.sale_price - ha.avg_7d_price) / ha.avg_7d_price) * 100.0, 2)
        ELSE NULL
    END::NUMERIC(8, 2) AS pct_vs_avg7d,
    (ha.prev_day_price IS NOT NULL AND pc.sale_price < ha.prev_day_price) AS is_cheaper_than_prev,
    (ha.avg_7d_price IS NOT NULL AND pc.sale_price < ha.avg_7d_price) AS is_cheaper_than_avg7d,
    (
        ha.prev_day_price IS NOT NULL AND pc.sale_price < ha.prev_day_price
        AND ha.avg_7d_price IS NOT NULL AND pc.sale_price < ha.avg_7d_price
    ) AS is_best_deal_today,
    (
        COALESCE(ha.sample_days_7d, 0) > 0
        AND pc.sale_price <= LEAST(pc.sale_price, COALESCE(ha.hist_min_7d_price, pc.sale_price))
        AND (
            (ha.prev_day_price IS NOT NULL AND pc.sale_price < ha.prev_day_price)
            OR (ha.avg_7d_price IS NOT NULL AND pc.sale_price < ha.avg_7d_price)
        )
    ) AS is_7d_low
FROM public.product_catalog pc
CROSS JOIN tz
LEFT JOIN today_history th ON th.sku = pc.product_code
LEFT JOIN hist_agg ha ON ha.sku = pc.product_code
WHERE COALESCE(pc.sale_price, 0) > 0;

GRANT SELECT ON public.v_price_analytics_today TO anon, authenticated;

-- 5. Khởi tạo / cập nhật dữ liệu ngày hôm nay từ product_catalog hiện có
INSERT INTO public.price_history_daily (
    sku, price_date, product_name, category_group, sub_category, brand,
    original_price, sale_price, is_flash_sale, promo_text, product_url, image_url, updated_at
)
SELECT
    pc.product_code,
    (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,
    pc.product_name,
    pc.category_group,
    pc.sub_category,
    pc.brand,
    COALESCE(pc.original_price, 0),
    pc.sale_price,
    COALESCE(pc.is_flash_sale, FALSE),
    COALESCE(NULLIF(TRIM(pc.promo_text), ''), 'Không có'),
    pc.product_url,
    pc.image_url,
    NOW()
FROM public.product_catalog pc
WHERE pc.product_code IS NOT NULL AND pc.product_code <> '' AND COALESCE(pc.sale_price, 0) > 0
ON CONFLICT (sku, price_date) DO UPDATE SET
    product_name = EXCLUDED.product_name,
    category_group = EXCLUDED.category_group,
    sub_category = EXCLUDED.sub_category,
    brand = EXCLUDED.brand,
    original_price = EXCLUDED.original_price,
    sale_price = EXCLUDED.sale_price,
    is_flash_sale = EXCLUDED.is_flash_sale,
    promo_text = EXCLUDED.promo_text,
    product_url = COALESCE(NULLIF(TRIM(EXCLUDED.product_url), ''), public.price_history_daily.product_url),
    image_url = COALESCE(NULLIF(TRIM(EXCLUDED.image_url), ''), public.price_history_daily.image_url),
    updated_at = NOW();
