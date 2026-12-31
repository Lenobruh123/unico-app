# Ghi chú Bảo mật & Vận hành — UniCo App

Tài liệu này tóm tắt các cơ chế bảo mật đã được áp dụng cho bản vận hành thực tế của `unico-app` và danh sách biến môi trường cần thiết lập trên Render.

## 1. Các cơ chế bảo mật đã triển khai
- **Xác thực bằng mật khẩu & Bearer Token (`backend/auth.js`, `backend/server.js`)**: Mật khẩu được băm bằng `crypto.scrypt` kèm salt ngẫu nhiên 16 byte và kiểm tra `timingSafeEqual`. Phiên đăng nhập dùng HMAC-SHA256 Bearer token có hạn 7 ngày (`Authorization: Bearer <token>`), loại bỏ hoàn toàn việc tin `x-user-id` tự khai báo.
- **Phân quyền Trọng tài & Quản trị (`/api/admin/*`, `PATCH /api/orders/:id/status`)**: Chỉ tài khoản có `isAdmin` xác thực từ server mới được thao tác `actorRole: 'arbiter'`, truy cập danh sách người dùng `/api/admin/users`, cấp/thu hồi tích xanh `/api/admin/users/:id/verify`, và gỡ tin vi phạm.
- **Loại bỏ fallback cờ client (`verifiedSeller`, `buyerVerified`)**: Server chỉ đọc trạng thái xác thực HSSV từ cơ sở dữ liệu Supabase.
- **Cô lập dữ liệu người dùng**: `GET /api/orders`, `GET /api/messages`, và `GET /api/bootstrap` lọc dữ liệu theo `req.authUser.id` (trừ Admin).
- **Khóa endpoint reset mẫu**: `POST /api/demo/reset` bị chặn mặc định trừ khi bật `ALLOW_DEMO_RESET=true` và có quyền Admin.
- **CORS, Security Headers & Rate Limit**: Giới hạn origin theo allowlist (`https://lenobruh123.github.io`, localhost và `ALLOWED_ORIGINS`), bổ sung `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, giới hạn JSON body `1mb`, và rate limit theo IP cho auth/write endpoints.
- **Xác thực Email học đường `.edu` / `.edu.vn` bằng OTP 6 số (`POST /api/auth/edu-otp/send`, `/verify`)**: Không còn cấp tích xanh ngay khi chỉ gõ đuôi `.edu`; mã OTP được băm bằng HMAC-SHA256 kèm salt ngẫu nhiên, có thời hạn 5 phút, giới hạn 5 lần nhập sai và cooldown 30 giây. Gửi email thật qua Resend API khi có `RESEND_API_KEY`, và tự động chuyển sang chế độ **Demo OTP** có nhãn minh họa rõ ràng khi chưa cấu hình.
- **Chống leo thang đặc quyền `role`**: Mọi trường `role` do client gửi lên tại đăng ký, cập nhật hồ sơ, hoặc xác thực HSSV đều qua hàm `sanitizeUserRole()` chặn từ khóa `admin` / `quản trị`.
- **VietQR theo biến môi trường**: Khi đã cấu hình `VIETQR_ACCOUNT_NO`, hệ thống tạo mã VietQR thật cho tài khoản trung gian; khi bỏ trống (môi trường demo/chấm thi), hệ thống hiển thị **QR Demo (`isDemo: true`)** kèm nhãn cảnh báo không chuyển tiền thật để trải nghiệm luồng giữ tiền KnosPay.

## 2. Biến môi trường cần cấu hình trên Render
- `AUTH_TOKEN_SECRET`: Chuỗi ngẫu nhiên dài tối thiểu 32 ký tự để ký token đăng nhập.
- `ADMIN_EMAIL` & `ADMIN_PASSWORD` (và tùy chọn `ADMIN_NAME`): Tài khoản Quản trị viên khởi tạo trên server.
- `ALLOWED_ORIGINS` (tùy chọn): Danh sách domain frontend bổ sung, cách nhau bằng dấu phẩy.
- `VIETQR_BANK_ID`, `VIETQR_ACCOUNT_NO`, `VIETQR_ACCOUNT_NAME` (tùy chọn): Thông tin tài khoản nhận chuyển khoản VietQR thật khi bật cổng QR tự động.
- `RESEND_API_KEY` & `OTP_FROM_EMAIL` (tùy chọn): Gửi mã OTP xác thực email `.edu` / `.edu.vn` thật qua Resend (bỏ trống để chạy chế độ Demo OTP).

## 3. Lưu ý mở rộng cho tương lai
- **eKYC khuôn mặt phía server**: Hiện so khớp `face-api` chạy trực tiếp trên trình duyệt; khi mở rộng quy mô lớn, nên bổ sung đối chiếu/liveness kiểm chứng phía server hoặc dịch vụ eKYC chuyên dụng.
- **Webhook thanh toán tự động**: Nút xác nhận thanh toán hiện ghi nhận thao tác thủ công của người mua; khi kết nối cổng thanh toán thật (VietQR/Casso/SePay/MoMo), cần chuyển sang xác nhận qua webhook có chữ ký số.
