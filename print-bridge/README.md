# Trạm In Bridge EPSON TM-T81III (Android / iOS / Laptop)

Dùng cho **1 hoặc 2 máy tính thu ngân Windows** tại shop (nối chung mạng LAN với **Máy In Nhiệt 1** & **Máy In Nhiệt 2** cổng `9100`) để mọi điện thoại **Android & iOS** cùng Wi-Fi bấm nút **`IN MÁY IN 1`** / **`IN MÁY IN 2`** là máy in ra giấy và **tự cắt ngay**.

## Cài đặt cho Shop mới (người không rành IT cũng làm được)
1. **Trên web (Quản lý làm 1 lần cho Shop mới):**
   - Vào **Admin → Thiết kế Form Đơn Hàng → Mục 5 (Danh sách Shop & 2 IP Máy in cố định)** → bấm **`+ Thêm Shop`**.
   - Nhập **Mã Shop** (ví dụ `AVK_HCM_ABC`), **Tên Shop**, **IP Máy in 1**, **IP Máy in 2**.
   - Bấm **`Xuất bản Form Đơn Hàng`** để đồng bộ xuống mọi điện thoại / máy tính.
2. **Tải bộ cài riêng cho Shop đó & Cài chạy ngầm (Thu ngân làm 1 lần):**
   - Mở web → **Tạo Đơn Hàng** → bấm **`Trạm In LAN`** → chọn tên Shop → bấm **`Tải file Cài Trạm In cho Shop này (.bat)`**.
   - Hoặc nếu đang có sẵn thư mục này trên máy, nháy đúp [CAI_CHAY_NGAM_WINDOWS.bat](CAI_CHAY_NGAM_WINDOWS.bat).
   - File sẽ tự: cài **Node.js** (nếu thiếu), tạo thư mục `C:\AVAKidsPrintBridge`, ghi sẵn **Mã Shop**, đăng ký **tự chạy ngầm mỗi khi mở máy tính Windows** (không hiện cửa sổ đen), và chạy ngay lập tức.

## Chạy 2 máy thu ngân cùng lúc trong 1 shop có sao không?
- **Không bị in trùng đơn:** `print-bridge.js` dùng cơ chế **Atomic Claim** khóa đơn ngay trên database Supabase (`status: pending -> printing`) trước khi gửi lệnh xuống máy in. Nếu 2 máy thu ngân cùng bật Trạm In trong 1 shop, chỉ 1 máy nhận in đơn đó (máy còn lại bỏ qua). Nếu 1 máy thu ngân tắt nguồn, máy còn lại vẫn tự nhận in dự phòng bình thường.

## Khi cần tắt / gỡ chạy ngầm
- Nháy đúp [TAT_CHAY_NGAM.bat](TAT_CHAY_NGAM.bat) để dừng tiến trình ngầm và xóa khỏi Startup Windows.
- Nhật ký hoạt động được ghi tự động tại `C:\AVAKidsPrintBridge\bridge.log` (tự xoay vòng khi quá 1MB).
