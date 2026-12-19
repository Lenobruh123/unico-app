# Quy tắc Làm việc & Cộng tác — UniCo App

Tài liệu này lưu lại nguyên tắc làm việc bắt buộc giữa chủ dự án và trợ lý AI/cộng tác viên để giữ nhất quán ngay cả khi phiên chat mới không còn context cũ.

---

## 1. Nguyên tắc bắt buộc: Hỏi chi tiết trước khi sửa yếu tố có tính chủ quan
Mọi yêu cầu chỉnh sửa liên quan đến **yếu tố con người / thẩm mỹ / trải nghiệm** — bao gồm nhưng không giới hạn ở:
- Giao diện (bố cục, màu sắc, độ tương phản, typography, hiệu ứng, dark/light mode, responsive mobile/desktop).
- Chức năng mới hoặc thay đổi luồng thao tác người dùng (flow đăng nhập, nhắn tin, đặt mua, lọc sản phẩm, biểu mẫu...).
- Nội dung hiển thị (nhãn nút, copywriting, thông điệp thương hiệu).

**Quy trình thực hiện:**
1. **Đọc trước code hiện tại** ở các file liên quan để nắm chính xác hiện trạng (token màu, component, luồng dữ liệu).
2. **Chưa sửa code ngay** — soạn một **bộ câu hỏi chi tiết, có cấu trúc theo từng hạng mục**, kèm gợi ý lựa chọn cụ thể (hoặc giá trị mặc định đề xuất) để người dùng chọn nhanh.
3. **Chỉ tiến hành chỉnh sửa code** sau khi người dùng xác nhận hoặc trả lời các câu hỏi quan trọng.

## 2. Ngoại lệ (có thể làm thẳng không cần hỏi nhiều vòng)
- Sửa lỗi kỹ thuật rõ ràng (bug cú pháp, lỗi build, lỗi dữ liệu không khớp, lỗi chính tả/dính chữ hiển nhiên).
- Các tác vụ vận hành đã được người dùng xác nhận trực tiếp (chạy build, đồng bộ Supabase, commit, push, deploy).

## 3. Tài liệu tham khảo nhanh trong dự án
- `SECURITY_NOTES.md`: Danh sách các điểm bảo mật & phân quyền đang mở cho chế độ demo, cần siết trước khi đưa lên production.
- `backend/scripts/sync-and-verify.mjs`: Script kiểm tra toàn vẹn dữ liệu (`backend/unico-data.json`) và tái sinh `src/data/seedData.js`.
- `backend/scripts/migrate-state.js --from-local`: Script đồng bộ dữ liệu cục bộ lên 7 bảng chuẩn hóa trên Supabase.
