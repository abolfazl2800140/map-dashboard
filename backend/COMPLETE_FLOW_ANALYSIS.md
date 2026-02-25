# تحلیل کامل فرایند Crawl و Analysis

## وضعیت فعلی سیستم

### سرویس‌های در حال اجرا

- ✅ Redis 8.6.1 (Docker) - پورت 6379
- ✅ API Server - پورت 3001
- ✅ Worker - concurrency 5
- ✅ PostgreSQL Database
- ✅ Frontend - پورت 5173

### آمار دیتابیس

- **کل اخبار**: 60 خبر
- **Analyzed**: 2 خبر
- **Failed**: 8 خبر (به دلیل Circuit Breaker)
- **Pending**: 50 خبر

---

## فرایند کامل (Step by Step)

### مرحله 1: Crawling (جمع‌آوری اخبار)

**چه اتفاقی می‌افتد:**

1. سرویس `CrawlService` هر 15 دقیقه یکبار اجرا می‌شود (auto-start)
2. منابع فعال از جدول `crawl_sources` خوانده می‌شوند
3. برای هر منبع RSS:
   - Feed XML دانلود می‌شود
   - Parse می‌شود
   - هر خبر به دیتابیس اضافه می‌شود

**کد مربوطه:**

- `src/services/crawlService.ts` → `crawlAllSources()`
- `src/services/rssCrawler.ts` → `crawl()`

**خروجی:**

```sql
INSERT INTO news (
  original_id, source, title, description, url,
  published_at, status, created_at, updated_at
) VALUES (..., 'pending', NOW(), NOW())
```

**لاگ نمونه:**

```
[info]: Starting RSS crawl {"feedUrl":"https://www.mehrnews.com/rss"}
[info]: Created raw news from RSS feed {"newsId":"ca29b27f-...", "status":"pending"}
[info]: RSS crawl completed {"totalItems":30, "savedCount":30}
```

---

### مرحله 2: Queueing (اضافه کردن به صف)

**چه اتفاقی می‌افتد:**

1. بلافاصله بعد از ذخیره خبر در دیتابیس
2. خبر به Redis Queue (BullMQ) اضافه می‌شود
3. Job با تنظیمات زیر ساخته می‌شود:
   - **Retry**: 3 بار
   - **Backoff**: Exponential (2s, 4s, 8s)
   - **Priority**: Normal

**کد مربوطه:**

- `src/services/rssCrawler.ts` → بعد از `newsService.createNews()`
- `src/queue/analysis.queue.ts` → `addNewsToQueue()`

**Redis Structure:**

```
Queue: analysisQueue
Job ID: analysis-{newsId}
Data: { newsId: "uuid" }
Status: waiting → active → completed/failed
```

**لاگ نمونه:**

```
[info]: Job added to analysis queue {"newsId":"ca29b27f-..."}
[info]: News added to analysis queue {"newsId":"ca29b27f-..."}
```

---

### مرحله 3: Worker Processing (پردازش توسط Worker)

**چه اتفاقی می‌افتد:**

1. Worker (process جداگانه) job ها را از queue می‌خواند
2. **Concurrency**: 5 job همزمان
3. برای هر job:
   - Status check با `FOR UPDATE SKIP LOCKED` (جلوگیری از race condition)
   - اگر status != 'pending' → skip
   - اگر status == 'pending' → ادامه پردازش

**کد مربوطه:**

- `src/queue/analysis.worker.ts` → `processJob()`
- `src/worker.ts` → Bootstrap worker

**Race Condition Protection:**

```sql
SELECT status FROM news
WHERE id = $1
FOR UPDATE SKIP LOCKED
```

**لاگ نمونه:**

```
[info]: Job active {"jobId":"analysis-ca29b27f-...", "newsId":"ca29b27f-..."}
[info]: Job start {"jobId":"analysis-ca29b27f-...", "attempt":1}
```

---

### مرحله 4: Analysis API Call (تحلیل خبر)

**چه اتفاقی می‌افتد:**

1. Worker سرویس `analysisService.analyzeNewsById()` را صدا می‌زند
2. خبر از دیتابیس خوانده می‌شود
3. درخواست به Analysis API خارجی ارسال می‌شود:
   - **URL**: `http://78.39.182.49:8000/analyze`
   - **Timeout**: 15 ثانیه
   - **Retry**: 3 بار با exponential backoff
   - **Circuit Breaker**: timeout 20s, error threshold 50%

**کد مربوطه:**

- `src/services/analysisService.ts` → `analyzeNewsById()`
- Circuit Breaker با کتابخانه `opossum`

**Request Format:**

```json
POST /analyze
{
  "text": "عنوان خبر + توضیحات",
  "language": "fa"
}
```

**Response Format:**

```json
{
  "sentiment": "positive/negative/neutral",
  "keywords": ["کلمه1", "کلمه2"],
  "category": "سیاسی/اقتصادی/...",
  "location": { "lat": 35.6892, "lng": 51.389 }
}
```

---

### مرحله 5: Transaction Safety (ذخیره نتیجه)

**چه اتفاقی می‌افتد:**

1. **Transaction شروع می‌شود** (CRITICAL)
2. Status به 'processing' تغییر می‌کند
3. نتیجه API در دیتابیس ذخیره می‌شود:
   - `sentiment`, `keywords`, `category`
   - `location_lat`, `location_lng`
   - `analyzed_at`
4. Status به 'analyzed' تغییر می‌کند
5. **Transaction commit می‌شود**

**در صورت خطا:**

- Transaction rollback می‌شود
- Status به 'failed' تغییر می‌کند
- `last_error` ذخیره می‌شود
- `analysis_attempts` افزایش می‌یابد

**کد مربوطه:**

- `src/services/analysisService.ts` → همه update ها در `db.transaction()`

**SQL Transaction:**

```sql
BEGIN;
  UPDATE news SET status = 'processing' WHERE id = $1;
  UPDATE news SET
    sentiment = $2,
    keywords = $3,
    category = $4,
    location_lat = $5,
    location_lng = $6,
    status = 'analyzed',
    analyzed_at = NOW()
  WHERE id = $1;
COMMIT;
```

**لاگ نمونه (موفق):**

```
[info]: News analysis started {"newsId":"ca29b27f-..."}
[info]: Analysis API call successful {"newsId":"ca29b27f-...", "sentiment":"neutral"}
[info]: News analysis completed {"newsId":"ca29b27f-...", "status":"analyzed"}
[info]: Job success {"jobId":"analysis-ca29b27f-...", "attempt":1}
```

**لاگ نمونه (خطا):**

```
[error]: Analysis API call failed {"newsId":"ca29b27f-...", "error":"Breaker is open"}
[error]: Transaction rolled back {"newsId":"ca29b27f-..."}
[info]: News marked as failed {"newsId":"ca29b27f-...", "attempts":1}
[error]: Job failure {"jobId":"analysis-ca29b27f-...", "attempt":1, "willRetry":true}
```

---

### مرحله 6: Worker Health Monitoring

**چه اتفاقی می‌افتد:**

1. Worker هر 30 ثانیه heartbeat به دیتابیس می‌فرستد
2. جدول `worker_health` بروز می‌شود:
   - `last_seen_at`
   - `status` (idle/busy)
   - `jobs_processed`
   - `jobs_failed`

**کد مربوطه:**

- `src/services/workerHealthService.ts`
- `src/worker.ts` → heartbeat interval

**SQL:**

```sql
UPDATE worker_health
SET
  last_seen_at = NOW(),
  status = 'idle',
  jobs_processed = jobs_processed + 1
WHERE worker_id = $1
```

**Health Check:**

```
GET /api/health
{
  "workers": {
    "total": 1,
    "alive": 1,
    "dead": 0,
    "details": [{
      "workerId": "worker-DESKTOP-...",
      "status": "idle",
      "lastSeenAt": "2026-02-25T10:19:11Z",
      "secondsSinceLastSeen": 5,
      "jobsProcessed": 2,
      "jobsFailed": 0
    }]
  }
}
```

---

### مرحله 7: Stuck Job Recovery

**چه اتفاقی می‌افتد:**

1. هر 10 دقیقه یکبار اجرا می‌شود
2. Job های stuck (بیش از 1 ساعت در حالت 'processing') پیدا می‌شوند
3. Status به 'pending' برمی‌گردد
4. دوباره به queue اضافه می‌شوند

**کد مربوطه:**

- `src/services/stuckJobRecoveryService.ts`

**SQL:**

```sql
SELECT id FROM news
WHERE status = 'processing'
AND updated_at < NOW() - INTERVAL '1 hour'
```

**لاگ نمونه:**

```
[info]: Starting stuck job recovery check
[info]: Found 3 stuck jobs
[info]: Recovered stuck job {"newsId":"...", "stuckFor":"75 minutes"}
```

---

## Circuit Breaker Behavior

### چرا Circuit Breaker باز می‌شود؟

**تنظیمات:**

- **Timeout**: 20 ثانیه
- **Error Threshold**: 50%
- **Reset Timeout**: 30 ثانیه

**سناریو:**

1. Analysis API در دسترس نیست یا خیلی کند است
2. 50% درخواست‌ها fail می‌شوند
3. Circuit Breaker باز می‌شود (OPEN)
4. تمام درخواست‌های بعدی بلافاصله reject می‌شوند با خطا: "Breaker is open"
5. بعد از 30 ثانیه، Circuit Breaker به حالت HALF_OPEN می‌رود
6. یک درخواست test می‌شود
7. اگر موفق باشد → CLOSED (عادی)
8. اگر ناموفق باشد → دوباره OPEN

**مزیت:**

- از فشار بیش از حد به API خارجی جلوگیری می‌کند
- سیستم crash نمی‌کند
- Job ها در queue باقی می‌مانند و بعداً retry می‌شوند

---

## Performance Characteristics

### Throughput (توان عملیاتی)

- **Crawl**: 30-60 خبر در هر دوره (هر 15 دقیقه)
- **Analysis**: 5 خبر همزمان (concurrency)
- **تخمین**: ~20-24 خبر در دقیقه (اگر API سریع باشد)

### Bottlenecks (گلوگاه‌ها)

1. **Analysis API**: اگر کند باشد، کل سیستم کند می‌شود
2. **Circuit Breaker**: اگر باز شود، analysis متوقف می‌شود
3. **Database**: row-by-row updates (نه batch)
4. **Redis**: single instance (SPOF)

### Memory Usage

- **API Server**: ~100-200 MB
- **Worker**: ~150-300 MB
- **Redis**: ~50-100 MB
- **PostgreSQL**: بستگی به تعداد اخبار

---

## Error Handling & Recovery

### سناریوهای خطا

#### 1. Analysis API Down

- **Detection**: Circuit Breaker
- **Action**: Job fail می‌شود، retry می‌شود (3 بار)
- **Recovery**: بعد از 30 ثانیه Circuit Breaker reset می‌شود

#### 2. Worker Crash

- **Detection**: Worker health monitoring (>120s بدون heartbeat)
- **Action**: Job ها در Redis باقی می‌مانند
- **Recovery**: Worker جدید job ها را از queue می‌خواند

#### 3. Database Connection Lost

- **Detection**: Query error
- **Action**: Transaction rollback
- **Recovery**: Auto-reconnect در connection pool

#### 4. Redis Connection Lost

- **Detection**: Redis client error
- **Action**: Auto-reconnect
- **Recovery**: Job ها persist شده‌اند (AOF/RDB)

#### 5. Stuck Jobs

- **Detection**: Stuck job recovery service
- **Action**: Status به 'pending' برمی‌گردد
- **Recovery**: دوباره به queue اضافه می‌شود

---

## Data Flow Diagram

```
┌─────────────────┐
│  RSS Sources    │
│  (crawl_sources)│
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  RSS Crawler    │  ← هر 15 دقیقه
│  (rssCrawler)   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Save to DB     │  status='pending'
│  (news table)   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Add to Queue   │  BullMQ + Redis
│  (analysisQueue)│
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Worker Picks   │  Concurrency=5
│  (analysis.worker)│
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Race Check     │  FOR UPDATE SKIP LOCKED
│  (status check) │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Call API       │  Circuit Breaker
│  (analysisService)│  Timeout=15s, Retry=3
└────────┬────────┘
         │
         ├─ Success ──┐
         │            ▼
         │     ┌─────────────────┐
         │     │  BEGIN TRANSACTION│
         │     │  status='processing'│
         │     │  Save results   │
         │     │  status='analyzed'│
         │     │  COMMIT         │
         │     └─────────────────┘
         │
         └─ Failure ──┐
                      ▼
               ┌─────────────────┐
               │  ROLLBACK       │
               │  status='failed'│
               │  Retry (3x)     │
               └─────────────────┘
```

---

## مشکلات فعلی

### 1. Analysis API در دسترس نیست ❌

- **علت**: API خارجی (`http://78.39.182.49:8000`) پاسخ نمی‌دهد
- **نتیجه**: Circuit Breaker باز می‌شود، job ها fail می‌شوند
- **راه‌حل**:
  - API را راه‌اندازی کنید
  - یا از mock API استفاده کنید
  - یا URL را تغییر دهید

### 2. RSS Feed Timeout ⚠️

- **علت**: برخی RSS feed ها (مثل YJC) timeout می‌خورند
- **نتیجه**: خبری crawl نمی‌شود
- **راه‌حل**: منابع قابل اعتماد (مثل Mehr, IRNA) استفاده شده

### 3. Worker Bug (Fixed) ✅

- **علت**: `job.queue.getWaitingCount()` در BullMQ وجود ندارد
- **نتیجه**: همه job ها fail می‌شدند
- **راه‌حل**: خط مربوطه حذف شد

---

## نتیجه‌گیری

### چیزهایی که کار می‌کنند ✅

1. ✅ Crawling از RSS feeds
2. ✅ ذخیره اخبار در دیتابیس
3. ✅ اضافه کردن به Redis Queue
4. ✅ Worker processing با concurrency
5. ✅ Race condition protection
6. ✅ Transaction safety
7. ✅ Worker health monitoring
8. ✅ Stuck job recovery
9. ✅ Circuit breaker protection
10. ✅ Retry mechanism

### چیزهایی که نیاز به تنظیم دارند ⚠️

1. ⚠️ Analysis API باید راه‌اندازی شود
2. ⚠️ RSS feeds قابل اعتماد‌تر
3. ⚠️ Batch updates برای performance بهتر

### آماده Production? 🚀

- **Backend Architecture**: ✅ Production-ready
- **Error Handling**: ✅ Comprehensive
- **Monitoring**: ✅ Health checks + Worker monitoring
- **Scalability**: ⚠️ نیاز به Redis Cluster برای HA
- **Performance**: ⚠️ نیاز به batch updates

**وضعیت کلی**: سیستم از نظر معماری آماده production است، فقط Analysis API باید فعال شود.
