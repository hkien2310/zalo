# Architecture: Zalo Auto Send + CS Monitoring Web

> Kiến trúc hệ thống. Cập nhật khi có thay đổi architecture.

---

## System Overview

```
┌──────────────────────────────────────────────────────┐
│                    Next.js App                        │
│  ┌──────────┐  ┌──────────────┐  ┌────────────────┐ │
│  │ Frontend │  │  API Routes  │  │  Server Actions │ │
│  │ (React)  │  │  /api/*      │  │  (mutations)   │ │
│  └──────────┘  └──────┬───────┘  └───────┬────────┘ │
│                       │                   │          │
│                  ┌────▼───────────────────▼───┐      │
│                  │     Service Layer           │      │
│                  │ (Business Logic + Prisma)   │      │
│                  └────────────┬────────────────┘      │
│                               │                       │
└───────────────────────────────┼───────────────────────┘
                                │
              ┌─────────────────┼──────────────────┐
              │                 │                   │
        ┌─────▼─────┐   ┌──────▼──────┐   ┌───────▼──────┐
        │ PostgreSQL │   │    Redis    │   │  Zalo Service │
        │  (Prisma)  │   │  (BullMQ)  │   │   (zca-js)    │
        └────────────┘   └─────────────┘   └──────────────┘
                               │
                    ┌──────────▼──────────┐
                    │   Worker Process    │
                    │  - loop_check       │
                    │  - process_round    │
                    │  - sync_incoming    │
                    │  - health_check     │
                    └─────────────────────┘
```

## Key Components

### Next.js App (Web)
- **Frontend:** React pages + shadcn/ui components
- **API Routes:** REST endpoints (`/api/*`)
- **Service Layer:** Business logic, DB access qua Prisma. Framework-agnostic.

### Worker Process
- Chạy riêng: `node worker.js` (hoặc `npm run worker`)
- Import Service Layer từ cùng codebase
- BullMQ jobs: kiểm tra loop, đẩy tin nhắn, đồng bộ tin nhắn, kiểm tra health
- **Constraint:** Zalo listener chạy trong worker, không trong Next.js process

### Zalo Service (Abstraction Layer)
- Wrap `zca-js` library
- `ZaloAccountManager`: quản lý multiple account connections
- APIs: `login()`, `findUser()`, `sendMessage()`, `startListener()`
- Dễ swap implementation nếu đổi approach

### Database
- PostgreSQL 16 + Prisma ORM
- Mô hình Loop: Thay vì Campaign thủ công, hệ thống dựa vào `LoopConfig` để tự sinh `SendRound` và `SendRecord` theo chu kỳ để gửi tin.

### Queue
- Redis + BullMQ
- Các queue: `loop` (check config & tạo round), `sending` (gửi từng tin nhắn), `sync` (lắng nghe tin nhắn), `health` (check accounts).
- Rate limiting + delay để tránh spam Zalo (ví dụ 3 giây/tin).

## Data Flow

### Gửi tin (Auto Loop)
```
Cron Job (loop_check) mỗi 5 phút:
  → Kích hoạt LoopService.checkAndStartLoop()
  → Nếu đến hẹn: Tạo SendRound mới + Push tất cả unsent contact vào Queue (process_round)
    → Sending Worker bốc từng contact:
      → ZaloService.findUser(phone)
        → Found: ZaloService.sendMessage(uid, content) → Mark SENT
        → Not found: Mark NO_ZALO
        → Error: Mark FAILED
```

### Nhận tin
```
Zalo → zca-js listener.on("message")
  → Worker: sync_incoming handler
    → Match message với phone_contact
    → Cập nhật Conversation, lastMessageAt
    → Mark SendRecord = REPLIED (nếu nằm trong round)
```

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Framework | Next.js 15 (App Router, TypeScript) |
| Database | PostgreSQL 16 |
| ORM | Prisma |
| Auth | NextAuth.js v5 |
| Queue | BullMQ + Redis |
| Zalo API | zca-js v2 (unofficial) |
| UI | shadcn/ui + Tailwind CSS |
| State | TanStack Query (React Query) |
| Validation | Zod |
| File parsing | papaparse (CSV) |
