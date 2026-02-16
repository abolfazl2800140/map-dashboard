# راهنمای موضوع‌های سفارشی کاربر

## نصب و راه‌اندازی

### 1. آپدیت دیتابیس

برای اضافه کردن جدول موضوع‌های کاربر:

```bash
cd backend
node add-user-topics-table.js
```

### 2. راه‌اندازی سرور

```bash
cd backend
npm start
```

## قابلیت‌ها

### 1. موضوع‌های پیش‌فرض

- سیاسی (politics)
- اقتصادی (economy)
- ورزشی (sports)
- فناوری (technology)
- سلامت (health)
- محیط زیست (environment)
- فرهنگی (culture)
- حوادث (accident)
- اجتماعی (social)

### 2. موضوع‌های سفارشی

- کاربران می‌توانند موضوع‌های خودشان را اضافه کنند
- هر موضوع شامل:
  - نام (name): شناسه یکتا به انگلیسی (مثل: `my_topic`)
  - برچسب (label): نام نمایشی به فارسی (مثل: "موضوع من")
  - رنگ (color): رنگ اختیاری برای نمایش

### 3. مدیریت موضوع‌ها

- افزودن موضوع جدید
- ویرایش برچسب و رنگ موضوع
- حذف موضوع سفارشی
- موضوع‌های پیش‌فرض قابل حذف نیستند

## API Endpoints

### دریافت موضوع‌های کاربر

```
GET /api/topics
Authorization: Bearer {token}

Response:
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "my_topic",
      "label": "موضوع من",
      "color": "#3b82f6",
      "created_at": "2024-01-01T00:00:00Z"
    }
  ]
}
```

### افزودن موضوع جدید

```
POST /api/topics
Authorization: Bearer {token}
Content-Type: application/json

{
  "name": "my_topic",
  "label": "موضوع من",
  "color": "#3b82f6"
}

Response:
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "my_topic",
    "label": "موضوع من",
    "color": "#3b82f6",
    "created_at": "2024-01-01T00:00:00Z"
  }
}
```

### ویرایش موضوع

```
PUT /api/topics/:id
Authorization: Bearer {token}
Content-Type: application/json

{
  "label": "موضوع جدید",
  "color": "#ef4444"
}
```

### حذف موضوع

```
DELETE /api/topics/:id
Authorization: Bearer {token}
```

## ساختار دیتابیس

### جدول user_topics

```sql
CREATE TABLE user_topics (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    name VARCHAR(100) NOT NULL,
    label VARCHAR(255) NOT NULL,
    color VARCHAR(20),
    created_at TIMESTAMP,
    UNIQUE(user_id, name)
);
```

## استفاده در فرانت‌اند

### کامپوننت TopicsManager

مدیریت موضوع‌های کاربر از طریق رابط گرافیکی:

```typescript
import TopicsManager from './components/TopicsManager';

<TopicsManager
  onClose={() => setShowModal(false)}
  onTopicsChange={() => {
    // Reload topics
  }}
/>
```

### Context API

برای دسترسی به موضوع‌ها در سراسر برنامه:

```typescript
import { useTopics } from "./contexts/TopicsContext";

const { allTopics, topicLabels, topicColors } = useTopics();
```

### سرویس API

```typescript
import {
  getUserTopics,
  addUserTopic,
  updateUserTopic,
  deleteUserTopic,
} from "./services/topicsApi";

// دریافت موضوع‌ها
const topics = await getUserTopics();

// افزودن موضوع
await addUserTopic("my_topic", "موضوع من", "#3b82f6");

// ویرایش موضوع
await updateUserTopic("topic-id", "برچسب جدید", "#ef4444");

// حذف موضوع
await deleteUserTopic("topic-id");
```

## نکات مهم

1. **نام موضوع**: باید به انگلیسی، حروف کوچک، و بدون فاصله باشد (فقط حروف، اعداد و underscore)
2. **یکتایی**: هر کاربر نمی‌تواند دو موضوع با نام یکسان داشته باشد
3. **موضوع‌های پیش‌فرض**: قابل حذف نیستند اما می‌توان از آنها استفاده نکرد
4. **رنگ**: اختیاری است و پیش‌فرض آبی (#3b82f6) است

## مثال استفاده

```typescript
// افزودن موضوع "امنیت سایبری"
await addUserTopic("cyber_security", "امنیت سایبری", "#06b6d4");

// استفاده در فیلتر اخبار
const filteredNews = news.filter((item) => item.topic === "cyber_security");

// نمایش برچسب
const label = topicLabels["cyber_security"]; // "امنیت سایبری"
```

## دسترسی به مدیریت موضوع‌ها

1. وارد صفحه پروفایل شوید
2. به تب "تنظیمات" بروید
3. در بخش "موضوعات مورد علاقه" روی دکمه "مدیریت موضوع‌ها" کلیک کنید
4. موضوع‌های خود را اضافه، ویرایش یا حذف کنید
