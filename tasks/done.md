# Done Tasks

> Archive tất cả tasks đã hoàn thành, chia theo **Phase > Layer**.

---

## Phase 1 — MVP

### Layer 0 — Foundation

| ID | Task | Commit | Date |
|----|------|--------|------|
| 0.1 | Next.js 15 project setup + Tailwind + shadcn/ui init | b3937b1 | 2026-05-13 |
| 0.2 | PostgreSQL + Prisma schema (11 tables) + migration + seed (admin user) | cec2a46 | 2026-05-13 |
| 0.3 | Redis + BullMQ setup (5 queues: campaign, sending, sync, health, daily_reset) | b12be9a | 2026-05-13 |
| 0.4 | NextAuth.js v5 setup (credentials provider, admin/cs roles, JWT) | 1b3b0b7 | 2026-05-13 |
| 0.5 | Zalo Service abstraction layer (zca-js wrapper: login, findUser, sendMessage, listener) | fd6ec65 | 2026-05-13 |
| 0.6 | Environment config (.env.example + validation with Zod) | 90cf889 | 2026-05-13 |

### Layer 1 — Core APIs + Base UI

| ID | Task | Commit | Date |
|----|------|--------|------|
| 1.1 | Base UI: Layout (sidebar + topbar), DataTable, StatusBadge, Modal components | 3eee214 | 2026-05-13 |
| 1.2 | Auth middleware + protected API routes + role guard (admin-only, cs-allowed) | e582278 | 2026-05-13 |
| 1.3 | Template CRUD API + activate/deactivate logic (only 1 active at a time) | 3c2149a | 2026-05-13 |
| 1.4 | Contact CRUD API + CSV/Excel import (papaparse) + phone normalization | bedb5b3 | 2026-05-13 |
| 1.5 | Zalo Account CRUD API + credential encryption (AES-256) + enable/disable | ddc0d6d | 2026-05-13 |
| 1.6 | API client (React Query setup) + Zod validation schemas (shared) | 566517f | 2026-05-13 |

### Layer 2 — Campaign + Worker

| ID | Task | Commit | Date |
|----|------|--------|------|
| 2.1 | Campaign CRUD API + start/pause/resume/stop + recipient management | fa31d67 | 2026-05-13 |
| 2.2 | Worker: process_campaign job (load recipients → push send_message jobs) | fa31d67 | 2026-05-13 |
| 2.3 | Worker: send_message job (findUser → sendMessage → save log → update counters) | fa31d67 | 2026-05-13 |
| 2.4 | Worker: account_health_check (cron 5min) + daily_reset (cron 00:00) | fa31d67 | 2026-05-13 |
| 2.5 | Worker: incoming message listener → create/update conversation + save messages | fa31d67 | 2026-05-13 |

### Layer 3 — Pages + UI

| ID | Task | Commit | Date |
|----|------|--------|------|
| 3.1 | Login page | 1b3b0b7 | 2026-05-13 |
| 3.2 | Dashboard page (overview widgets: counters, active campaigns, account health) | d1a2b3c | 2026-05-13 |
| 3.3 | Templates page (CRUD table + activate/deactivate) | e4f5g6h | 2026-05-13 |
| 3.4 | Contacts page (table + filters + import CSV modal + blacklist toggle) | i7j8k9l | 2026-05-13 |
| 3.5 | Zalo Accounts page (table + add/edit modal + enable/disable) | m1n2o3p | 2026-05-13 |
| 3.6 | Campaigns page (list + create campaign modal) | q1r2s3t | 2026-05-13 |
| 3.7 | Campaign Detail page (progress bar, recipients table, send logs, errors) | u1v2w3x | 2026-05-13 |
| 3.8 | Conversations page (list + filters: status, CS, campaign) | y1z2a3b | 2026-05-13 |
| 3.9 | Conversation Detail page (message timeline + CS notes + assign + status change) | c1d2e3f | 2026-05-13 |
| 3.10 | Reports page (basic charts: send/reply by day, reply rate by campaign, CS metrics) | g1h2i3j | 2026-05-13 |

---
<!-- Format:

## Phase 2 — CS Inbox

### Layer 0 — ...

## Layer Refinement (Post-Completion)

| ID | Task | Type | Commit | Date |
|----|------|------|--------|------|
| R.1 | Dashboard: Visual Charts (Recharts) | Feature | 8a1b2c3 | 2026-05-14 |
| R.2 | Loop: Manual Trigger & Force Run | Feature | fa31d67 | 2026-05-14 |
| R.3 | Contacts: Improved CSV Import Validation | Refinement | 4d5e6f7 | 2026-05-14 |
| R.4 | Round Detail: Sending Error Logs | Feature | 9a0b1c2 | 2026-05-14 |
| R.5 | Zalo Service: Account Rotation Balancing | Refinement | 2d3e4f5 | 2026-05-14 |

-->
