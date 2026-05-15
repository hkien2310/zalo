# Phase 1: Vận hành Tự động (Loop System)

> **Goal:** Xây dựng hệ thống tự động lặp (Loop) gửi tin Zalo định kỳ, quản lý danh bạ và mẫu tin, ghi nhận phản hồi cơ bản.
> **Status:** ✅ Done

## Definition of Done
- [x] Admin login được.
- [x] CRUD message templates, auto-active 1 mẫu duy nhất.
- [x] Import SĐT từ CSV, thêm thủ công hoạt động.
- [x] Quản lý Zalo accounts (nhập credentials, cập nhật giới hạn).
- [x] Cấu hình Loop: bật/tắt, cài đặt chu kỳ ngày.
- [x] Cron worker tự động kiểm tra Loop, tạo SendRound mới khi đến hạn.
- [x] Sending worker gửi tin thành công (findUser → sendMessage) với độ trễ an toàn, cập nhật SendRecord.
- [x] Incoming message listener lưu conversation (Read-only).
- [x] Dashboard hiển thị cấu hình Loop và trạng thái của Round hiện tại.
- [x] Basic reports: biểu đồ trạng thái gửi của đợt hiện tại, tỷ lệ phản hồi theo Template.
- [x] `npm run build` pass, no TypeScript errors.

## Workflow Kỹ Thuật

1. **Khởi tạo:** `loop_check` cronjob chạy mỗi 5 phút. Nếu `LoopConfig` bật và `nextRunAt` <= hiện tại -> Tạo `SendRound` mới.
2. **Enqueue:** Đưa tất cả số điện thoại chưa có `SendRecord` (hoặc gửi lỗi) trong Round hiện tại vào queue `sending`.
3. **Sending:** Worker bốc từng job, chọn 1 tài khoản Zalo đang Active, gọi `zca-js` gửi tin nhắn. Đánh dấu trạng thái (`SENT`, `FAILED`, `NO_ZALO`).
4. **Syncing:** `zca-js` nhận tin nhắn đến, Worker update `lastMessageAt`, cập nhật trạng thái `SendRecord` thành `REPLIED` (nếu có).

## Dependencies
- Phase 0 (Planning) đã hoàn thành.

## Notes
- Phase 1 thay thế hoàn toàn mô hình Campaign thủ công sang Auto-Loop.
- Các tính năng CS inbox phức tạp đã bị loại bỏ theo chỉ thị "Keep It Simple".
- Worker chạy độc lập (`npm run worker`), chia sẻ chung codebase/schema với Next.js App.
