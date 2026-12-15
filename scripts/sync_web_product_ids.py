#!/usr/bin/env python3
"""
Đồng bộ mã web 6 số (ví dụ #132221) từ avakids.com vào cột web_product_id của bảng public.product_catalog.
Chạy nhanh đa luồng bằng requests (không làm gián đoạn luồng cào giá 7h sáng).

Biến môi trường:
  SUPABASE_URL              (mặc định: https://anknaltyafulhkoaupyc.supabase.co)
  SUPABASE_SERVICE_ROLE_KEY (khuyến nghị dùng service_role để PATCH)
  SUPABASE_KEY              (tên biến dự phòng)
"""

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import os
import re
from typing import Any, Dict, List, Optional, Tuple

import requests

DEFAULT_SUPABASE_URL = "https://anknaltyafulhkoaupyc.supabase.co"
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "vi-VN,vi;q=0.9",
}


def extract_web_id_from_urls(image_url: str = "", product_url: str = "") -> str:
    m_img = re.search(r"/Products/Images/\d+/(\d{5,8})/", str(image_url or ""), flags=re.IGNORECASE)
    if m_img:
        return m_img.group(1)
    m_url = re.search(r"(?:[?&](?:id|productId)=|-)(\d{5,8})(?:[/?#&]|$)", str(product_url or ""), flags=re.IGNORECASE)
    if m_url:
        return m_url.group(1)
    return ""


def extract_web_id_from_html(html_text: str) -> str:
    if not html_text:
        return ""
    patterns = (
        r'<div\s+id="(\d{5,8})"\s+class="[^"]*rounded-16px',
        r'class="[^"]*rounded-16px[^"]*"\s+id="(\d{5,8})"',
        r'>#(\d{5,8})<',
    )
    for pat in patterns:
        m = re.search(pat, html_text, flags=re.IGNORECASE)
        if m:
            return m.group(1)
    return ""


def paginated_get(url: str, headers: Dict[str, str], base_params: Dict[str, str], max_rows: int) -> List[Dict[str, Any]]:
    collected: List[Dict[str, Any]] = []
    offset = 0
    page_size = 1000
    while len(collected) < max_rows:
        batch_limit = min(page_size, max_rows - len(collected))
        params = dict(base_params)
        params["limit"] = str(batch_limit)
        params["offset"] = str(offset)
        resp = requests.get(url, headers=headers, params=params, timeout=20)
        resp.raise_for_status()
        rows = resp.json() or []
        collected.extend(rows)
        if len(rows) < batch_limit:
            break
        offset += batch_limit
    return collected


def resolve_one(item: Dict[str, str]) -> Tuple[str, str, str]:
    sku = str(item.get("product_code") or "").strip()
    img_url = str(item.get("image_url") or "").strip()
    prod_url = str(item.get("product_url") or "").strip()

    fast_id = extract_web_id_from_urls(img_url, prod_url)
    if fast_id:
        return sku, fast_id, "url"

    if not prod_url.startswith("http") or "/tim-kiem?key=" in prod_url:
        return sku, "", "no_url"

    resp = requests.get(prod_url, headers=HEADERS, timeout=20)
    if not resp.ok:
        return sku, "", f"http_{resp.status_code}"
    web_id = extract_web_id_from_html(resp.text)
    return sku, web_id, "html" if web_id else "not_found"


def upsert_web_id(supabase_url: str, supabase_key: str, sku: str, web_id: str) -> None:
    base = supabase_url.rstrip("/")
    resp = requests.post(
        f"{base}/rest/v1/product_web_ids?on_conflict=product_code",
        headers={
            "apikey": supabase_key,
            "Authorization": f"Bearer {supabase_key}",
            "Content-Type": "application/json",
            "Prefer": "resolution=merge-duplicates,return=minimal",
        },
        json={"product_code": sku, "web_product_id": web_id},
        timeout=20,
    )
    if not resp.ok:
        raise RuntimeError(f"HTTP {resp.status_code}: {resp.text}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Đồng bộ mã web 6 số vào product_catalog.web_product_id")
    parser.add_argument("--limit", type=int, default=5000, help="Số lượng SKU tối đa cần xử lý")
    parser.add_argument("--sku", type=str, default="", help="Chạy riêng 1 mã product_code")
    parser.add_argument("--only-missing", action="store_true", help="Chỉ lấy các mã chưa có web_product_id")
    parser.add_argument("--workers", type=int, default=12, help="Số luồng tải song song (mặc định 12)")
    parser.add_argument("--dry-run", action="store_true", help="Chỉ chạy thử, không ghi lên Supabase")
    args = parser.parse_args()

    supabase_url = (os.getenv("SUPABASE_URL") or DEFAULT_SUPABASE_URL).strip()
    supabase_key = (
        os.getenv("SUPABASE_SERVICE_ROLE_KEY")
        or os.getenv("SUPABASE_KEY")
        or os.getenv("SUPABASE_ANON_KEY")
        or ""
    ).strip()

    if not supabase_key:
        print("[ERROR] Thiếu biến môi trường SUPABASE_SERVICE_ROLE_KEY (hoặc SUPABASE_KEY).")
        return 1

    sb_headers = {"apikey": supabase_key, "Authorization": f"Bearer {supabase_key}"}
    base = supabase_url.rstrip("/")

    cat_params: Dict[str, str] = {"select": "product_code,product_url"}
    if args.sku.strip():
        cat_params["product_code"] = f"eq.{args.sku.strip()}"

    cat_rows = paginated_get(f"{base}/rest/v1/product_catalog", sb_headers, cat_params, args.limit)

    existing_web_codes = set()
    if args.only_missing and not args.sku.strip():
        try:
            existing_rows = paginated_get(
                f"{base}/rest/v1/product_web_ids",
                sb_headers,
                {"select": "product_code"},
                10000,
            )
            existing_web_codes = {str(r.get("product_code") or "").strip() for r in existing_rows}
        except Exception:
            existing_web_codes = set()

    # Bổ sung product_url/image_url mới nhất từ v_price_analytics_today nếu có
    url_map: Dict[str, Dict[str, str]] = {}
    try:
        view_rows = paginated_get(
            f"{base}/rest/v1/v_price_analytics_today",
            sb_headers,
            {"select": "sku,product_url,image_url"},
            5000,
        )
        for r in view_rows:
            s = str(r.get("sku") or "").strip()
            if s:
                url_map[s] = {
                    "product_url": str(r.get("product_url") or "").strip(),
                    "image_url": str(r.get("image_url") or "").strip(),
                }
    except Exception:
        pass

    tasks: List[Dict[str, str]] = []
    for r in cat_rows:
        sku = str(r.get("product_code") or "").strip()
        if not sku or sku in existing_web_codes:
            continue
        extra = url_map.get(sku, {})
        prod_url = extra.get("product_url") or str(r.get("product_url") or "").strip()
        img_url = extra.get("image_url") or ""
        tasks.append({"product_code": sku, "product_url": prod_url, "image_url": img_url})

    print(f"[INFO] Tìm thấy {len(tasks)} sản phẩm cần xử lý.")
    if not tasks:
        print("[DONE] Thành công: 0 | Bỏ qua/Không thấy: 0 | Lỗi: 0")
        return 0

    ok_count = 0
    miss_count = 0
    err_count = 0

    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
        futures = {pool.submit(resolve_one, t): t for t in tasks}
        for idx, fut in enumerate(as_completed(futures), start=1):
            t = futures[fut]
            sku = t["product_code"]
            try:
                _, web_id, source = fut.result()
                if not web_id:
                    miss_count += 1
                    continue
                if args.dry_run:
                    if ok_count < 15:
                        print(f"[DRY-RUN] {sku} -> #{web_id} ({source})")
                else:
                    upsert_web_id(supabase_url, supabase_key, sku, web_id)
                ok_count += 1
                if not args.dry_run and ok_count % 100 == 0:
                    print(f"[PROGRESS] Đã cập nhật {ok_count}/{len(tasks)} mã...")
            except Exception as exc:
                err_count += 1
                print(f"[ERR] {sku}: {exc}")

    print(f"[DONE] Thành công: {ok_count} | Không thấy mã: {miss_count} | Lỗi: {err_count}")
    return 0 if err_count == 0 else 2


if __name__ == "__main__":
    raise SystemExit(main())
