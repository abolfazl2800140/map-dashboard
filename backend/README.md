# News Intelligence Dashboard - Backend

سیستم هوشمند نظارت و تحلیل اخبار با قابلیت‌های پیشرفته Real-time، تحلیل Sentiment، و هشدارهای امنیتی.

## 🚀 ویژگی‌های اصلی

- **Real-time News Monitoring**: پایش لحظه‌ای اخبار از منابع مختلف
- **Telegram Crawling**: دریافت خودکار اخبار از کانال‌های تلگرام
- **Sentiment Analysis**: تحلیل احساسات اخبار (مثبت، منفی، خنثی)
- **Geographic Mapping**: نمایش اخبار روی نقشه با PostGIS
- **Smart Alerts**: سیستم هشدارهای هوشمند با 4 سطح بحرانی
- **Rules Engine**: قوانین قابل تنظیم برای پایش اخبار
- **AI Chatbot**: چت‌بات هوشمند با 3 حالت مختلف
- **News Verification**: صحت‌سنجی اخبار با 6 مرحله تحلیل
- **Advanced Reports**: گزارش‌گیری پیشرفته و آمار

## 🛠️ Stack تکنولوژی

- **Runtime**: Node.js + TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL + PostGIS
- **Real-time**: Socket.io
- **Authentication**: JWT
- **Crawling**: Telegram Bot API
- **AI/ML**: Sentiment Analysis
- **Logging**: Winston
- **Cron Jobs**: node-cron

## 📋 پیش‌نیازها

- Node.js 18+
- PostgreSQL 14+ with PostGIS extension
- Telegram Bot Token (اختیاری)

## 🔧 نصب و راه‌اندازی

### 1. کلون پروژه

```bash
git clone <repository-url>
cd backend
```

### 2. نصب Dependencies

```bash
npm install
```

### 3. تنظیم Environment Variables

```bash
cp .env.example .env
# ویرایش فایل .env و تنظیم متغیرها
```

### 4. راه‌اندازی دیتابیس

```bash
# ایجاد دیتابیس PostgreSQL
createdb news_intelligence

# اجرای Migration
npm run db:migrate

# اجرای Seed (اختیاری)
npm run db:seed
```

### 5. اجرای سرور

```bash
# Development
npm run dev

# Production
npm run build
npm start
```

## 🗄️ ساختار دیتابیس

### جداول اصلی:

- `users` - کاربران سیستم
- `news` - اخبار با اطلاعات جغرافیایی
- `rules` - قوانین پایش
- `alerts` - هشدارهای امنیتی
- `chat_sessions` & `chat_messages` - چت‌بات
- `news_verifications` - صحت‌سنجی اخبار
- `crawl_sources` - منابع Crawling

### ویژگی‌های PostGIS:

- `location_point` - نقاط جغرافیایی اخبار
- `location_filter` - فیلترهای جغرافیایی قوانین
- Spatial indexing برای جستجوهای سریع

## 🔌 API Endpoints

### Authentication

- `POST /api/auth/register` - ثبت‌نام
- `POST /api/auth/login` - ورود
- `GET /api/auth/profile` - پروفایل کاربر

### News

- `GET /api/news` - دریافت اخبار با فیلتر
- `GET /api/news/:id` - دریافت خبر خاص
- `GET /api/news/geo/bounds` - اخبار در محدوده جغرافیایی
- `POST /api/news/analyze-sentiment` - تحلیل احساسات

### Rules

- `GET /api/rules` - دریافت قوانین
- `POST /api/rules` - ایجاد قانون جدید
- `POST /api/rules/:id/test` - تست قانون

### Alerts

- `GET /api/alerts` - دریافت هشدارها
- `POST /api/alerts` - ایجاد هشدار
- `POST /api/alerts/:id/acknowledge` - تأیید هشدار

### Chat

- `GET /api/chat/sessions` - جلسات چت
- `POST /api/chat/sessions` - ایجاد جلسه جدید
- `POST /api/chat/sessions/:id/messages` - ارسال پیام

### Verification

- `GET /api/verification` - صحت‌سنجی‌ها
- `POST /api/verification` - شروع صحت‌سنجی جدید

### Crawling (Admin)

- `GET /api/crawl/sources` - منابع crawling
- `POST /api/crawl/start` - شروع crawling
- `POST /api/crawl/stop` - توقف crawling

### Reports

- `GET /api/reports/dashboard` - داشبورد
- `GET /api/reports/sentiment` - گزارش احساسات
- `GET /api/reports/geographic` - گزارش جغرافیایی

## 🤖 Telegram Crawling

### راه‌اندازی:

1. ایجاد Bot در BotFather
2. دریافت Token و تنظیم در `.env`
3. اضافه کردن منابع در `/api/crawl/sources`
4. شروع crawling از `/api/crawl/start`

### ویژگی‌های Crawler:

- پردازش متن و تصاویر
- استخراج خودکار موقعیت جغرافیایی
- تحلیل احساسات Real-time
- دسته‌بندی خودکار موضوعات
- محاسبه امتیاز Engagement

## 🔄 Real-time Features

### Socket.io Events:

- `news:new` - خبر جدید
- `news:updated` - به‌روزرسانی خبر
- `alert:new` - هشدار جدید
- `chat:message` - پیام چت
- `verification:update` - به‌روزرسانی صحت‌سنجی

### اتصال Client:

```javascript
const socket = io("http://localhost:3001", {
  auth: { token: "your-jwt-token" },
});

socket.on("news:new", (news) => {
  console.log("New news:", news);
});
```

## 🧠 AI و Machine Learning

### Sentiment Analysis:

- استفاده از کتابخانه `sentiment`
- پشتیبانی از متن فارسی و انگلیسی
- امتیازدهی اعتماد (Confidence Score)

### Topic Classification:

- دسته‌بندی بر اساس کلمات کلیدی
- 9 دسته اصلی: سیاسی، اقتصادی، ورزشی، تکنولوژی، بهداشت، محیط زیست، فرهنگ، حادثه، اجتماعی

## 📊 Monitoring و Logging

### Winston Logger:

- سطوح مختلف Log (error, warn, info, debug)
- ذخیره در فایل و Console
- Rotation خودکار فایل‌ها

### Health Check:

```bash
curl http://localhost:3001/health
```

## 🔒 امنیت

### Authentication:

- JWT Token با Expiration
- Password Hashing با bcrypt
- Role-based Access Control

### Rate Limiting:

- محدودیت 100 درخواست در دقیقه
- IP-based Tracking

### Security Headers:

- Helmet.js برای Headers امنیتی
- CORS Configuration

## 🚀 Production Deployment

### Environment Variables:

```env
NODE_ENV=production
DATABASE_URL=postgresql://...
JWT_SECRET=strong-secret-key
TELEGRAM_BOT_TOKEN=your-bot-token
```

### PM2 Configuration:

```json
{
  "name": "news-backend",
  "script": "dist/server.js",
  "instances": "max",
  "exec_mode": "cluster",
  "env": {
    "NODE_ENV": "production"
  }
}
```

## 🧪 Testing

```bash
# Unit Tests
npm test

# Integration Tests
npm run test:integration

# Coverage
npm run test:coverage
```

## 📈 Performance

### Database Optimization:

- Spatial Indexes برای PostGIS
- Connection Pooling
- Query Optimization

### Caching:

- In-memory Caching برای داده‌های پرتکرار
- Redis برای Session Management (اختیاری)

## 🤝 مشارکت

1. Fork کردن پروژه
2. ایجاد Feature Branch
3. Commit تغییرات
4. Push به Branch
5. ایجاد Pull Request

## 📝 License

این پروژه تحت لیسانس MIT منتشر شده است.

## 🆘 پشتیبانی

برای گزارش مشکلات یا درخواست ویژگی جدید، لطفاً Issue ایجاد کنید.

---

**نکته**: این پروژه در حال توسعه است و ممکن است تغییرات بیشتری اعمال شود.
