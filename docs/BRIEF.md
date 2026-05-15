# Project Brief: Zalo Auto Send + CS Monitoring Web

> File này chứa ý tưởng ban đầu và mục tiêu cốt lõi của dự án (đã được cập nhật theo định hướng Loop).
> AI đọc file này đầu tiên trong Phase 0 để hiểu context.

---

## Mô tả ý tưởng

Xây dựng hệ thống web nội bộ cho phép admin:
- Import/quản lý danh sách số điện thoại khách hàng.
- Tạo và quản lý mẫu tin nhắn Zalo (Chỉ 1 mẫu duy nhất được kích hoạt tại 1 thời điểm).
- **Hệ thống tự động lặp (Loop):** Gửi tin Zalo đến danh sách số điện thoại định kỳ theo cấu hình (ví dụ 7 ngày/lần). Hệ thống tự tìm những số chưa được gửi trong đợt để gửi tiếp.
- Khi khách trả lời, hệ thống ghi nhận thành công và lưu lại nội dung hội thoại (chế độ Read-only).
- Admin/sếp vào web xem lại số lượng tin đã gửi, tỷ lệ phản hồi, và đọc lại các cuộc hội thoại.

**Tóm tắt:** Hệ thống tự động lặp vòng gửi Zalo hàng loạt từ danh sách số điện thoại, tracking tỷ lệ phản hồi của khách hàng.

---

## Target Users
- **Primary:** Admin / Sếp — quản lý danh bạ, cài đặt mẫu tin, cấu hình chu kỳ lặp và xem báo cáo.
- **System:** Worker — tiến trình nền tự động tạo đợt gửi, bốc số điện thoại gửi tin, nhận phản hồi, sync hội thoại.

## Problem
Sếp có danh sách SĐT khách hàng rất lớn, muốn gửi tin Zalo tự động hàng loạt để chăm sóc hoặc thông báo khuyến mãi định kỳ. Việc gửi bằng tay tốn thời gian, dễ bị sót hoặc bị Zalo block nếu gửi quá nhanh. Cần một hệ thống tự động hoá việc này: chia đợt gửi, tự động lặp lại theo chu kỳ, giãn cách thời gian gửi, và ghi nhận xem mẫu tin nào mang lại nhiều phản hồi nhất.

## Key Features
- Cấu hình Loop (vòng lặp tự động).
- CRUD mẫu tin nhắn (auto-active 1 mẫu).
- Import SĐT từ CSV/Excel + thêm thủ công.
- Quản lý nhiều tài khoản Zalo gửi.
- Background worker tự động tạo SendRounds, bốc SĐT vào hàng đợi (Queue), và gửi tin giãn cách.
- Lưu hội thoại khi khách phản hồi.
- Báo cáo cơ bản: số lượng gửi thành công/thất bại, tỷ lệ phản hồi theo Round/Template.

## Tech Preferences
- Next.js 15 (App Router)
- PostgreSQL + Prisma ORM
- Redis + BullMQ (Quản lý hàng đợi gửi tin)
- zca-js v2 (Zalo Unofficial API)

## Constraints
- Web chỉ xem hội thoại, không cần tính năng CS reply trực tiếp từ web (để tối giản hệ thống).
- Gửi tin phải có độ trễ (delay) giữa các tin để tránh rate-limit.
