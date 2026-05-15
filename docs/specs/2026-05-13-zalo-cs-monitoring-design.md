# Design Spec: Zalo Auto Send + CS Monitoring Web

> **Scope:** Phase 1 — Vận hành tự động Loop System + Read-only conversation monitoring
> **Status:** ✅ Approved (Updated post-refactor)

---

## 1. Tổng quan

Hệ thống web nội bộ cho admin cấu hình vòng lặp (Loop) gửi tin Zalo tự động hàng loạt từ danh sách SĐT, theo dõi phản hồi khách hàng, và xem thống kê.
**Không phải chatbot.** Web app là sản phẩm chính. Zalo integration chỉ là background worker/service chạy tự động.

---

## 2. Tech Stack

| Component | Technology | Lý do |
|-----------|-----------|-------|
| **Framework** | Next.js 15 (App Router) | Monolith, SSR + API Routes, TypeScript |
| **Database** | PostgreSQL 16 | Relational data, complex queries, JSON support |
| **ORM** | Prisma | Type-safe, migration, seeding |
| **Auth** | NextAuth.js v5 | Session-based, role support, JWT |
| **Queue/Jobs** | BullMQ + Redis | Background job processing, retry, delay |
| **Zalo API** | zca-js v2 (unofficial) | findUser, sendMessage, message listener |
| **File Upload** | multer + CSV parser (papaparse) | Import SĐT từ CSV/Excel |
| **UI** | shadcn/ui + Tailwind CSS | Rapid admin UI, consistent design system |
| **State** | React Query (TanStack Query) | Server state, cache, polling |
| **Validation** | Zod | Shared validation schemas |
| **Runtime** | Node.js 20 LTS | Stability |

---

## 3. Architecture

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
                    │  - sync_messages    │
                    │  - health_check     │
                    └─────────────────────┘
```

### Separation of concerns

- **API Routes:** HTTP endpoints cho frontend.
- **Service Layer:** Business logic, DB access qua Prisma. Không biết về HTTP.
- **Worker Process:** Chạy riêng (`npm run worker`), xử lý BullMQ jobs. Import từ Service Layer.
- **Zalo Service:** Abstraction layer wrap `zca-js`.

---

## 4. Zalo Service Design (zca-js integration)

### 4.1 Constraint quan trọng từ zca-js

- Login bằng **cookie + imei + userAgent** (lấy thủ công từ Zalo Web).
- Hỗ trợ **nhiều tài khoản đồng thời** (mỗi tài khoản = 1 Zalo instance).
- **Chỉ 1 web listener/account.** Nếu mở Zalo Web trên trình duyệt, listener bị stop.
- `findUser(phoneNumber)` → trả về `uid`, `zalo_name`, `display_name` (hoặc lỗi nếu không tìm thấy).
- `sendMessage(msg, uid, ThreadType.User)` → gửi tin nhắn text đến user.
- `listener.on("message")` → nhận incoming messages realtime.

### 4.2 Session data storage

- `zalo_accounts.session_data` lưu JSON: `{ cookie, imei, userAgent }`.
- **Mã hóa AES-256** trước khi lưu DB. Decrypt khi worker load.

---

## 5. Data Model (Prisma Schema)

### 5.1 users
```prisma
model User {
  id            String   @id @default(cuid())
  name          String
  email         String   @unique
  passwordHash  String
  role          UserRole @default(CS)
  status        UserStatus @default(ACTIVE)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  createdTemplates MessageTemplate[]
}
enum UserRole { ADMIN, CS }
enum UserStatus { ACTIVE, INACTIVE }
```

### 5.2 message_templates
```prisma
model MessageTemplate {
  id        String @id @default(cuid())
  name      String
  content   String @db.Text
  isActive  Boolean @default(false)
  createdBy String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  creator   User @relation(fields: [createdBy], references: [id])
  sendRounds SendRound[]
}
```

### 5.3 phone_contacts
```prisma
model PhoneContact {
  id              String @id @default(cuid())
  phoneNumber     String
  normalizedPhone String @unique
  name            String?
  source          String?
  zaloUserId      String?
  zaloDisplayName String?
  zaloStatus      ZaloStatus @default(UNKNOWN)
  isBlacklisted   Boolean @default(false)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  sendRecords   SendRecord[]
  conversations Conversation[]
}
enum ZaloStatus { UNKNOWN, FOUND, NOT_FOUND, ERROR }
```

### 5.4 zalo_accounts
```prisma
model ZaloAccount {
  id          String @id @default(cuid())
  name        String
  phoneNumber String
  status      ZaloAccountStatus @default(INACTIVE)
  dailyLimit  Int @default(50)
  sentToday   Int @default(0)
  lastSendAt  DateTime?
  lastError   String?
  sessionData String? @db.Text
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  sendRecords   SendRecord[]
  conversations Conversation[]
}
enum ZaloAccountStatus { ACTIVE, INACTIVE, NEED_LOGIN, ERROR, RATE_LIMITED }
```

### 5.5 loop_configs (Thay cho Campaign)
```prisma
model LoopConfig {
  id           String    @id @default(cuid())
  intervalDays Int       @default(7)
  isActive     Boolean   @default(false)
  lastRunAt    DateTime?
  nextRunAt    DateTime?
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt
}
```

### 5.6 send_rounds
```prisma
model SendRound {
  id           String      @id @default(cuid())
  roundNumber  Int
  templateId   String
  status       RoundStatus @default(RUNNING)
  totalCount   Int         @default(0)
  sentCount    Int         @default(0)
  failedCount  Int         @default(0)
  repliedCount Int         @default(0)
  startedAt    DateTime    @default(now())
  completedAt  DateTime?
  
  template MessageTemplate @relation(fields: [templateId], references: [id])
  records  SendRecord[]
}
enum RoundStatus { RUNNING, COMPLETED, STOPPED, FAILED }
```

### 5.7 send_records
```prisma
model SendRecord {
  id             String     @id @default(cuid())
  roundId        String
  phoneContactId String
  zaloAccountId  String?
  status         SendStatus @default(PENDING)
  errorMessage   String?
  sentAt         DateTime?
  repliedAt      DateTime?
  
  round        SendRound    @relation(fields: [roundId], references: [id])
  phoneContact PhoneContact @relation(fields: [phoneContactId], references: [id])
  zaloAccount  ZaloAccount? @relation(fields: [zaloAccountId], references: [id])
  @@unique([roundId, phoneContactId])
}
enum SendStatus { PENDING, CHECKING, NO_ZALO, SENDING, SENT, FAILED, REPLIED }
```

### 5.8 conversations + messages
```prisma
model Conversation {
  id               String   @id @default(cuid())
  phoneContactId   String
  roundId          String?
  zaloAccountId    String?
  lastMessageAt    DateTime?
  
  phoneContact PhoneContact @relation(fields: [phoneContactId], references: [id])
  zaloAccount  ZaloAccount? @relation(fields: [zaloAccountId], references: [id])
  messages     ConversationMessage[]
}

model ConversationMessage {
  id             String           @id @default(cuid())
  conversationId String
  direction      MessageDirection
  senderType     SenderType
  senderId       String?
  zaloMessageId  String?
  content        String           @db.Text
  sentAt         DateTime
  
  conversation Conversation @relation(fields: [conversationId], references: [id])
}
enum MessageDirection { INBOUND, OUTBOUND }
enum SenderType { CUSTOMER, CS, SYSTEM }
```

---

## 6. API Endpoints

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/login` | Đăng nhập |
| POST | `/api/auth/logout` | Đăng xuất |
| GET | `/api/auth/me` | User hiện tại |

### Templates
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/templates` | Danh sách mẫu |
| POST | `/api/templates` | Tạo mẫu mới |
| DELETE | `/api/templates/:id` | Xóa mẫu |
| POST | `/api/templates/:id/activate` | Bật active (tắt các mẫu khác) |

### Contacts
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/contacts` | Danh sách SĐT |
| POST | `/api/contacts/import` | Import CSV |
| DELETE | `/api/contacts/:id` | Xóa liên hệ |

### Loop Config
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/loop` | Lấy LoopConfig hiện tại |
| PATCH | `/api/loop` | Cập nhật cấu hình |
| POST | `/api/loop/start` | Gửi thử vòng lặp thủ công (Manual Run) |

### Zalo Accounts
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/zalo-accounts` | Danh sách tài khoản |
| POST | `/api/zalo-accounts` | Thêm tài khoản (cookie) |

### Conversations
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/conversations` | Danh sách hội thoại |
| GET | `/api/conversations/:id` | Chi tiết + messages |

### Reports
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/reports/stats` | Thống kê chung |
| GET | `/api/reports/rounds` | Báo cáo theo đợt gửi |
| GET | `/api/reports/templates` | Tỷ lệ phản hồi theo mẫu |

---

## 7. Worker Design (BullMQ)

### 7.1 Queues

| Queue | Job | Trigger |
|-------|-----|---------|
| `loop` | `check_loop` | Cron mỗi 5 phút |
| `sending` | `process_round` | `loop_check` push khi tạo round mới |
| `sync` | `sync_incoming` | Listener nhận incoming message |
| `health` | `account_health_check` | Cron mỗi 5 phút |

### 7.2 check_loop flow

```
1. Load LoopConfig (isActive = true)
2. Kiểm tra nextRunAt <= Now
3. Nếu đến hạn:
   a. Tạo SendRound mới
   b. Lấy danh sách PhoneContact chưa có SendRecord (hoặc gửi lỗi) trong round này
   c. Push list vào `sending` queue
   d. Cập nhật lastRunAt, nextRunAt
```

### 7.3 process_round flow

```
1. Nhận danh sách contacts từ queue
2. Lặp qua từng contact:
   a. Pick available Zalo account
   b. api.findUser(phone) -> Nếu NotFound/Error -> Đánh dấu Failed
   c. api.sendMessage -> Nếu Success -> Đánh dấu Sent
   d. Cập nhật SendRecord và bộ đếm trong SendRound
   e. Delay 3 giây (tránh Rate Limit)
```

### 7.4 Configs
```env
MIN_DELAY_BETWEEN_MESSAGES=3000      # 3 giây
ENCRYPTION_KEY=<AES-256 key>
```

---

## 8. Frontend Pages

| Route | Page | Role |
|-------|------|------|
| `/` | Dashboard (Cấu hình Loop) | Admin |
| `/templates` | Message Templates | Admin |
| `/contacts` | Phone Contacts | Admin |
| `/zalo-accounts` | Zalo Accounts | Admin |
| `/conversations` | Conversations List (Read-only) | Admin |
| `/reports` | Reports | Admin |

---

## 9. Error Handling

- **Zalo account error:** Tự động rotate sang account khỏe khác nếu account gặp lỗi.
- **Send retry:** Cơ chế delay an toàn để tránh block từ Zalo.
- **Listener disconnect:** Tự reconnect với zca-js.

---

## 10. Phase 1 Scope (Vận Hành Tự Động)

**Làm:**
- Auth + admin role
- Auto-active message templates
- Import SĐT CSV
- Cấu hình Auto Loop (interval days)
- Background worker tự quét và gửi (Loop Check + Process Round)
- Listener nhận tin nhắn (Read-only view)
- Báo cáo cơ bản theo đợt và theo mẫu

**KHÔNG làm (Đã lược bỏ để keep it simple):**
- Quản lý chiến dịch bằng tay (Campaign)
- Luồng phân công CS (CS Inbox)
- Chấm điểm và SLA của nhân viên CS
- Các tính năng quá phức tạp như đánh dấu hội thoại, theo dõi first response time.
