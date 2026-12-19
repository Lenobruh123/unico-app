# Ghi chú Bảo mật & Phân quyền — UniCo App

Tài liệu này tổng hợp các điểm còn mở hoặc đang nới lỏng cho mục đích **demo cuộc thi** trong `unico-app`, cần siết chặt trước khi đưa vào vận hành thực tế (production).

---

## 1. Xác thực phiên đăng nhập (Authentication)
- **Hiện trạng**: Backend xác định người dùng qua header `x-user-id` hoặc `req.body.actorId` / `buyerId` (`backend/server.js`, hàm `getActorFromReq`) mà chưa có JWT / session cookie được ký phía server.
- **Rủi ro**: Người dùng có thể giả mạo `x-user-id` của tài khoản khác để đăng tin, sửa/xóa tin, xác nhận thanh toán hoặc thao tác đơn hàng.
- **Khuyến nghị production**: Chuyển sang Supabase Auth (JWT Bearer token) và xác minh token trên Express middleware (`supabase.auth.getUser(token)`), tuyệt đối không lấy danh tính từ body/header tự khai báo.

## 2. Phân quyền Trọng tài KnosPay & Trang Kiểm duyệt (`/admin`)
- **Hiện trạng**:
  - Frontend (`src/App.jsx`) chỉ bọc `/admin` bằng `<RequireAuth>` — bất kỳ tài khoản nào đã đăng nhập (kể cả chưa xác thực HSSV) đều có thể truy cập.
  - Backend (`backend/server.js`, `PATCH /api/orders/:id/status`) tin trực tiếp `req.body.actorRole === 'arbiter'` mà không kiểm tra vai trò admin/moderator của `actorUser` trong cơ sở dữ liệu.
  - Hàng đợi duyệt thẻ HSSV (`AdminModerationPage.jsx`) và nút duyệt nhanh `handleApproveCurrentUserVerification` hiện chỉ lưu ở `localStorage` (chế độ demo), chưa ghi nhận lên bảng `users` / `verifications` phía backend.
- **Rủi ro**: Người mua hoặc người bán có thể tự gửi `actorRole: 'arbiter'` để tự giải ngân hoặc tự hoàn tiền các đơn KnosPay đang tranh chấp.
- **Khuyến nghị production**: Thêm cột `app_role` (`student` | `moderator` | `admin`) trong bảng `users` (hoặc custom claims trên JWT), kiểm tra quyền ở cả route `/admin` và middleware backend; chuyển hàng đợi eKYC sang bảng riêng trên Supabase.

## 3. Fallback tin cờ xác thực từ client (`verifiedSeller` / `buyerVerified`)
- **Hiện trạng**:
  - `POST /api/listings` (`backend/server.js:264`): khi `actorUser` không tồn tại trong DB, server rơi về tin `body.verifiedSeller`.
  - `POST /api/orders` (`backend/server.js:537`): khi `buyerId` không tồn tại trong DB, server rơi về tin `body.buyerVerified` để bỏ qua hạn mức 200.000₫ của tài khoản chưa xác thực.
- **Rủi ro**: Client có thể gửi `x-user-id` lạ kèm `verifiedSeller: true` hoặc `buyerVerified: true` để vượt rào xác thực HSSV.
- **Khuyến nghị production**: Luôn yêu cầu `actorUser` tồn tại trong DB và chỉ đọc trạng thái `verified` từ DB, từ chối bằng `401/403` nếu không tìm thấy.

## 4. Lộ dữ liệu chéo giữa người dùng trên các endpoint GET
- **Hiện trạng**: `GET /api/orders` và `GET /api/messages` (`backend/server.js`) hiện trả về toàn bộ danh sách đơn hàng và tin nhắn của cả hệ thống, sau đó mới lọc ở frontend.
- **Rủi ro**: Bất kỳ ai gọi trực tiếp API đều đọc được lịch sử đơn hàng, ghi chú giao nhận và hội thoại của người dùng khác.
- **Khuyến nghị production**: Lọc ở phía server theo `user.id` đã xác thực (chỉ trả về đơn mà user là `buyer_id`, `seller_id`, hoặc có quyền `admin/arbiter`; tương tự với tin nhắn).

## 5. Endpoint công khai `POST /api/demo/reset`
- **Hiện trạng**: `POST /api/demo/reset` (`backend/server.js`) không có lớp xác thực hoặc mã bảo vệ — bất kỳ request nào gọi đến đều xóa toàn bộ file ảnh đã upload và reset dữ liệu Supabase về trạng thái mẫu.
- **Khuyến nghị production**: Tắt hoàn toàn endpoint này khi `NODE_ENV === 'production'`, hoặc yêu cầu `DEMO_RESET_SECRET` / quyền Admin.

## 6. Cấu hình CORS, Rate Limit & Upload
- **CORS**: `app.use(cors())` đang mở `*` cho mọi origin. Nên giới hạn `origin` về domain chính thức (`https://lenobruh123.github.io`, `http://localhost:5173`).
- **Rate limiting**: Chưa có rate-limit cho các endpoint nhạy cảm (`/api/auth/verify-student`, `/api/orders`, `/api/listings`, `/api/messages`). Nên bổ sung `express-rate-limit`.
- **Xác thực eKYC khuôn mặt**: Quá trình so khớp `face-api` hiện chạy hoàn toàn ở trình duyệt rồi gửi cờ `faceMatched: true` lên server. Với bản production, cần gửi ảnh chụp trực tiếp + kiểm tra liveness/so khớp ở phía server hoặc dịch vụ eKYC chuyên dụng.
