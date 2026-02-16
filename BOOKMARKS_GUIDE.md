# راهنمای سیستم بوکمارک و ذخیره اخبار

## نصب و راه‌اندازی

### 1. آپدیت دیتابیس

برای اضافه کردن جداول بوکمارک به دیتابیس:

```bash
cd backend
node add-bookmarks-table.js
```

### 2. راه‌اندازی سرور

```bash
cd backend
npm start
```

### 3. راه‌اندازی فرانت‌اند

```bash
npm run dev
```

## قابلیت‌ها

### 1. بوکمارک اخبار

- کاربران می‌توانند اخبار را ذخیره کنند
- بوکمارک‌ها در دیتابیس ذخیره می‌شوند
- امکان اضافه کردن یادداشت به بوکمارک‌ها

### 2. ویرایش اخبار توسط کاربر

- تغییر احساس خبر (مثبت، منفی، خنثی)
- تغییر موضوع خبر
- اضافه کردن تگ‌های کاربر
- اضافه کردن کلیدواژه‌ها
- تغییر مکان خبر
- ویرایش‌ها در دیتابیس ذخیره می‌شوند

### 3. صفحه بوکمارک‌ها

- نمایش تمام اخبار ذخیره شده
- امکان حذف بوکمارک
- مشاهده جزئیات خبر

## API Endpoints

### Bookmarks

#### دریافت بوکمارک‌های کاربر

```
GET /api/bookmarks
Authorization: Bearer {token}
```

#### اضافه کردن بوکمارک

```
POST /api/bookmarks
Authorization: Bearer {token}
Content-Type: application/json

{
  "newsId": "uuid",
  "notes": "یادداشت اختیاری"
}
```

#### حذف بوکمارک

```
DELETE /api/bookmarks/:newsId
Authorization: Bearer {token}
```

#### بررسی وضعیت بوکمارک

```
GET /api/bookmarks/check/:newsId
Authorization: Bearer {token}
```

### User Edits

#### ذخیره ویرایش کاربر

```
POST /api/bookmarks/edits
Authorization: Bearer {token}
Content-Type: application/json

{
  "newsId": "uuid",
  "sentiment": "positive",
  "topic": "politics",
  "tags": ["important", "follow_up"],
  "keywords": ["کلیدواژه1", "کلیدواژه2"],
  "locationCity": "تهران",
  "locationCountry": "Iran"
}
```

#### دریافت ویرایش کاربر

```
GET /api/bookmarks/edits/:newsId
Authorization: Bearer {token}
```

#### حذف ویرایش کاربر

```
DELETE /api/bookmarks/edits/:newsId
Authorization: Bearer {token}
```

## ساختار دیتابیس

### جدول user_bookmarks

```sql
CREATE TABLE user_bookmarks (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    news_id UUID REFERENCES news(id),
    notes TEXT,
    created_at TIMESTAMP,
    UNIQUE(user_id, news_id)
);
```

### جدول user_news_edits

```sql
CREATE TABLE user_news_edits (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    news_id UUID REFERENCES news(id),
    sentiment VARCHAR(20),
    topic VARCHAR(50),
    tags TEXT[],
    keywords TEXT[],
    location_city VARCHAR(255),
    location_country VARCHAR(255),
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    UNIQUE(user_id, news_id)
);
```

## استفاده در فرانت‌اند

### کامپوننت NewsModal

- دکمه بوکمارک در بالای مودال
- دکمه ویرایش برای تغییر اطلاعات خبر
- ذخیره خودکار در localStorage به عنوان backup
- ارسال به سرور برای ذخیره دائمی

### صفحه BookmarksPage

- نمایش تمام اخبار ذخیره شده
- امکان مشاهده جزئیات و حذف بوکمارک

## نکات مهم

1. **احراز هویت**: تمام APIها نیاز به توکن احراز هویت دارند
2. **Fallback**: اگر سرور در دسترس نباشد، ویرایش‌ها در localStorage ذخیره می‌شوند
3. **Sync**: هنگام بارگذاری، ابتدا از سرور بارگذاری می‌شود، سپس localStorage
4. **Unique Constraint**: هر کاربر فقط یک بار می‌تواند یک خبر را بوکمارک کند

## مثال استفاده

```typescript
import {
  addBookmark,
  removeBookmark,
  checkBookmark,
} from "./services/bookmarkApi";

// اضافه کردن بوکمارک
await addBookmark("news-id-123", "یادداشت من");

// حذف بوکمارک
await removeBookmark("news-id-123");

// بررسی وضعیت
const { isBookmarked } = await checkBookmark("news-id-123");
```
