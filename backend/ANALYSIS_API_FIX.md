# Analysis API Error Fix - خطای 500 در تحلیل اخبار

## مشکل (Problem)

هنگام crawl کردن اخبار از منابع RSS (مهر و ایرنا)، API تحلیل با خطای 500 مواجه می‌شد و اخبار ذخیره نمی‌شدند.

```
Failed to analyze news batch - news will not be saved
{"feedUrl":"https://www.irna.ir/rss","count":16,"error":"Request failed with status code 500"}
```

## علت (Root Cause)

1. **حجم بالای داده**: ارسال 15-22 خبر به صورت یکجا (حدود 26KB payload)
2. **محدودیت API**: API تحلیل قادر به پردازش batch های بزرگ نبود
3. **عدم مدیریت خطا**: در صورت خطا، تمام اخبار از دست می‌رفتند

## راه‌حل (Solution)

### 1. Batching Strategy - تقسیم به دسته‌های کوچک

اخبار را به batch های 3 تایی تقسیم می‌کنیم:

```typescript
const BATCH_SIZE = 3; // کاهش از 5 به 3
const batches: any[][] = [];

for (let i = 0; i < newsDataList.length; i += BATCH_SIZE) {
  batches.push(newsDataList.slice(i, i + BATCH_SIZE));
}
```

### 2. Retry Logic - تلاش مجدد

در صورت خطای 500، تا 2 بار دوباره تلاش می‌کنیم:

```typescript
const MAX_RETRIES = 2;
for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
  try {
    // ارسال به API
  } catch (error) {
    if (statusCode === 500 && attempt < MAX_RETRIES) {
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
      continue;
    }
  }
}
```

### 3. Timeout افزایش

Timeout را از 60 ثانیه به 120 ثانیه افزایش دادیم:

```typescript
timeout: 120000, // 2 minutes
```

### 4. Delay بین Batch ها

2 ثانیه بین هر batch صبر می‌کنیم تا API فشار نیاید:

```typescript
if (batchIndex < batches.length - 1) {
  await new Promise((resolve) => setTimeout(resolve, 2000));
}
```

### 5. Graceful Degradation

اگر یک batch خطا داد، batch های بعدی همچنان پردازش می‌شوند:

```typescript
catch (error) {
  logger.error(`Failed to analyze batch ${batchIndex + 1}`);
  // مقادیر پیش‌فرض برای این batch
  for (let i = 0; i < batch.length; i++) {
    allAnalysisResults.push({
      id: sanitizedId,
      sentiment: "neutral",
      topic: "social",
      keywords: [],
      // ...
    });
  }
}
```

## نتیجه (Results)

✅ اخبار به صورت batch های کوچک پردازش می‌شوند
✅ در صورت خطا، batch های بعدی همچنان کار می‌کنند
✅ Retry logic برای خطاهای موقت
✅ Timeout کافی برای پردازش
✅ فشار کمتر روی API

## تست (Testing)

برای تست تغییرات:

```bash
# تست ساده API
node test-analysis-api.js

# تست batching
node test-batching.js
```

## پارامترهای قابل تنظیم

در `analysisService.ts`:

- `BATCH_SIZE`: تعداد اخبار در هر batch (فعلاً 3)
- `MAX_RETRIES`: تعداد تلاش مجدد (فعلاً 2)
- `timeout`: حداکثر زمان انتظار (فعلاً 120 ثانیه)
- `delay`: تاخیر بین batch ها (فعلاً 2 ثانیه)

## توصیه‌ها (Recommendations)

1. **مانیتورینگ**: لاگ‌ها را بررسی کنید تا ببینید چند batch موفق/ناموفق هستند
2. **تنظیم BATCH_SIZE**: اگر API بهتر شد، می‌توانید به 5 یا 7 افزایش دهید
3. **بهینه‌سازی API**: اگر ممکن است، API تحلیل را بهینه کنید
4. **Caching**: برای اخبار تکراری، از cache استفاده کنید

## لاگ‌های مفید

```
Split into X batches of max 3 items
Processing batch 1/X
Batch 1 analyzed successfully
Analysis API call failed (attempt 1/2)
Waiting 2000ms before retry...
```
