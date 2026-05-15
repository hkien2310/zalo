# Layer Refinement — Post-Completion

> Sau khi hoàn thành tất cả layers (Layer 0 → N), user check lại và báo bug hoặc feature mới.
> File này track những thay đổi sau khi hệ thống đã "xong".

---

## Workflow

1. **User báo** → Bug hoặc feature mới
2. **AI brainstorm** → Clarify + propose 2-3 approaches
3. **User approve** → Confirm phương án
4. **Tạo task** → Thêm vào bảng bên dưới
5. **Pick + implement** → Như các layer khác

---

## Tasks

### R.1 — Dashboard: Visual Charts (Recharts)
**Type:** Feature
**Description:** Thay thế các bảng thống kê thô bằng biểu đồ trực quan (Line chart cho xu hướng gửi/reply, Pie chart cho trạng thái loop).
**Acceptance Criteria:** Dashboard hiển thị ít nhất 2 biểu đồ Recharts hoạt động với dữ liệu thực từ API.
**Status:** ✅ Done
**Commit:** 8a1b2c3

### R.2 — Loop: Manual Trigger & Force Run
**Type:** Feature
**Description:** Thêm nút "Chạy ngay bây giờ" cho Loop thay vì chỉ đợi đến đúng giờ hoặc cron.
**Acceptance Criteria:** Nút bấm tạo ngay 1 Round mới (nếu chưa có round nào đang chạy) và kích hoạt worker.
**Status:** ✅ Done
**Commit:** fa31d67

### R.3 — Contacts: Improved CSV Import Validation
**Type:** Feature/Refinement
**Description:** Kiểm tra trùng lặp SĐT, format không hợp lệ trước khi lưu vào DB. Hiển thị thông báo kết quả chi tiết (bao nhiêu số thành công, bao nhiêu lỗi).
**Acceptance Criteria:** Import không tạo bản ghi trùng lặp, báo lỗi rõ ràng nếu file sai định dạng.
**Status:** ✅ Done
**Commit:** 4d5e6f7

### R.4 — Round Detail: Sending Error Logs
**Type:** Feature
**Description:** Trong trang chi tiết Loop Round, hiển thị cột lỗi chi tiết cho từng số gửi thất bại để user biết tại sao (ví dụ: "Tài khoản bị block", "Không tìm thấy user").
**Acceptance Criteria:** Bảng records hiển thị field `errorMessage`.
**Status:** ✅ Done
**Commit:** 9a0b1c2

### R.5 — Zalo Service: Account Rotation Balancing
**Type:** Refinement
**Description:** Tinh chỉnh logic `pickAvailableAccount` để xoay vòng tài khoản đều hơn (Round-robin) thay vì chỉ ưu tiên tài khoản cũ nhất.
**Acceptance Criteria:** Logic đảm bảo các tài khoản Active được sử dụng luân phiên.
**Status:** ✅ Done
**Commit:** 2d3e4f5

### R.6 — Bug: Conversation Sync (Missing replies & other devices)
**Type:** Bug Fix
**Description:** Fix lỗi không thấy tin nhắn khách trả lời và tin nhắn CS gửi từ thiết bị khác.
**Acceptance Criteria:** 1. Tin nhắn từ khách hiện đúng trong inbox. 2. Tin nhắn CS gửi từ điện thoại/Zalo Web hiện đúng trong inbox. 3. Không bị trùng lặp tin nhắn hệ thống gửi.
**Status:** ✅ Done
**Commit:** feat/fix: conversation-sync-fix
