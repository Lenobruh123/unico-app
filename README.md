# UniCo — Nền tảng Giao dịch Nội khu Học sinh & Sinh viên

**UniCo** là ứng dụng web thương mại điện tử C2C dành riêng cho học sinh THPT và sinh viên Đại học/Cao đẳng, hỗ trợ trao đổi **Đồ 2hand** (giáo trình, đề cương, thiết bị học tập), **Dịch vụ HSSV** (thiết kế slide, chụp ảnh, dựng video) và **Góc DIY** (quà thủ công, hoa len) ngay tại trường học với **0đ phí ship**, xác thực danh tính **eKYC HSSV**, và thanh toán trung gian **KnosPay Escrow (5%)**.

- **Bản chạy trực tiếp (Frontend)**: https://lenobruh123.github.io/unico-app/#/
- **Backend API (Render)**: https://unico-app.onrender.com/api/health

---

## Tính năng nổi bật

- **Ba nhóm danh mục chuyên biệt**: Đồ `2hand`, Dịch vụ HSSV (`service`) và Quà thủ công (`diy`) với trường thông tin chi tiết riêng cho từng loại.
- **Tìm kiếm & Khám phá thông minh**: Tìm kiếm tiếng Việt không phân biệt dấu (`đèn` / `den`), lọc theo trường học, mức giá, KnosPay, sắp xếp giá/bán chạy, lưu sản phẩm đã tim và dải **Đã xem gần đây**.
- **Xác thực HSSV (eKYC)**: Hỗ trợ xác thực qua email học đường (`.edu` / `.edu.vn`) hoặc đối chiếu thẻ HSSV + khuôn mặt trực tiếp trên trình duyệt (`@vladmandic/face-api`), đi kèm hàng đợi duyệt cho Quản trị viên.
- **Thanh toán & Bảo vệ giao dịch KnosPay**:
  - Tài khoản chưa xác thực chỉ được mua đơn giá trị thấp (`<= 200.000₫`) và chưa mở khóa đăng bán.
  - Hỗ trợ giao dịch trực tiếp (**Campus COD**, **VietQR**, **MoMo**, **ZaloPay**) hoặc giữ tiền trung gian **KnosPay (phí 5%)** cho đơn giá trị cao.
  - Tự động hủy đơn online quá hạn thanh toán sau **30 phút** kèm đồng hồ đếm ngược.
- **Kênh người bán & Quản trị viên**:
  - Đăng/sửa tin hỗ trợ tải lên **tối đa 4 ảnh** kèm xem trước thẻ sản phẩm thời gian thực.
  - Hộp thư trao đổi trực tiếp, trả giá, hẹn điểm giao nhận tại cổng trường/KTX.
  - Bảng **Chuông thông báo** trên thanh điều hướng gom tin nhắn mới, cập nhật đơn hàng và trạng thái xác thực.
  - Quản lý hồ sơ cá nhân, đổi mật khẩu, và trang Trọng tài / Kiểm duyệt Admin.
- **Tối ưu trải nghiệm & PWA**: Hỗ trợ Dark/Light mode, Responsive Mobile/Desktop, chia nhỏ bundle (`React.lazy`), Web Share API, trang 404 và cấu hình `manifest.webmanifest` cài đặt lên màn hình chính.

---

## Công nghệ sử dụng

| Tầng | Công nghệ |
| :--- | :--- |
| **Frontend** | React 18, React Router 6, Vite 6, Tailwind CSS, `motion/react`, `lucide-react`, `@vladmandic/face-api` |
| **Backend** | Node.js (ESM), Express 4, Multer, `crypto.scrypt` + HMAC-SHA256 Bearer Token |
| **Cơ sở dữ liệu & Lưu trữ** | Supabase PostgreSQL (7 bảng chuẩn hóa) + Supabase Storage; có chế độ fallback JSON cục bộ (`backend/unico-data.json`) |
| **Triển khai** | GitHub Pages (Frontend) + Render (Backend API) |

---

## Cài đặt & Chạy cục bộ

### 1. Cài đặt thư viện
```bash
npm install
```

### 2. Cấu hình biến môi trường
Sao chép `.env.example` thành `.env` và điền các biến cần thiết (chi tiết bảo mật xem trong [`SECURITY_NOTES.md`](./SECURITY_NOTES.md)):
- `AUTH_TOKEN_SECRET`: Chuỗi bí mật tối thiểu 32 ký tự để ký phiên đăng nhập.
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`: Tài khoản Quản trị viên.
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (tùy chọn — nếu bỏ trống server tự chạy bằng file JSON cục bộ).
- `VIETQR_BANK_ID`, `VIETQR_ACCOUNT_NO`, `VIETQR_ACCOUNT_NAME` (tùy chọn).

### 3. Chạy phát triển
```bash
# Chạy đồng thời Backend (cổng 4000) và Frontend Vite (cổng 5173)
npm run start:all

# Hoặc chạy chế độ Local Turbo (đọc snapshot cục bộ, phản hồi tức thì)
npm run server:sync
npm run server:local
```

### 4. Kiểm thử & Build
```bash
# Chạy bộ kiểm thử tự động E2E toàn bộ API & luồng nghiệp vụ
npm test

# Build bản production
npm run build

# Phát hành Frontend lên GitHub Pages
npm run deploy
```

---

## Tài liệu liên quan
- [`SECURITY_NOTES.md`](./SECURITY_NOTES.md): Kiến trúc bảo mật, phân quyền và danh sách biến môi trường trên Render.
- [`WORKFLOW_GUIDE.md`](./WORKFLOW_GUIDE.md): Quy tắc cộng tác và các script đồng bộ dữ liệu.
