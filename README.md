# Quán Chay Tâm Đức 3 · v1.1.4

Mở `index.html` trong trình duyệt. Đặt `index.html`, `menu.html` và thư mục `detail/` cạnh nhau khi giải nén hoặc đưa lên web. Hai trang nhúng phông chữ, mã chạy, ảnh nền và ảnh nhỏ. Thư mục `detail/` chứa 58 WebP 352 × 352 lấy từ tranh gốc. Thiếu ảnh lớn thì trang vẫn dùng ảnh nhỏ. Liên kết Google Maps chỉ cần mạng khi khách chọn tìm đường.

## Tải ảnh theo mâm

Bàn hiện trước với một ảnh mặc định. Sau đó trang thay tối đa 4 ảnh khác nhau mỗi khung hình, ưu tiên mâm đang mở. Ảnh 112 × 112 được nhúng trong HTML nên chỉ trì hoãn giải mã và hiển thị. Chọn món sẽ yêu cầu ảnh chi tiết ngay. Khi kéo hoặc zoom, sau 200 ms dừng thao tác, trang chọn tối đa 6 ô gần tâm có kích thước hiển thị cần ảnh lớn. Tối đa 2 ảnh chi tiết được giải mã đồng thời. Trình duyệt tự quản lý bộ nhớ đệm.

Chạy `node tools/check-photos.cjs` để kiểm tra trạng thái ban đầu, thay ảnh, thu phóng và lỗi giải mã. Giữ `pictures/` làm nguồn dựng ảnh nhỏ, không cần đưa thư mục này lên web.

## Giao diện chung

Trang đầu có tiêu đề “Nhà hàng chay: Tâm Đức 3”. Nút mũi tên xuống đưa khách đến cuối trang và dừng phát. Chọn “Khám phá thêm” để mở thực đơn. Hai trang dùng chung màu xanh và biểu tượng PNG 64 × 64 tạo từ tools/logo.webp khi dựng. shared.css điều khiển hiệu ứng vào trang và phản hồi của nút. Hãy giữ hai tệp cùng thư mục với tên gốc để chuyển trang ngoại tuyến.

## Thay đổi

- Trang cơm sườn và trang thực đơn tách riêng. Khám phá thêm chờ hoạt ảnh hoàn tất, có chế độ giảm chuyển động và xử lý khi không thể giải mã ảnh.
- Bản đồ gồm 65 mục, 5 nhóm, 14 mâm con. Tìm kiếm không dấu và lịch bán theo giờ Việt Nam. 59 mục có hình, 6 mục dùng ảnh chung.
- Điều hướng Tất cả ↔ Mâm ↔ Món. Từ Tất cả, nút nhà mở lại trang cơm sườn. Chạm món trong mâm để mở ảnh lớn, lịch bán, tên, giá và mô tả. Nút quay lại hoặc Escape đưa bạn về đúng mâm và mức zoom. Trên màn hình ngang, ảnh và mô tả đặt cạnh nhau. Mô tả nằm trong menuDescriptions tại catalog-data.js.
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
