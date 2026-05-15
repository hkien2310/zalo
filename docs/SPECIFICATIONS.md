# Specifications: Zalo Auto Send + CS Monitoring Web

> Chi tiết requirements và chức năng của project. (Đã được cập nhật theo kiến trúc Loop mới).

---

## Functional Requirements

### A. Quản lý mẫu tin nhắn (Message Templates)
- CRUD mẫu tin nhắn.
- Chỉ 1 mẫu active tại 1 thời điểm — khi active mẫu mới, mẫu cũ tự inactive.
- Xóa mềm (archive) hoặc xóa hẳn.

### B. Quản lý số điện thoại (Phone Contacts)
- Thêm thủ công + Import từ CSV/Excel.
- Lưu normalized phone number.
- Track Zalo status: `unknown | found | not_found | error`.
- Tự động lọc ra những số chưa được gửi tin trong Loop hiện tại để chuẩn bị gửi.

### C. Gửi tin Zalo tự động (Zalo Sending Worker)
- Background worker xử lý gửi tin theo đợt (Round).
- Trạng thái gửi (SendRecord): `pending | checking | no_zalo | sending | sent | failed | replied`.
- Có delay giữa các lần gửi (VD: 3 giây) để tránh bị Zalo chặn (rate limit).

### D. Quản lý tài khoản Zalo (Zalo Accounts)
- Hỗ trợ nhiều tài khoản gửi.
- Status: `active | inactive | need_login | error | rate_limited`.
- `daily_limit`, `sent_today`, `last_send_at`, `last_error`.

### E. Quản lý gửi lặp (Loop System)
- **Cấu hình Loop**: Đặt số ngày lặp lại (VD: 7 ngày) và bật/tắt (Active/Inactive).
- Khi Loop chạy (do Cron job kích hoạt), một đợt gửi mới (`SendRound`) được tạo.
- Worker tự quét các liên hệ chưa gửi trong Round này, đưa vào Queue để gửi tự động.
- Track counters mỗi Round: `total_count, sent_count, failed_count, replied_count`.

### F. Theo dõi hội thoại (Conversations)
- Lắng nghe tin nhắn từ Zalo (zca-js listener).
- Khi khách reply → tạo/update conversation, lưu inbound message.
- Xem lịch sử trò chuyện trực tiếp trên web (Read-only monitoring).

### G. Reports (Báo cáo)
- Báo cáo theo Round (Đợt gửi): xem tiến độ, số tin gửi thành công, thất bại, đã phản hồi.
- Báo cáo theo Template: đánh giá mẫu tin nhắn nào mang lại tỷ lệ phản hồi cao nhất.

---

## Non-Functional Requirements

- **Performance:** Gửi tin theo queue, có delay giữa các lần gửi.
- **Security:** Auth JWT/Session. Mã hóa session_data Zalo account.
- **Scalability:** MVP cho ~1-5 user nội bộ.

---

## User Roles

| Role | Quyền |
|------|-------|
| Admin/Sếp | Toàn bộ: quản lý mẫu, import SĐT, cấu hình Loop, xem hội thoại, báo cáo |
| System Worker | Tiến trình nền: trigger Loop, gửi tin, nhận phản hồi, sync hội thoại |

---

## Data Model (Hiện tại)

- `users` — admin
- `message_templates` — mẫu tin nhắn
- `phone_contacts` — danh sách SĐT
- `zalo_accounts` — tài khoản Zalo gửi
- `loop_configs` — cấu hình lặp (chu kỳ ngày, trạng thái bật tắt)
- `send_rounds` — thống kê các lần chạy lặp
- `send_records` — trạng thái gửi tin đến từng khách hàng trong một round
- `conversations` — hội thoại với khách
- `conversation_messages` — tin nhắn trong hội thoại
