# 🔧 راه‌حل مشکل VPN و دسترسی به Analysis API

## مشکل

API تحلیل شما روی IP داخلی `78.39.182.49:8000` است و با VPN روشن قابل دسترسی نیست.

## ✅ راه‌حل‌های عملی (از ساده به پیچیده)

### 1️⃣ روش ساده: VPN را موقتاً خاموش کنید

```bash
# 1. VPN را خاموش کنید
# 2. Backend را اجرا کنید
npm run dev

# 3. صبر کنید تا crawler ها شروع شوند (حدود 10 ثانیه)
# 4. VPN را روشن کنید
# Backend همچنان به API متصل می‌ماند
```

### 2️⃣ روش توصیه شده: استفاده از Batch File

```bash
# فقط این فایل را اجرا کنید:
run-with-vpn-bypass.bat
```

این فایل متغیر `NO_PROXY` را تنظیم می‌کند و backend را اجرا می‌کند.

### 3️⃣ روش دستی: تنظیم Environment Variable

**PowerShell:**

```powershell
$env:NO_PROXY="78.39.182.49,localhost,127.0.0.1"
npm run dev
```

**CMD:**

```cmd
set NO_PROXY=78.39.182.49,localhost,127.0.0.1
npm run dev
```

### 4️⃣ روش حرفه‌ای: Split Tunneling در VPN

اگر از V2Ray استفاده می‌کنید، این تنظیمات را اضافه کنید:

**V2RayN:**

1. Settings → Routing Setting
2. Add Rule:
   ```
   IP: 78.39.182.49
   Outbound: direct
   ```

**Clash:**
در فایل config:

```yaml
rules:
  - IP-CIDR,78.39.182.49/32,DIRECT
```

## 🧪 تست اتصال

### تست 1: بررسی دسترسی به API

```bash
node test-api-with-vpn.js
```

### تست 2: تست سرویس تحلیل

```bash
# ابتدا build کنید
npm run build

# سپس تست کنید
node test-analysis-service.js
```

### تست 3: بررسی اخبار تحلیل نشده

```bash
node manual-test-analysis.js
```

## 📊 نحوه استفاده از Analysis API

### روش 1: خودکار (توسط Crawler)

اخبار جدید به صورت خودکار تحلیل می‌شوند.

### روش 2: دستی (از طریق API)

```bash
POST http://localhost:3001/api/news/analyze
Content-Type: application/json

{
  "newsIds": ["news-id-1", "news-id-2"]
}
```

### روش 3: دستی (از طریق اسکریپت)

```bash
npm run build
node test-analysis-service.js
```

## ⚙️ تنظیمات در .env

```env
# URL سرور تحلیل
ANALYSIS_API_URL=http://78.39.182.49:8000/analyze

# Timeout (میلی‌ثانیه) - 5 دقیقه
ANALYSIS_API_TIMEOUT=300000
```

## 🔍 عیب‌یابی

### خطا: Connection Refused

```
✗ VPN روشن است و به IP داخلی دسترسی ندارید
✓ راه‌حل: از یکی از روش‌های بالا استفاده کنید
```

### خطا: Connection Timeout

```
✗ API server در دسترس نیست
✓ راه‌حل: مطمئن شوید سرور تحلیل روشن است
```

### خطا: Analysis Failed

```
✗ API خطا برگرداند
✓ راه‌حل: لاگ‌های backend را بررسی کنید
```

## 📝 نکات مهم

1. ✅ Backend با VPN روشن کار می‌کند (برای crawling سایت‌های خارجی)
2. ✅ فقط برای دسترسی به API داخلی نیاز به bypass است
3. ✅ بهترین راه split tunneling در VPN است
4. ✅ ساده‌ترین راه استفاده از `run-with-vpn-bypass.bat` است

## 🎯 توصیه نهایی

برای استفاده روزمره:

1. از `run-with-vpn-bypass.bat` استفاده کنید
2. یا VPN را split tunnel کنید (یکبار تنظیم، همیشه کار می‌کند)

موفق باشید! 🚀
