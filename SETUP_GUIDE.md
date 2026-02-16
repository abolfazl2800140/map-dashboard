# 🚀 راهنمای راه‌اندازی سیستم دیده‌بان خبری

## 📋 خلاصه پروژه

سیستم هوشمند نظارت و تحلیل اخبار با قابلیت‌های:

- **نمایش نقشه‌ای اخبار** با clustering و heatmap
- **سیستم قوانین** برای پایش اخبار مرتبط
- **هشدارهای خبری** با 4 سطح بحرانی
- **چت‌بات هوشمند** با 3 حالت مختلف
- **صحت‌سنجی اخبار** با 6 مرحله تحلیل
- **Crawling** از منابع تلگرام
- **Real-time updates** با Socket.io

## 🛠️ Stack تکنولوژی

### Frontend (آماده)

- React + TypeScript + Vite
- Leaflet برای نقشه
- Socket.io Client

### Backend (جدید ساخته شده)

- Node.js + Express + TypeScript
- PostgreSQL + PostGIS
- Socket.io
- Telegram Bot API
- JWT Authentication

## 📦 راه‌اندازی سریع

### گزینه 1: Docker (توصیه شده)

```bash
cd backend
docker-compose up -d
```

### گزینه 2: راه‌اندازی دستی

#### 1. نصب پیش‌نیازها

- Node.js 18+
- PostgreSQL 14+ with PostGIS
- Git

#### 2. راه‌اندازی Backend

```bash
cd backend

# نصب dependencies
npm install

# کپی و تنظیم environment variables
cp .env.example .env
# ویرایش .env با تنظیمات دیتابیس

# ساخت و اجرای migration
npm run build
npm run db:migrate
npm run db:seed  # اختیاری - داده‌های نمونه

# اجرای سرور
npm run dev
```

#### 3. راه‌اندازی Frontend

```bash
# در ترمینال جدید
npm install
npm run dev
```

#### 4. راه‌اندازی Proxy (اختیاری)

```bash
# در ترمینال جدید
node proxy-server.js
```

## 🔧 تنظیمات Environment Variables

### Backend (.env)

```env
# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/news_intelligence
DB_HOST=localhost
DB_PORT=5432
DB_NAME=news_intelligence
DB_USER=postgres
DB_PASSWORD=password

# Server
PORT=3001
NODE_ENV=development
JWT_SECRET=your-super-secret-jwt-key-here
CORS_ORIGIN=http://localhost:5173

# Telegram Bot (اختیاری)
TELEGRAM_BOT_TOKEN=your-telegram-bot-token

# Logging
LOG_LEVEL=info
```

## 🗄️ دیتابیس

### PostgreSQL Setup

```sql
-- ایجاد دیتابیس
CREATE DATABASE news_intelligence;

-- فعال‌سازی PostGIS
\c news_intelligence;
CREATE EXTENSION IF NOT EXISTS postgis;
```

### Migration و Seeding

```bash
# اجرای migration
npm run db:migrate

# اضافه کردن داده‌های نمونه
npm run db:seed
```

## 🔐 کاربران پیش‌فرض

بعد از seed کردن دیتابیس:

**Admin:**

- Email: `admin@example.com`
- Password: `admin123`

**User:**

- Email: `user@example.com`
- Password: `user123`

## 🌐 آدرس‌های سرویس

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001
- **Proxy Server**: http://localhost:3002
- **Health Check**: http://localhost:3001/health

## 📡 API Endpoints اصلی

### Authentication

- `POST /api/auth/login` - ورود
- `POST /api/auth/register` - ثبت‌نام
- `GET /api/auth/profile` - پروفایل

### News

- `GET /api/news` - دریافت اخبار
- `GET /api/news/geo/bounds` - اخبار در محدوده
- `POST /api/news/analyze-sentiment` - تحلیل احساسات

### Rules & Alerts

- `GET /api/rules` - قوانین پایش
- `GET /api/alerts` - هشدارها
- `POST /api/alerts/:id/acknowledge` - تأیید هشدار

### Chat & Verification

- `GET /api/chat/sessions` - جلسات چت
- `POST /api/verification` - شروع صحت‌سنجی

### Reports

- `GET /api/reports/dashboard` - داشبورد
- `GET /api/reports/sentiment` - گزارش احساسات

## 🤖 راه‌اندازی Telegram Bot

### 1. ایجاد Bot

1. پیام به @BotFather در تلگرام
2. `/newbot` و انتخاب نام
3. دریافت Token

### 2. تنظیم در Backend

```env
TELEGRAM_BOT_TOKEN=your-bot-token-here
```

### 3. اضافه کردن منابع

از پنل Admin در `/api/crawl/sources`

## 🔄 Real-time Features

### Socket.io Connection

```javascript
import io from "socket.io-client";

const socket = io("http://localhost:3001", {
  auth: { token: "your-jwt-token" },
});

// دریافت اخبار جدید
socket.on("news:new", (news) => {
  console.log("خبر جدید:", news);
});

// دریافت هشدارها
socket.on("alert:new", (alert) => {
  console.log("هشدار جدید:", alert);
});
```

## 🐛 عیب‌یابی

### مشکلات رایج

#### 1. خطای اتصال دیتابیس

```bash
# بررسی وضعیت PostgreSQL
pg_isready

# راه‌اندازی PostgreSQL
sudo systemctl start postgresql
```

#### 2. خطای CORS

- بررسی `CORS_ORIGIN` در `.env`
- اطمینان از اجرای proxy server

#### 3. خطای Port در استفاده

```bash
# پیدا کردن process روی port 3001
lsof -i :3001

# کشتن process
kill -9 <PID>
```

#### 4. خطای Migration

```bash
# پاک کردن و اجرای مجدد
npm run db:migrate
```

## 📊 نظارت و Logging

### Log Files

- `logs/app.log` - لاگ‌های عمومی
- `logs/error.log` - لاگ‌های خطا

### Health Check

```bash
curl http://localhost:3001/health
```

### Database Status

```bash
curl http://localhost:3001/api/crawl/status
```

## 🚀 Production Deployment

### 1. Environment Variables

```env
NODE_ENV=production
DATABASE_URL=postgresql://...
JWT_SECRET=strong-random-secret
```

### 2. Process Manager

```bash
# PM2
npm install -g pm2
pm2 start dist/server.js --name news-backend

# Docker
docker-compose -f docker-compose.prod.yml up -d
```

### 3. Nginx Reverse Proxy

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location / {
        proxy_pass http://localhost:5173;
    }
}
```

## 📚 مستندات بیشتر

- [Backend README](backend/README.md)
- [API Documentation](backend/docs/api.md)
- [Database Schema](backend/src/database/schema.sql)

## 🤝 مشارکت

1. Fork پروژه
2. ایجاد Feature Branch
3. Commit تغییرات
4. Push و ایجاد Pull Request

## 📞 پشتیبانی

برای مشکلات فنی یا سوالات، Issue ایجاد کنید.

---

**موفق باشید! 🎉**
