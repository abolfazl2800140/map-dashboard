# راهنمای سیستم تحلیل خودکار اخبار

## نحوه کار سیستم

سیستم تحلیل خودکار اخبار به صورت زیر عمل می‌کند:

### 1. فرآیند Crawling و تحلیل

```
┌─────────────┐
│   Crawler   │
│ (RSS/Web)   │
└──────┬──────┘
       │
       │ همه اخبار یکجا
       ▼
┌─────────────┐
│  Analysis   │
│   Service   │
└──────┬──────┘
       │
       │ نتایج تحلیل
       ▼
┌─────────────┐
│  Database   │
└─────────────┘
```

```
┌─────────────┐
│  Telegram   │
│   Crawler   │
└──────┬──────┘
       │
       │ هر خبر جداگانه
       ▼
┌─────────────┐
│   Batch     │
│  Analyzer   │
└──────┬──────┘
       │
       │ هر 2 دقیقه یا 50 خبر
       ▼
┌─────────────┐
│  Analysis   │
│   Service   │
└──────┬──────┘
       │
       │ نتایج تحلیل
       ▼
┌─────────────┐
│  Database   │
└─────────────┘
```

### 2. سرویس‌های اصلی

#### Analysis Service (`analysisService.ts`)

- ارسال اخبار به API تحلیل: `http://78.39.182.49:8000/analyze`
- دریافت نتایج تحلیل
- ذخیره نتایج در دیتابیس

#### Batch Analyzer (`newsBatchAnalyzer.ts`)

- جمع‌آوری اخبار تلگرام
- تحلیل دسته‌ای هر 2 دقیقه
- یا تحلیل فوری وقتی 50 خبر جمع شد

### 3. فرمت داده‌ها

#### ورودی API تحلیل:

```json
{
  "news": [
    {
      "id": "uuid-123",
      "title": "عنوان خبر",
      "description": "توضیحات کوتاه",
      "content": "محتوای کامل خبر",
      "source": "telegram",
      "channel": "@news_channel",
      "imageUrl": "https://...",
      "sourceUrl": "https://...",
      "publishedAt": "2024-01-01T12:00:00Z"
    }
  ]
}
```

#### خروجی API تحلیل:

```json
{
  "analyzed_news": [
    {
      "id": "uuid-123",
      "sentiment": "negative",
      "topic": "accident",
      "keywords": ["حادثه", "تصادف", "تهران"],
      "location": {
        "lat": 35.6892,
        "lng": 51.389,
        "name": "تهران",
        "city": "تهران",
        "country": "Iran"
      },
      "AlertScore": 0.85,
      "summary": "خلاصه خبر",
      "reasoning": "دلیل تحلیل"
    }
  ]
}
```

### 4. فیلدهای ذخیره شده در دیتابیس

بعد از تحلیل، فیلدهای زیر در جدول `news` آپدیت می‌شوند:

- `sentiment`: احساس خبر (positive, negative, neutral)
- `topic`: موضوع خبر (politics, economy, accident, ...)
- `keywords`: آرایه کلمات کلیدی
- `location_lat`, `location_lng`: مختصات جغرافیایی
- `location_name`, `location_city`, `location_country`: اطلاعات مکانی
- `metadata.analysis`: شامل AlertScore, summary, reasoning

### 5. Endpoints مفید

#### دریافت وضعیت صف تحلیل:

```
GET /api/news/analysis/status
```

پاسخ:

```json
{
  "success": true,
  "data": {
    "queueSize": 15,
    "message": "15 news items waiting for analysis"
  }
}
```

#### تحلیل فوری (نیاز به احراز هویت):

```
POST /api/news/analysis/trigger
Authorization: Bearer <token>
```

### 6. تنظیمات Batch Analyzer

در فایل `newsBatchAnalyzer.ts`:

```typescript
private readonly BATCH_INTERVAL_MS = 2 * 60 * 1000; // 2 دقیقه
private readonly MAX_BATCH_SIZE = 50; // حداکثر 50 خبر
```

می‌توانید این مقادیر را تغییر دهید:

- `BATCH_INTERVAL_MS`: فاصله زمانی بین تحلیل‌ها (میلی‌ثانیه)
- `MAX_BATCH_SIZE`: حداکثر تعداد اخبار قبل از تحلیل فوری

### 7. لاگ‌ها

سیستم لاگ‌های مفیدی تولید می‌کند:

```
[INFO] News batch analyzer started
[INFO] News added to analysis queue (queueSize: 15)
[INFO] Processing news batch (count: 15)
[INFO] Sending news to analysis API (count: 15)
[INFO] Analysis completed successfully (count: 15)
[INFO] Analysis result saved (newsId: xxx)
```

### 8. مدیریت خطاها

- اگر API تحلیل در دسترس نباشد، خطا لاگ می‌شود
- اخبار در صورت خطا دوباره به صف اضافه نمی‌شوند (جلوگیری از loop)
- هر خبر به صورت مستقل ذخیره می‌شود (خطا در یکی، بقیه را متوقف نمی‌کند)

### 9. نکات مهم

1. **Telegram**: اخبار به صف اضافه می‌شوند و دسته‌ای تحلیل می‌شوند
2. **RSS/Web**: اخبار بلافاصله بعد از crawl تحلیل می‌شوند
3. **Timeout**: API تحلیل 60 ثانیه timeout دارد
4. **Graceful Shutdown**: هنگام خاموش شدن سرور، اخبار باقی‌مانده تحلیل می‌شوند

### 10. تست سیستم

برای تست سیستم:

1. یک منبع RSS یا Web اضافه کنید
2. Crawl را شروع کنید
3. لاگ‌ها را بررسی کنید
4. وضعیت صف را چک کنید: `GET /api/news/analysis/status`
5. اخبار را در دیتابیس بررسی کنید (فیلدهای sentiment, topic, keywords)

## مثال استفاده

```bash
# دریافت وضعیت صف
curl http://localhost:3000/api/news/analysis/status

# تحلیل فوری (با توکن)
curl -X POST http://localhost:3000/api/news/analysis/trigger \
  -H "Authorization: Bearer YOUR_TOKEN"

# دریافت اخبار تحلیل شده
curl "http://localhost:3000/api/news?limit=10"
```
