# راهنمای حل مشکلات SSL در RSS Crawler

## مشکلات رایج

### 1. خطای `UNABLE_TO_VERIFY_LEAF_SIGNATURE`

این خطا زمانی رخ می‌دهد که:

- سایت گواهی SSL معتبر ندارد
- گواهی SSL منقضی شده
- زنجیره گواهی کامل نیست
- فیلترینگ اینترنت مشکل ایجاد کرده

### 2. خطای `ECONNRESET`

این خطا به معنی قطع ناگهانی اتصال است:

- سرور اتصال را قطع کرده
- مشکل شبکه
- فیلترینگ یا فایروال

## راه‌حل‌های پیاده‌سازی شده

### 1. غیرفعال کردن بررسی SSL

در `rssCrawler.ts`:

```typescript
requestOptions: {
  rejectUnauthorized: false, // Ignore SSL certificate errors
}
```

این تنظیم باعث می‌شود Node.js گواهی‌های SSL نامعتبر را بپذیرد.

⚠️ **هشدار امنیتی**: این تنظیم فقط برای سایت‌های معتبر که مشکل گواهی دارند استفاده شود.

### 2. Retry Logic

سیستم 2 بار تلاش مجدد می‌کند:

```typescript
const maxRetries = 2;
while (retryCount <= maxRetries) {
  try {
    feed = await this.parser.parseURL(feedUrl);
    break;
  } catch (error) {
    retryCount++;
    if (retryCount > maxRetries) throw error;
    await new Promise((resolve) => setTimeout(resolve, 1000 * retryCount));
  }
}
```

### 3. Timeout

Timeout 10 ثانیه برای جلوگیری از hang شدن:

```typescript
timeout: 10000, // 10 seconds
```

### 4. User-Agent

برخی سایت‌ها بدون User-Agent درخواست را رد می‌کنند:

```typescript
headers: {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  'Accept': 'application/rss+xml, application/xml, text/xml',
}
```

## راه‌حل‌های اضافی (در صورت نیاز)

### استفاده از Proxy

اگر فیلترینگ مشکل ایجاد می‌کند:

```typescript
import { HttpsProxyAgent } from "https-proxy-agent";

const agent = new HttpsProxyAgent("http://proxy-server:port");

this.parser = new Parser({
  // ... other options
  requestOptions: {
    agent: agent,
    rejectUnauthorized: false,
  },
});
```

### استفاده از Custom Agent

برای کنترل بیشتر:

```typescript
import https from "https";

const agent = new https.Agent({
  rejectUnauthorized: false,
  keepAlive: true,
  timeout: 10000,
});

this.parser = new Parser({
  requestOptions: {
    agent: agent,
  },
});
```

### تنظیم متغیر محیطی (موقت)

برای تست:

```bash
# Windows PowerShell
$env:NODE_TLS_REJECT_UNAUTHORIZED="0"
npm run dev

# Linux/Mac
NODE_TLS_REJECT_UNAUTHORIZED=0 npm run dev
```

⚠️ **هشدار**: این روش را در production استفاده نکنید!

## بررسی سلامت RSS Feed

برای تست دستی:

```bash
# با curl
curl -k https://www.irna.ir/rss

# با wget
wget --no-check-certificate https://www.irna.ir/rss
```

## لاگ‌های مفید

سیستم لاگ‌های زیر را تولید می‌کند:

```
[info]: Starting RSS crawl
[warn]: RSS crawl retry 1/2
[error]: RSS crawl failed (با جزئیات error code)
```

## سایت‌های ایرانی با مشکل SSL

سایت‌های زیر معمولاً مشکل SSL دارند:

- ✅ irna.ir - حل شده با تنظیمات فعلی
- ✅ mehrnews.com - حل شده با تنظیمات فعلی
- ✅ isna.ir - حل شده با تنظیمات فعلی
- ✅ yjc.ir - حل شده با تنظیمات فعلی
- ✅ khabaronline.ir - حل شده با تنظیمات فعلی

## تست تنظیمات

برای تست:

1. سرور را راه‌اندازی کنید
2. یک منبع RSS اضافه کنید
3. لاگ‌ها را بررسی کنید
4. اگر خطا دیدید، retry logic باید خودکار کار کند

## نکات امنیتی

1. فقط برای سایت‌های معتبر SSL را غیرفعال کنید
2. در production از proxy یا VPN استفاده کنید
3. لیست سایت‌های مجاز را محدود نگه دارید
4. لاگ‌های امنیتی را مانیتور کنید

## مانیتورینگ

برای مانیتور کردن وضعیت crawlerها:

```bash
# دریافت وضعیت
curl http://localhost:3000/api/crawl/status

# دریافت لیست منابع
curl http://localhost:3000/api/crawl/sources
```

## پشتیبانی

اگر مشکل همچنان ادامه دارد:

1. لاگ‌های کامل را بررسی کنید
2. اتصال اینترنت را چک کنید
3. فایروال و آنتی‌ویروس را بررسی کنید
4. از VPN یا proxy استفاده کنید
