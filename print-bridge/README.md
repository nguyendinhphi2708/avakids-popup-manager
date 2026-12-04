# Trạm In Bridge EPSON TM-T81III (Android / iOS / Laptop)

Thư mục này chạy trên **1 máy tính thu ngân Windows** tại shop (nối chung LAN với **Máy In Nhiệt 1** & **Máy In Nhiệt 2**) để mọi điện thoại **Android & iOS** cùng Wi-Fi bấm nút **`IN MÁY IN 1`** / **`IN MÁY IN 2`** là máy in ra giấy và **tự cắt ngay**.

## Cài đặt 1 lần duy nhất (3 bước)
1. **Chạy SQL trên Supabase (chỉ 1 lần cho toàn hệ thống):**
   - Mở `Supabase Dashboard -> SQL Editor` và chạy file `../supabase_print_jobs_migration.sql`.
2. **Đặt đúng Mã Shop trên máy thu ngân:**
   - Mở `config.json` (hoặc copy từ `config.example.json` -> sửa `config.json`) và đổi `"shopId"` trùng với **Mã Shop** đã cài trong mục **Thiết kế Form Đơn Hàng** (mặc định đang là `"AVK_HCM_PTB"` với 2 IP `10.100.100.45` và `10.100.100.46`).
3. **Bật Trạm In trên máy thu ngân:**
   - Nháy đúp `START_TRAM_IN.bat` (chỉ cần Node.js có sẵn, không cần cài thêm thư viện ngoài).
   - Giữ cửa sổ đen chạy thu nhỏ trong lúc bán hàng. Mỗi lần điện thoại Android hoặc iPhone bấm In, máy thu ngân sẽ nhận job sau ~0.5–1.2 giây và đẩy thẳng sang máy in LAN cổng `9100` kèm lệnh cắt giấy.
