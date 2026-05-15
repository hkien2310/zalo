# Implementation Plan: Zalo Auto Send + CS Monitoring Web

> Bản đồ TỔNG của project. Tạo trong Phase 0, **KHÔNG BAO GIỜ XÓA**.
> Chỉ update status khi hoàn thành phase/layer.

---

## Project Overview

**Objective:** Hệ thống web nội bộ gửi tin Zalo tự động theo chu kỳ + giám sát hội thoại
**Stack:** Next.js 15 + PostgreSQL + Prisma + BullMQ + Redis + zca-js + shadcn/ui
**Users:** Admin/Sếp (~1-5 user nội bộ)

---

## Phases

### Phase 0 — Planning ✅
- Output: Design spec, ADRs, phases, tasks
- Details: `docs/phases/phase-0.md`

### Phase 1 — Vận hành Tự động (Loop System) ✅
- Lịch sử: Được refactor từ hệ thống Campaign ban đầu theo yêu cầu đơn giản hoá của sếp.
- Scope: Auth, CRUD templates/contacts, Zalo worker tự động loop gửi tin, read-only conversation monitoring, bảng report đơn giản.
- Definition of Done: Hệ thống tự lặp lại gửi tin cho các số chưa gửi, tự nhận diện reply, có biểu đồ thống kê cơ bản.
- Trạng thái: **Hoàn thành 100%**.

### Phase Refinement — Bảo trì & Tính năng phụ 🔄
- Scope: Fix bugs do người dùng report, tinh chỉnh biểu đồ, import/export dữ liệu bổ sung.
- Tasks đang mở: Nằm trong `tasks/layer-refinement-todo.md`.

---

## Key Decisions

| # | Decision | Rationale | ADR |
|---|----------|-----------|-----|
| 1 | Next.js 15 monolith | Team nhỏ, 1 codebase, shared types, fast iteration | `docs/decisions/001-tech-stack.md` |
| 2 | zca-js unofficial API | Gửi được cho bất kỳ SĐT có Zalo, abstraction layer để swap | `docs/decisions/002-zalo-api-approach.md` |
| 3 | Loop System thay Campaign | Đơn giản hóa quá trình vận hành, không cần thao tác tạo campaign bằng tay | N/A |

---

## Risks & Assumptions

- **Risk:** zca-js unofficial → account bị ban → **Mitigation:** Delay tin nhắn, Rate limit, xoay vòng tài khoản.
- **Risk:** Chỉ 1 listener/account → mở Zalo Web sẽ kill listener → **Mitigation:** Document rõ, worker chạy riêng.
- **Assumption:** ~1-5 user nội bộ, không cần horizontal scaling.

---

> ℹ️ File này là **bản đồ tổng** — luôn giữ nguyên, chỉ update status.
> Tasks đang làm → `tasks/layer-refinement-todo.md`
> Lịch sử → `tasks/done.md`
