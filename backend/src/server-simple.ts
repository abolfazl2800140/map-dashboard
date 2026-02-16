import express from "express";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json());

// Mock news data
const mockNews = [
  {
    post_id: 1,
    text: "اخبار مهم اقتصادی: افزایش نرخ تورم در ماه گذشته به 45 درصد رسیده است. این موضوع نگرانی‌های جدی در بازار ایجاد کرده.",
    source: "bbc_persian.json",
    analyzed_title: "افزایش نرخ تورم به 45 درصد",
    subject: "اقتصاد",
    table: "economic_news",
    sentiment: "negative",
    sense: 0.8,
    keywords: ["تورم", "اقتصاد", "بازار", "نگرانی"],
    location: {
      title: "تهران",
      lat: 35.6892,
      lng: 51.389,
    },
    analyzed_at: "2024-02-14T10:30:00Z",
  },
  {
    post_id: 2,
    text: "پیشرفت‌های جدید در حوزه فناوری: شرکت‌های ایرانی موفق به توسعه نرم‌افزارهای هوش مصنوعی شده‌اند.",
    source: "tasnim_news.json",
    analyzed_title: "پیشرفت در هوش مصنوعی ایران",
    subject: "تکنولوژی",
    table: "tech_news",
    sentiment: "positive",
    sense: 0.9,
    keywords: ["فناوری", "هوش مصنوعی", "ایران", "پیشرفت"],
    location: {
      title: "اصفهان",
      lat: 32.6546,
      lng: 51.668,
    },
    analyzed_at: "2024-02-14T09:15:00Z",
  },
  {
    post_id: 3,
    text: "گزارش از وضعیت آب و هوا: بارش‌های اخیر باعث بهبود وضعیت منابع آبی در استان‌های شمالی شده است.",
    source: "irna_news.json",
    analyzed_title: "بهبود منابع آبی با بارش‌ها",
    subject: "محیط زیست",
    table: "environment_news",
    sentiment: "positive",
    sense: 0.7,
    keywords: ["آب و هوا", "بارش", "منابع آبی", "محیط زیست"],
    location: {
      title: "مازندران",
      lat: 36.5659,
      lng: 53.0586,
    },
    analyzed_at: "2024-02-14T08:45:00Z",
  },
  {
    post_id: 4,
    text: "حادثه رانندگی در آزادراه تهران-قم: متاسفانه این حادثه منجر به مصدومیت چند نفر شده است.",
    source: "traffic_news.json",
    analyzed_title: "حادثه در آزادراه تهران-قم",
    subject: "حوادث",
    table: "accident_news",
    sentiment: "negative",
    sense: 0.6,
    keywords: ["حادثه", "رانندگی", "آزادراه", "مصدومیت"],
    location: {
      title: "قم",
      lat: 34.6401,
      lng: 50.8764,
    },
    analyzed_at: "2024-02-14T07:20:00Z",
  },
  {
    post_id: 5,
    text: "اخبار ورزشی: تیم ملی فوتبال ایران آماده‌سازی خود را برای مسابقات آسیایی آغاز کرده است.",
    source: "sports_news.json",
    analyzed_title: "آماده‌سازی تیم ملی فوتبال",
    subject: "ورزش",
    table: "sports_news",
    sentiment: "positive",
    sense: 0.8,
    keywords: ["ورزش", "فوتبال", "تیم ملی", "مسابقات"],
    location: {
      title: "تهران",
      lat: 35.6892,
      lng: 51.389,
    },
    analyzed_at: "2024-02-14T06:10:00Z",
  },
  {
    post_id: 6,
    text: "اخبار بهداشت: کمپین واکسیناسیون جدید در سراسر کشور آغاز شده و مردم می‌توانند به مراکز درمانی مراجعه کنند.",
    source: "health_news.json",
    analyzed_title: "آغاز کمپین واکسیناسیون جدید",
    subject: "بهداشت",
    table: "health_news",
    sentiment: "neutral",
    sense: 0.5,
    keywords: ["بهداشت", "واکسیناسیون", "درمان", "مراکز درمانی"],
    location: {
      title: "شیراز",
      lat: 29.5918,
      lng: 52.5837,
    },
    analyzed_at: "2024-02-14T05:30:00Z",
  },
  {
    post_id: 7,
    text: "اخبار فرهنگی: نمایشگاه کتاب تهران با حضور گسترده ناشران داخلی و خارجی آغاز به کار کرد.",
    source: "culture_news.json",
    analyzed_title: "افتتاح نمایشگاه کتاب تهران",
    subject: "فرهنگ",
    table: "culture_news",
    sentiment: "positive",
    sense: 0.75,
    keywords: ["فرهنگ", "کتاب", "نمایشگاه", "تهران"],
    location: {
      title: "تهران",
      lat: 35.6892,
      lng: 51.389,
    },
    analyzed_at: "2024-02-14T04:00:00Z",
  },
  {
    post_id: 8,
    text: "اخبار سیاسی: نشست مهم کابینه برای بررسی برنامه‌های اقتصادی سال آینده برگزار شد.",
    source: "political_news.json",
    analyzed_title: "نشست کابینه درباره برنامه‌های اقتصادی",
    subject: "سیاست",
    table: "political_news",
    sentiment: "neutral",
    sense: 0.6,
    keywords: ["سیاست", "کابینه", "اقتصاد", "برنامه"],
    location: {
      title: "تهران",
      lat: 35.6892,
      lng: 51.389,
    },
    analyzed_at: "2024-02-14T03:30:00Z",
  },
];

// API endpoints
app.get("/api/news", (req, res) => {
  console.log("📰 News API called from:", req.get("Origin") || "unknown");
  res.json(mockNews);
});

app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Backend Server is running",
    newsCount: mockNews.length,
  });
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`🚀 Backend Server running on http://localhost:${PORT}`);
  console.log(`📊 Serving ${mockNews.length} news items`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
  console.log(`📰 News API: http://localhost:${PORT}/api/news`);
});
