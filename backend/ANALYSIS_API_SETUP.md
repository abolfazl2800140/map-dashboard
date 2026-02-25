# 🔧 راهنمای راه‌اندازی Analysis API با VPN

## مشکل

IP سرور تحلیل (78.39.182.49) یک IP داخلی ایران است و با VPN روشن قابل دسترسی نیست.

## راه‌حل‌ها

### ✅ راه‌حل 1: Split Tunneling در VPN (توصیه می‌شود)

اکثر VPN ها قابلیت Split Tunneling دارند که می‌توانید IP های خاص را از VPN خارج کنید.

#### برای VPN های رایج:

**V2Ray/V2RayN:**

```json
{
  "routing": {
    "rules": [
      {
        "type": "field",
        "ip": ["78.39.182.49"],
        "outboundTag": "direct"
      }
    ]
  }
}
```

**Clash/ClashX:**

```yaml
rules:
  - IP-CIDR,78.39.182.49/32,DIRECT
```

**OpenVPN:**

```
route 78.39.182.49 255.255.255.255 net_gateway
```

### ✅ راه‌حل 2: استفاده از Environment Variable

در فایل `.env` این متغیر را اضافه کنید:

```env
# Analysis API Configuration
ANALYSIS_API_URL=http://78.39.182.49:8000/analyze
ANALYSIS_API_BYPASS_VPN=true
```

سپس در هنگام اجرا:

**Windows (PowerShell):**

```powershell
# VPN را موقتاً برای این process غیرفعال کنید
$env:NO_PROXY="78.39.182.49"
npm run dev
```

**Windows (CMD):**

```cmd
set NO_PROXY=78.39.182.49
npm run dev
```

**Linux/Mac:**

```bash
export NO_PROXY="78.39.182.49"
npm run dev
```

### ✅ راه‌حل 3: استفاده از Proxy Server محلی

یک proxy server محلی راه‌اندازی کنید که درخواست‌ها را بدون VPN forward کند.

فایل `proxy-for-analysis.js` ایجاد کنید:

```javascript
import express from "express";
import axios from "axios";

const app = express();
app.use(express.json({ limit: "50mb" }));

app.post("/analyze", async (req, res) => {
  try {
    // این درخواست بدون VPN ارسال می‌شود
    const response = await axios.post(
      "http://78.39.182.49:8000/analyze",
      req.body,
      { timeout: 0 },
    );
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(8001, () => {
  console.log("Proxy running on http://localhost:8001");
});
```

سپس در `.env`:

```env
ANALYSIS_API_URL=http://localhost:8001/analyze
```

### ✅ راه‌حل 4: VPN را موقتاً خاموش کنید

ساده‌ترین راه:

1. VPN را خاموش کنید
2. Backend را اجرا کنید
3. بعد از اینکه crawler ها شروع شدند، VPN را روشن کنید
4. Backend همچنان به API داخلی متصل می‌ماند

### ✅ راه‌حل 5: استفاده از دو Network Interface

اگر دو کارت شبکه دارید:

- یکی برای VPN (برای دسترسی به سایت‌های خارجی)
- یکی برای شبکه محلی (برای دسترسی به API داخلی)

Windows به صورت خودکار routing را مدیریت می‌کند.

## تست اتصال

برای تست اتصال به API:

```bash
# بدون VPN
node test-api-with-vpn.js

# با VPN (باید fail شود)
# VPN را روشن کنید و دوباره تست کنید
node test-api-with-vpn.js
```

## توصیه نهایی

بهترین راه‌حل استفاده از **Split Tunneling** در VPN است. این کار را یکبار انجام دهید و دیگر نیازی به تغییر ندارید.

اگر VPN شما این قابلیت را ندارد، از **راه‌حل 4** (خاموش/روشن کردن موقت) استفاده کنید.
