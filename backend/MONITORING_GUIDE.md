# راهنمای مانیتورینگ سیستم تحلیل اخبار

## چک کردن وضعیت API

### 1. تست ساده اتصال

```bash
node test-analysis-api.js
```

خروجی موفق:

```
✅ SUCCESS!
⏱️  Duration: 3413ms
📊 Status: 200
```

### 2. تست Batching

```bash
node test-batching.js
```

خروجی موفق:

```
✨ All news items were successfully analyzed!
```

## بررسی لاگ‌ها

### لاگ‌های مهم برای مانیتورینگ

#### ✅ موفقیت‌آمیز

```
[info]: Split into 5 batches of max 3 items
[info]: Processing batch 1/5
[info]: Batch 1 analyzed successfully {"analyzedCount":3}
[info]: News data analysis completed {"totalNews":15,"analyzedNews":15}
```

#### ⚠️ هشدار (Retry)

```
[warn]: Analysis API call failed (attempt 1/2) {"statusCode":500}
[info]: Waiting 2000ms before retry...
[info]: Analysis completed successfully {"attempt":2}
```

#### ❌ خطا

```
[error]: Failed to analyze batch 1 {"error":"Request failed with status code 500"}
[error]: Analysis API call failed after all retries {"attempts":2}
```

## معیارهای عملکرد (Performance Metrics)

### زمان پردازش

- **هر batch (3 خبر)**: 15-25 ثانیه
- **15 خبر (5 batch)**: حدود 2-3 دقیقه
- **با retry**: ممکن است تا 5 دقیقه طول بکشد

### نرخ موفقیت

مطلوب: بیش از 90% batch ها موفق باشند

```bash
# شمارش batch های موفق در لاگ
grep "Batch.*analyzed successfully" logs/app*.log | wc -l

# شمارش batch های ناموفق
grep "Failed to analyze batch" logs/app*.log | wc -l
```

## عیب‌یابی (Troubleshooting)

### مشکل: همه batch ها fail می‌شوند

**علت احتمالی**: API در دسترس نیست

**راه‌حل**:

```bash
# تست اتصال
node simple-api-test.js

# بررسی وضعیت API
curl http://78.39.182.49:8000/docs
```

### مشکل: Timeout زیاد

**علت احتمالی**: API کند است یا batch size زیاد است

**راه‌حل**:

1. کاهش `BATCH_SIZE` از 3 به 2
2. افزایش `timeout` از 120s به 180s

### مشکل: خطای 500 مکرر

**علت احتمالی**:

- داده‌های خبر مشکل دارند
- API overload است

**راه‌حل**:

1. افزایش `delay` بین batch ها از 2s به 5s
2. بررسی لاگ API برای جزئیات خطا
3. کاهش `BATCH_SIZE`

## دستورات مفید

### مشاهده لاگ‌های زنده

```bash
# Windows PowerShell
Get-Content logs/app7.log -Wait -Tail 50

# یا
tail -f logs/app7.log
```

### فیلتر کردن لاگ‌های تحلیل

```bash
# فقط لاگ‌های مربوط به analysis
grep "analysis" logs/app7.log

# فقط خطاها
grep "error" logs/app7.log | grep "analysis"

# آمار batch ها
grep "Processing batch" logs/app7.log | tail -20
```

### بررسی آخرین crawl

```bash
# آخرین crawl های انجام شده
grep "Crawl completed" logs/app7.log | tail -5

# تعداد اخبار crawl شده
grep "crawledCount" logs/app7.log | tail -10
```

## تنظیمات بهینه

### برای API سریع (< 10s per batch)

```typescript
BATCH_SIZE = 5;
MAX_RETRIES = 2;
timeout = 60000;
delay = 1000;
```

### برای API متوسط (10-20s per batch)

```typescript
BATCH_SIZE = 3; // فعلی
MAX_RETRIES = 2;
timeout = 120000;
delay = 2000;
```

### برای API کند (> 20s per batch)

```typescript
BATCH_SIZE = 2;
MAX_RETRIES = 3;
timeout = 180000;
delay = 3000;
```

## هشدارها

🚨 **اگر بیش از 50% batch ها fail می‌شوند**: API مشکل دارد، crawling را متوقف کنید

⚠️ **اگر زمان پردازش بیش از 5 دقیقه است**: BATCH_SIZE را کاهش دهید

✅ **اگر همه چیز سبز است**: می‌توانید BATCH_SIZE را افزایش دهید
