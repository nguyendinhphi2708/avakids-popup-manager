# AVAKids Popup Manager

Hệ thống quản lý, thiết kế và in popup giá, theo dõi biến động deal/khuyến mãi, gửi thông báo Telegram tự động và điều phối trạm in nhiệt LAN/A4 cho cửa hàng AVAKids.

## Kiến trúc tổng quan

```text
Web App (index.html + css/ + js/ + in-sieu-toc.js)
   ├── Lưu trữ & đồng bộ: Supabase (catalog, price_history, gift_catalog, print_jobs)
   ├── Bảng mã NCC cục bộ: barcode-avakids.json (cache tự động vào IndexedDB ở trình duyệt)
   ├── Trạm in nhiệt/A4: print-bridge/print-bridge.js (nhận job từ print_jobs qua Supabase)
   └── Tự động hóa Telegram: .github/workflows/telegram-daily-deals.yml + scripts/send-telegram-daily.mjs
```

## Cấu trúc thư mục

- `index.html` — Giao diện chính (HTML + nạp các stylesheet và module JS).
- `css/app.css` — Toàn bộ stylesheet chính của ứng dụng.
- `js/` — Các module JavaScript được tách theo chức năng:
  - `core.js` — Cấu hình, tiện ích chung, Supabase client, IndexedDB (`DBManager`).
  - `price-parser.js` — Chuẩn hóa và kiểm tra định dạng giá (`PriceParser`).
  - `template-designer.js` — Engine template và thiết kế trực quan (`TemplateEngine`, `VisualDesigner`).
  - `popup-studio.js` — Nhập Excel, quản lý sản phẩm & in ấn (`ExcelImporter`, `ProductController`, `PrintEngine`).
  - `admin-sync.js` — Đồng bộ Admin, công cụ ảnh & flyer tồn kho/quà tặng.
  - `admin-deal-tracker.js` — Theo dõi biến động giá & deal (`AdminDealTracker`).
  - `admin-telegram-auth.js` — Quản lý Telegram & xác thực (`AdminTelegramManager`, `AuthManager`).
  - `image-batch-matcher.js` — Ghép ảnh hàng loạt (`ImageBatchMatcher`).
  - `home-comms.js` — Truyền thông nội bộ (`HomeCommsManager`).
  - `orders.js` — Thiết kế bill & quản lý đơn hàng (`OrderReceiptDesigner`, `OrderManager`).
  - `app-init.js` — Khởi tạo ứng dụng & `MAUIN`.
  - `public-catalog.js` — Kho hàng, catalog khuyến mãi, `SvgPopupStudio`, bộ tem đã lưu.
  - `mobile-scanner.js` — Quét mã vạch trên mobile & cache `barcode-avakids.json` qua IndexedDB.
  - `bridges.js` — Cầu nối in A4 (`AvaA4Bridge`) & chia sẻ link popup (`SharePopupLink`).
- `in-sieu-toc.js` — Module in siêu tốc.
- `print-bridge/` — Trạm in ngầm trên Windows cho máy in nhiệt EPSON TM-T81III / A4.
  - Hỗ trợ `print-bridge/config.local.json` (được `.gitignore` bỏ qua) để ghi đè cấu hình riêng của từng cửa hàng mà không làm bẩn git.
- `scripts/` — Script đồng bộ `web_product_id` (Python) và gửi deal Telegram hàng ngày (Node.js).
- `tests/` — Bộ unit test cho logic cốt lõi.
- `supabase_*_migration.sql` — Các file migration SQL cho Supabase.

## Kiểm thử & Phát triển

Yêu cầu Node.js >= 18 (không cần cài thêm package ngoài).

```bash
# Chạy unit test
npm test

# Kiểm tra cú pháp toàn bộ file JS
npm run check
```

Để chạy thử giao diện web cục bộ, dùng bất kỳ static server nào (ví dụ `npx serve .` hoặc `python3 -m http.server 8080`).