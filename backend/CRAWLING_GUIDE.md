# راهنمای استفاده از سیستم Crawling

## معرفی

سیستم crawling به شما امکان می‌دهد که به صورت خودکار از منابع مختلف خبری (سایت‌ها، RSS Feed ها، و کانال‌های تلگرام) اخبار جمع‌آوری کنید.

## انواع منابع پشتیبانی شده

### 1. RSS Feed

بهترین روش برای crawling از سایت‌های خبری که RSS Feed دارند.

**مثال‌های RSS Feed:**

- ایرنا: `https://www.irna.ir/rss`
- فارس: `https://www.farsnews.ir/rss`
- تسنیم: `https://www.tasnimnews.com/fa/rss/feed/0/8/0/...`
- رویترز: `https://www.reuters.com/rssfeed/worldNews`

**مزایا:**

- ساختار استاندارد و قابل اعتماد
- شامل metadata کامل (تاریخ، نویسنده، دسته‌بندی)
- سرعت بالا و کارایی خوب

### 2. Website Crawling

برای سایت‌هایی که RSS Feed ندارند.

**مثال:**

- BBC فارسی: `https://www.bbc.com/persian`

**نکات:**

- ممکن است نیاز به تنظیمات اضافی داشته باشد
- کندتر از RSS است
- ممکن است با تغییر ساختار سایت نیاز به بروزرسانی داشته باشد

### 3. Telegram

برای کانال‌های تلگرام (نیاز به Bot Token دارد).

**پیش‌نیاز:**

1. یک Bot در تلگرام بسازید (@BotFather)
2. Token را در `.env` قرار دهید
3. Bot را به کانال‌های مورد نظر اضافه کنید

## نصب و راه‌اندازی

### 1. نصب Dependencies

```bash
cd backend
npm install
```

### 2. تنظیم دیتابیس

اطمینان حاصل کنید که جدول `crawl_sources` در دیتابیس شما وجود دارد:

```bash
npm run db:migrate
```

### 3. اضافه کردن منابع نمونه

```bash
node test-crawl.js
```

این اسکریپت چند منبع خبری نمونه به دیتابیس اضافه می‌کند.

## استفاده از API

### دریافت لیست منابع

```http
GET /api/crawl/sources
Authorization: Bearer <token>
```

### افزودن منبع جدید

```http
POST /api/crawl/sources
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "ایرنا",
  "type": "rss",
  "url": "https://www.irna.ir/rss",
  "isActive": true,
  "crawlIntervalMinutes": 15
}
```

### شروع Crawling خودکار

```http
POST /api/crawl/start
Authorization: Bearer <token>
```

### توقف Crawling

```http
POST /api/crawl/stop
Authorization: Bearer <token>
```

### Crawl دستی

```http
POST /api/crawl/trigger
Authorization: Bearer <token>
Content-Type: application/json

{
  "sourceId": "uuid-of-source" // اختیاری - اگر نباشد همه منابع crawl می‌شوند
}
```

### دریافت وضعیت

```http
GET /api/crawl/status
Authorization: Bearer <token>
```

## استفاده از رابط کاربری

1. وارد پنل ادمین شوید
2. به صفحه "منابع خبری" بروید
3. روی "افزودن منبع" کلیک کنید
4. اطلاعات منبع را وارد کنید:
   - نام منبع
   - نوع (RSS / Website / Telegram)
   - URL یا شناسه کانال
   - بازه زمانی crawling (دقیقه)
5. روی "شروع Crawling" کلیک کنید

## تنظیمات پیشرفته

### تغییر بازه زمانی

بازه زمانی پیش‌فرض 15 دقیقه است. می‌توانید برای هر منبع این مقدار را تغییر دهید:

```javascript
{
  "crawlIntervalMinutes": 30 // هر 30 دقیقه
}
```

### غیرفعال کردن موقت

بدون حذف منبع، می‌توانید آن را غیرفعال کنید:

```javascript
{
  "isActive": false
}
```

### Metadata سفارشی

می‌توانید اطلاعات اضافی برای هر منبع ذخیره کنید:

```javascript
{
  "metadata": {
    "category": "politics",
    "priority": "high",
    "notes": "منبع رسمی دولتی"
  }
}
```

## عیب‌یابی

### خطای "Failed to crawl"

1. بررسی کنید URL صحیح است
2. بررسی کنید سایت در دسترس است
3. لاگ‌ها را بررسی کنید: `backend/logs/`

### اخبار تکراری

سیستم به صورت خودکار از ذخیره اخبار تکراری جلوگیری می‌کند با استفاده از `originalId`.

### کندی Crawling

- بازه زمانی را افزایش دهید
- تعداد منابع فعال را کاهش دهید
- از RSS به جای Website استفاده کنید

## بهترین روش‌ها

1. **استفاده از RSS**: همیشه اگر امکان دارد از RSS استفاده کنید
2. **بازه زمانی مناسب**: برای منابع پربازدید 5-10 دقیقه، برای بقیه 15-30 دقیقه
3. **نظارت منظم**: وضعیت crawling را به صورت منظم بررسی کنید
4. **تست قبل از فعال‌سازی**: قبل از فعال کردن crawling خودکار، یک crawl دستی انجام دهید

## منابع خبری پیشنهادی ایران

### داخلی

- ایرنا: `https://www.irna.ir/rss`
- فارس: `https://www.farsnews.ir/rss`
- تسنیم: `https://www.tasnimnews.com/fa/rss/...`
- مهر: `https://www.mehrnews.com/rss`
- ایسنا: `https://www.isna.ir/rss`

### خارجی فارسی

- BBC فارسی: `https://www.bbc.com/persian` (Website)
- VOA فارسی: `https://ir.voanews.com/api/zggpqmepi` (RSS)
- DW فارسی: `https://rss.dw.com/rdf/rss-fa-all` (RSS)

### بین‌المللی

- Reuters: `https://www.reuters.com/rssfeed/worldNews`
- AP News: `https://rsshub.app/apnews/topics/apf-topnews`

## پشتیبانی

برای مشکلات و سوالات:

- لاگ‌ها: `backend/logs/`
- Issues: GitHub Repository
- Email: support@example.com
