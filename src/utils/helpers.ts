import type {
  Sentiment,
  NewsSource,
  NewsTopic,
  UserTag,
  AlertSeverity,
  AlertType,
  ChatMode,
  SourceCategory,
} from "../types/news";

// تبدیل اعداد انگلیسی به فارسی
const persianDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

export function toPersianNumber(num: number | string): string {
  return String(num).replace(/[0-9]/g, (d) => persianDigits[parseInt(d)]);
}

export function formatNumberPersian(num: number): string {
  return toPersianNumber(num.toLocaleString("en-US"));
}

export const sentimentLabels: Record<Sentiment, string> = {
  positive: "مثبت",
  negative: "منفی",
  neutral: "خنثی",
};

export const sourceLabels: Record<NewsSource, string> = {
  twitter: "توییتر",
  telegram: "تلگرام",
  instagram: "اینستاگرام",
  facebook: "فیسبوک",
  news_agency: "خبرگزاری",
  rss: "خبرگزاری",
};

export const topicLabels: Record<string, string> = {
  politics: "سیاسی",
  economy: "اقتصادی",
  sports: "ورزشی",
  technology: "فناوری",
  health: "سلامت",
  environment: "محیط زیست",
  culture: "فرهنگی",
  accident: "حوادث",
  social: "اجتماعی",
};

// Get topic label with fallback to the topic name itself
export function getTopicLabel(topic: string): string {
  return topicLabels[topic] || topic;
}

export const sentimentColors: Record<Sentiment, string> = {
  positive: "#22c55e",
  negative: "#ef4444",
  neutral: "#6b7280",
};

export function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "همین الان";
  if (diffMins < 60) return `${toPersianNumber(diffMins)} دقیقه پیش`;
  if (diffHours < 24) return `${toPersianNumber(diffHours)} ساعت پیش`;
  return `${toPersianNumber(diffDays)} روز پیش`;
}

export const userTagLabels: Record<UserTag, string> = {
  important: "مهم",
  follow_up: "پیگیری شود",
  verified: "تأیید شده",
  needs_review: "نیاز به بررسی",
  archived: "آرشیو",
};

export const userTagColors: Record<UserTag, string> = {
  important: "#ef4444",
  follow_up: "#f97316",
  verified: "#22c55e",
  needs_review: "#eab308",
  archived: "#6b7280",
};

// ==================== هشدارهای خبری ====================

export const alertSeverityLabels: Record<AlertSeverity, string> = {
  critical: "بحرانی",
  high: "بالا",
  medium: "متوسط",
  low: "پایین",
};

export const alertSeverityColors: Record<AlertSeverity, string> = {
  critical: "#dc2626",
  high: "#ea580c",
  medium: "#ca8a04",
  low: "#65a30d",
};

export const alertTypeLabels: Record<AlertType, string> = {
  political: "سیاسی",
  national_security: "امنیت ملی",
  military: "نظامی",
  economic: "اقتصادی",
  social: "اجتماعی",
  cyber: "سایبری",
  environmental: "زیست‌محیطی",
  health: "بهداشتی",
  terrorism: "تروریستی",
};

export const alertTypeColors: Record<AlertType, string> = {
  political: "#3b82f6",
  national_security: "#ef4444",
  military: "#78716c",
  economic: "#22c55e",
  social: "#a855f7",
  cyber: "#06b6d4",
  environmental: "#84cc16",
  health: "#ec4899",
  terrorism: "#b91c1c",
};

// ==================== چت‌بات ====================

export const chatModeLabels: Record<ChatMode, string> = {
  internal: "منابع داخلی",
  web_search: "جستجوی وب",
  news_link: "لینک خبری",
};

export const chatModeIcons: Record<ChatMode, string> = {
  internal: "📚",
  web_search: "🌐",
  news_link: "🔗",
};

// ==================== پروفایل کاربر ====================

export const sourceCategoryLabels: Record<SourceCategory, string> = {
  internal: "داخلی",
  external: "خارجی",
};

// لیست شهرها برای انتخاب
export const cities = [
  { city: "تهران", country: "ایران" },
  { city: "مشهد", country: "ایران" },
  { city: "اصفهان", country: "ایران" },
  { city: "شیراز", country: "ایران" },
  { city: "تبریز", country: "ایران" },
  { city: "کرج", country: "ایران" },
  { city: "اهواز", country: "ایران" },
  { city: "کرمانشاه", country: "ایران" },
  { city: "رشت", country: "ایران" },
  { city: "دبی", country: "امارات" },
  { city: "ریاض", country: "عربستان" },
  { city: "استانبول", country: "ترکیه" },
  { city: "آنکارا", country: "ترکیه" },
  { city: "بغداد", country: "عراق" },
  { city: "دمشق", country: "سوریه" },
  { city: "بیروت", country: "لبنان" },
  { city: "قاهره", country: "مصر" },
  { city: "لندن", country: "انگلستان" },
  { city: "پاریس", country: "فرانسه" },
  { city: "برلین", country: "آلمان" },
  { city: "مسکو", country: "روسیه" },
  { city: "نیویورک", country: "آمریکا" },
  { city: "واشنگتن", country: "آمریکا" },
];
