# Zalo Customer Service Automation (Zalo-CS)

Hệ thống quản lý và tự động hóa chăm sóc khách hàng qua Zalo, hỗ trợ theo dõi tin nhắn thời gian thực và thực hiện các chiến dịch gửi tin lặp lại (Loop System).

## 🚀 Tính năng chính

- **Tracking tin nhắn thời gian thực:** Tự động bắt và lưu lịch sử chat (cả tin nhắn đến và tin nhắn đi từ app Zalo điện thoại - nhờ cấu hình `selfListen`).
- **Quản lý đa tài khoản:** Đăng nhập và quản lý nhiều tài khoản Zalo cùng lúc qua Cookie/IMEI.
- **Hệ thống Loop (Lặp lại):** Tự động gửi tin nhắn chăm sóc khách hàng theo chu kỳ (ví dụ: mỗi 7 ngày gửi một mẫu tin nhắn mới).
- **Quản lý danh bạ thông minh:** Tự động tạo contact khi có người lạ nhắn tin, gộp danh bạ theo số điện thoại hoặc Zalo ID.
- **Dashboard trực quan:** Thống kê hiệu quả gửi tin, sức khỏe tài khoản và biểu đồ tăng trưởng.
- **Worker chạy ngầm:** Hệ thống xử lý hàng đợi (Queue) bằng BullMQ & Redis, đảm bảo hiệu năng và độ ổn định.

## 🛠 Tech Stack

- **Frontend:** Next.js 15 (App Router), Tailwind CSS, Shadcn/UI, Lucide Icons.
- **Backend:** Next.js API Routes, BullMQ (Queue System).
- **Database:** PostgreSQL with Prisma ORM.
- **Cache/Queue:** Redis.
- **Zalo Integration:** `zca-js` (Zalo Client Adapter).
- **I18n:** `next-intl` (Hỗ trợ Tiếng Việt & Tiếng Anh).

## 📦 Cài đặt Local
### 1. Yêu cầu hệ thống
- Node.js 20+
- Docker & Docker Compose
- Git

### 2. Các bước cài đặt

```bash
# Clone project
git clone https://github.com/hkien2310/zalo.git
cd zalo

# Cài đặt dependencies
npm install

# Khởi động infrastructure (Redis)
docker-compose up -d

# Cấu hình môi trường
cp .env.example .env
```
# Chỉnh sửa .env với thông tin DATABASE_URL và REDIS_URL của bạn
```

### 3. Khởi tạo Database

```bash
# Push schema lên database
npx prisma db push

# (Tùy chọn) Seed dữ liệu mẫu
npx prisma db seed
```

### 4. Chạy ứng dụng

Mở 2 terminal song song:

**Terminal 1: Chạy Web Server**
```bash
npm run dev
```
Truy cập tại: [http://localhost:3005](http://localhost:3005)

**Terminal 2: Chạy Background Worker**
```bash
npm run worker
```

## 📝 Lưu ý quan trọng (RTK Optimization)

Dự án này sử dụng `rtk` (Rust Token Killer) để tối ưu hóa token khi làm việc với AI. 
- Các lệnh `npm run dev` và `npm run worker` đã được cấu hình loại trừ (`exclude_commands`) để có thể chạy nền ổn định.
- Nếu gặp lỗi khi chạy lệnh terminal qua AI, hãy sử dụng `rtk run "<command>"` để ép chạy native.

## 🤝 Đóng góp

Mọi đóng góp (Pull Request, Issue) đều được chào đón để hoàn thiện hệ thống hơn.

---
Built with ❤️ for better customer service.
