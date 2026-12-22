# Quán Chay Tâm Đức 3 · v1.1.3

Mở `index.html` trong trình duyệt. Giữ `menu.html` cùng thư mục. Khi chia sẻ qua đường dẫn, đưa cả hai tệp lên cùng một thư mục web. Ảnh, phông chữ và mã chạy đã được nhúng. Liên kết Google Maps chỉ cần mạng khi khách chọn tìm đường.

## Giao diện chung

Trang đầu có tiêu đề “Nhà hàng chay: Tâm Đức 3”. Nút mũi tên xuống đưa khách đến cuối trang và dừng phát. Chọn “Khám phá thêm” để mở thực đơn. Hai trang dùng chung màu xanh và biểu tượng PNG 64 × 64 tạo từ tools/logo.webp khi dựng. shared.css điều khiển hiệu ứng vào trang và phản hồi của nút. Hãy giữ hai tệp cùng thư mục với tên gốc để chuyển trang ngoại tuyến.

## Thay đổi

- Trang cơm sườn và trang thực đơn tách riêng. Khám phá thêm chờ hoạt ảnh hoàn tất, có chế độ giảm chuyển động và xử lý khi không thể giải mã ảnh.
- Bản đồ gồm 65 mục, 5 nhóm, 14 mâm con. Tìm kiếm không dấu và lịch bán theo giờ Việt Nam. 59 mục có hình, 6 mục dùng ảnh chung.
- Điều hướng Tất cả ↔ Mâm ↔ Món. Từ Tất cả, nút nhà mở lại trang cơm sườn. Vuốt hàng tên và dừng 500 ms để đổi món. Kéo bản đồ trong thời gian chờ sẽ hủy đổi món.
- Hướng dẫn chọn mâm rồi thu phóng. Nút ? mở hướng dẫn tự chọn hoặc đặt lại tiến độ. Tiến độ tự động lưu khi trình duyệt cho phép.

## Dựng và kiểm tra

Chạy từ thư mục chứa hai trang. Môi trường kiểm thử dùng Python với Pillow 13.0.0, Node.js 22, Playwright và Google Chrome. Nếu dùng Playwright cài riêng, đặt PLAYWRIGHT_ROOT trỏ đến thư mục gói playwright trong node_modules. Có thể dùng đường dẫn tuyệt đối tới Python thay cho python.

```powershell
python tools/build_lite.py
python tools/check-integrity.py
Get-ChildItem tools/check-*.cjs | ForEach-Object {
    node $_.FullName
    if ($LASTEXITCODE) { throw $_.Name }
}
```

Sửa nguồn ở `tools/*.template.html`, JS, CSS, `catalog-data.js` và `pictures/`, rồi dựng lại. Kiểm tra toàn vẹn so sánh từng byte trong cùng môi trường. Phiên bản Pillow hoặc bộ mã hóa WebP khác có thể tạo byte khác.

Bài đo hiệu năng dùng Chrome headless ngoại tuyến 390 × 844, không giới hạn CPU. Đo từ sự kiện chạm đến khi phát hiện thay đổi trong khung hình, chưa tính độ trễ hiển thị của thiết bị. Cần kiểm tra riêng trên Zalo với điện thoại thật.
