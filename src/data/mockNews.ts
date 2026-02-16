import type {
  NewsItem,
  NewsSource,
  Sentiment,
  AlertCategory,
  NewsTopic,
} from "../types/news";
import {
  NewsSources,
  Sentiments,
  AlertCategories,
  NewsTopics,
} from "../types/news";

const sources: NewsSource[] = NewsSources;

// شهرهای ایران (وزن بالا)
const iranCities = [
  {
    name: "تهران",
    lat: 35.6892,
    lng: 51.389,
    city: "تهران",
    country: "ایران",
    weight: 5,
  },
  {
    name: "مشهد",
    lat: 36.2605,
    lng: 59.6168,
    city: "مشهد",
    country: "ایران",
    weight: 3,
  },
  {
    name: "اصفهان",
    lat: 32.6546,
    lng: 51.668,
    city: "اصفهان",
    country: "ایران",
    weight: 3,
  },
  {
    name: "شیراز",
    lat: 29.5918,
    lng: 52.5837,
    city: "شیراز",
    country: "ایران",
    weight: 2,
  },
  {
    name: "تبریز",
    lat: 38.08,
    lng: 46.2919,
    city: "تبریز",
    country: "ایران",
    weight: 2,
  },
  {
    name: "کرج",
    lat: 35.84,
    lng: 50.9391,
    city: "کرج",
    country: "ایران",
    weight: 2,
  },
  {
    name: "اهواز",
    lat: 31.3183,
    lng: 48.6706,
    city: "اهواز",
    country: "ایران",
    weight: 1,
  },
  {
    name: "کرمانشاه",
    lat: 34.3142,
    lng: 47.065,
    city: "کرمانشاه",
    country: "ایران",
    weight: 1,
  },
  {
    name: "رشت",
    lat: 37.2808,
    lng: 49.5832,
    city: "رشت",
    country: "ایران",
    weight: 1,
  },
];

// شهرهای خاورمیانه (وزن متوسط)
const middleEastCities = [
  {
    name: "دبی",
    lat: 25.2048,
    lng: 55.2708,
    city: "دبی",
    country: "امارات",
    weight: 3,
  },
  {
    name: "ریاض",
    lat: 24.7136,
    lng: 46.6753,
    city: "ریاض",
    country: "عربستان",
    weight: 2,
  },
  {
    name: "استانبول",
    lat: 41.0082,
    lng: 28.9784,
    city: "استانبول",
    country: "ترکیه",
    weight: 4,
  },
  {
    name: "آنکارا",
    lat: 39.9334,
    lng: 32.8597,
    city: "آنکارا",
    country: "ترکیه",
    weight: 2,
  },
  {
    name: "بغداد",
    lat: 33.3152,
    lng: 44.3661,
    city: "بغداد",
    country: "عراق",
    weight: 2,
  },
  {
    name: "دمشق",
    lat: 33.5138,
    lng: 36.2765,
    city: "دمشق",
    country: "سوریه",
    weight: 1,
  },
  {
    name: "بیروت",
    lat: 33.8938,
    lng: 35.5018,
    city: "بیروت",
    country: "لبنان",
    weight: 2,
  },
  {
    name: "عمان",
    lat: 31.9454,
    lng: 35.9284,
    city: "عمان",
    country: "اردن",
    weight: 1,
  },
  {
    name: "قاهره",
    lat: 30.0444,
    lng: 31.2357,
    city: "قاهره",
    country: "مصر",
    weight: 3,
  },
  {
    name: "تل‌آویو",
    lat: 32.0853,
    lng: 34.7818,
    city: "تل‌آویو",
    country: "اسرائیل",
    weight: 2,
  },
  {
    name: "کویت",
    lat: 29.3759,
    lng: 47.9774,
    city: "کویت",
    country: "کویت",
    weight: 1,
  },
  {
    name: "دوحه",
    lat: 25.2854,
    lng: 51.531,
    city: "دوحه",
    country: "قطر",
    weight: 2,
  },
];

// شهرهای اروپا (وزن متوسط)
const europeCities = [
  {
    name: "لندن",
    lat: 51.5074,
    lng: -0.1278,
    city: "لندن",
    country: "انگلستان",
    weight: 4,
  },
  {
    name: "پاریس",
    lat: 48.8566,
    lng: 2.3522,
    city: "پاریس",
    country: "فرانسه",
    weight: 4,
  },
  {
    name: "برلین",
    lat: 52.52,
    lng: 13.405,
    city: "برلین",
    country: "آلمان",
    weight: 3,
  },
  {
    name: "رم",
    lat: 41.9028,
    lng: 12.4964,
    city: "رم",
    country: "ایتالیا",
    weight: 3,
  },
  {
    name: "مادرید",
    lat: 40.4168,
    lng: -3.7038,
    city: "مادرید",
    country: "اسپانیا",
    weight: 2,
  },
  {
    name: "آمستردام",
    lat: 52.3676,
    lng: 4.9041,
    city: "آمستردام",
    country: "هلند",
    weight: 2,
  },
  {
    name: "وین",
    lat: 48.2082,
    lng: 16.3738,
    city: "وین",
    country: "اتریش",
    weight: 2,
  },
  {
    name: "مسکو",
    lat: 55.7558,
    lng: 37.6173,
    city: "مسکو",
    country: "روسیه",
    weight: 3,
  },
  {
    name: "بروکسل",
    lat: 50.8503,
    lng: 4.3517,
    city: "بروکسل",
    country: "بلژیک",
    weight: 2,
  },
  {
    name: "استکهلم",
    lat: 59.3293,
    lng: 18.0686,
    city: "استکهلم",
    country: "سوئد",
    weight: 1,
  },
  {
    name: "آتن",
    lat: 37.9838,
    lng: 23.7275,
    city: "آتن",
    country: "یونان",
    weight: 2,
  },
  {
    name: "ورشو",
    lat: 52.2297,
    lng: 21.0122,
    city: "ورشو",
    country: "لهستان",
    weight: 1,
  },
];

// شهرهای آسیا (وزن کم)
const asiaCities = [
  {
    name: "پکن",
    lat: 39.9042,
    lng: 116.4074,
    city: "پکن",
    country: "چین",
    weight: 2,
  },
  {
    name: "توکیو",
    lat: 35.6762,
    lng: 139.6503,
    city: "توکیو",
    country: "ژاپن",
    weight: 2,
  },
  {
    name: "دهلی",
    lat: 28.7041,
    lng: 77.1025,
    city: "دهلی",
    country: "هند",
    weight: 2,
  },
  {
    name: "سئول",
    lat: 37.5665,
    lng: 126.978,
    city: "سئول",
    country: "کره جنوبی",
    weight: 1,
  },
  {
    name: "سنگاپور",
    lat: 1.3521,
    lng: 103.8198,
    city: "سنگاپور",
    country: "سنگاپور",
    weight: 1,
  },
  {
    name: "بانکوک",
    lat: 13.7563,
    lng: 100.5018,
    city: "بانکوک",
    country: "تایلند",
    weight: 1,
  },
];

// شهرهای آمریکا (وزن کم)
const americaCities = [
  {
    name: "نیویورک",
    lat: 40.7128,
    lng: -74.006,
    city: "نیویورک",
    country: "آمریکا",
    weight: 2,
  },
  {
    name: "واشنگتن",
    lat: 38.9072,
    lng: -77.0369,
    city: "واشنگتن",
    country: "آمریکا",
    weight: 2,
  },
  {
    name: "لس‌آنجلس",
    lat: 34.0522,
    lng: -118.2437,
    city: "لس‌آنجلس",
    country: "آمریکا",
    weight: 1,
  },
  {
    name: "تورنتو",
    lat: 43.6532,
    lng: -79.3832,
    city: "تورنتو",
    country: "کانادا",
    weight: 1,
  },
  {
    name: "سائوپائولو",
    lat: -23.5505,
    lng: -46.6333,
    city: "سائوپائولو",
    country: "برزیل",
    weight: 1,
  },
];

// ترکیب همه شهرها با وزن‌دهی
const allCities = [
  ...iranCities,
  ...middleEastCities,
  ...europeCities,
  ...asiaCities,
  ...americaCities,
];

// ایجاد آرایه وزن‌دار برای انتخاب تصادفی
const weightedCities: typeof allCities = [];
allCities.forEach((city) => {
  for (let i = 0; i < city.weight; i++) {
    weightedCities.push(city);
  }
});

const newsTitles = [
  "افزایش قیمت دلار در بازار آزاد",
  "پیروزی تیم ملی فوتبال در مسابقات آسیایی",
  "افتتاح خط جدید مترو در پایتخت",
  "هشدار هواشناسی: بارش شدید باران",
  "کشف ذخایر جدید نفتی در جنوب کشور",
  "برگزاری نمایشگاه بین‌المللی کتاب",
  "راه‌اندازی سامانه هوشمند ترافیک",
  "افزایش صادرات غیرنفتی",
  "تصادف زنجیره‌ای در بزرگراه",
  "کاهش آلودگی هوا در کلانشهرها",
];

const newsDescriptions = [
  "طبق گزارش‌های رسیده، این رویداد تأثیر قابل توجهی بر زندگی شهروندان داشته است.",
  "کارشناسان معتقدند این تحول می‌تواند نقطه عطفی در این حوزه باشد.",
  "مسئولان محلی در حال بررسی ابعاد مختلف این موضوع هستند.",
  "واکنش‌های گسترده‌ای در شبکه‌های اجتماعی به این خبر مشاهده شده است.",
  "انتظار می‌رود در روزهای آینده اطلاعات بیشتری منتشر شود.",
];

const images = [
  "https://picsum.photos/seed/news1/400/300",
  "https://picsum.photos/seed/news2/400/300",
  "https://picsum.photos/seed/news3/400/300",
  "https://picsum.photos/seed/news4/400/300",
  "https://picsum.photos/seed/news5/400/300",
];

const channels: Record<NewsSource, string[]> = {
  twitter: [
    "@IranNews",
    "@BreakingIR",
    "@TehranTimes",
    "@SportNews_IR",
    "@EconomyIran",
  ],
  telegram: [
    "@kaborenews",
    "@sedaiemardom",
    "@vaborenews",
    "@aborenews",
    "@taaborenews",
  ],
  instagram: [
    "@irna_news",
    "@tasnimnews",
    "@isaborena",
    "@meaborehr",
    "@farsaborenews",
  ],
  facebook: [
    "IranNewsOfficial",
    "TehranDaily",
    "PersiaToday",
    "IranSport",
    "EcoIran",
  ],
  news_agency: ["ایرنا", "فارس", "تسنیم", "مهر", "ایسنا"],
};

function randomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomOffset(): number {
  return (Math.random() - 0.5) * 0.5;
}

let newsIdCounter = 0;

export function generateMockNews(count: number = 500): NewsItem[] {
  const news: NewsItem[] = [];

  for (let i = 0; i < count; i++) {
    const city = randomElement(weightedCities);
    const hoursAgo = Math.floor(Math.random() * 72);
    newsIdCounter++;

    const source = randomElement(sources);
    news.push({
      id: `news-${Date.now()}-${newsIdCounter}-${Math.random()
        .toString(36)
        .substr(2, 9)}`,
      title: randomElement(newsTitles),
      description: randomElement(newsDescriptions),
      source: source,
      channel: randomElement(channels[source]),
      sentiment: randomElement(Sentiments),
      topic: randomElement(NewsTopics),
      image: randomElement(images),
      location: {
        lat: city.lat + randomOffset(),
        lng: city.lng + randomOffset(),
        name: city.name,
        city: city.city,
        country: city.country,
      },
      timestamp: new Date(Date.now() - hoursAgo * 60 * 60 * 1000),
      engagement: Math.floor(Math.random() * 10000),
    });
  }

  return news;
}

export const mockNews = generateMockNews(500);
