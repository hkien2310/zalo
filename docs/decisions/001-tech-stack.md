# ADR-001: Tech Stack — Next.js Monolith + BullMQ

## Status
Accepted

## Context
Cần chọn architecture cho hệ thống Zalo Auto Send. Yêu cầu:
- Web admin (~1-5 user nội bộ)
- Background worker gửi tin Zalo tự động (Loop System)
- Incoming message listener
- Queue processing

## Decision
**Next.js 15 (App Router) monolith** với:
- PostgreSQL + Prisma (ORM)
- BullMQ + Redis (background jobs)
- NextAuth.js v5 (auth)
- shadcn/ui + Tailwind (UI)

**Worker chạy riêng** (`npm run worker`) nhưng share cùng codebase (import Service Layer).

## Alternatives Considered

### B) Separated: React (Vite) + Express backend
- **Pro:** Tách biệt frontend/backend rõ ràng.
- **Con:** 2 project, 2 deploy processes, type duplication, overhead cho team nhỏ.

### C) NestJS backend + React frontend
- **Pro:** Enterprise patterns, dependency injection.
- **Con:** Overkill cho internal tool ~5 users. Learning curve cao.

## Consequences
- **Good:** 1 codebase, 1 deploy, shared types, fast iteration.
- **Good:** BullMQ handles retry, delay, job scheduling out-of-box. Rất phù hợp cho kiến trúc Auto Loop.
- **Bad:** Worker process vẫn cần chạy riêng (không phải pure serverless).
- **Bad:** Next.js API Routes không ideal cho long-running connections (listener), nhưng listener chạy trong worker process nên OK.
