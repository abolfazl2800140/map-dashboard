import pg from "pg";

const { Client } = pg;

async function seed() {
  const client = new Client({
    host: "localhost",
    port: 5432,
    user: "postgres",
    password: "Aa@123456@",
    database: "news_intelligence",
  });

  try {
    await client.connect();
    console.log("✅ Connected to database");

    // Create admin user
    const adminPassword =
      "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYIeWEgEn4u"; // admin123
    await client.query(
      `
      INSERT INTO users (name, email, password_hash, role) 
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (email) DO NOTHING
    `,
      ["Admin User", "admin@example.com", adminPassword, "admin"]
    );
    console.log("✅ Admin user created");

    // Create sample news
    const sampleNews = [
      {
        title: "اخبار اقتصادی مهم",
        description: "گزارشی از وضعیت اقتصادی کشور و تحولات جدید در بازار",
        source: "telegram",
        channel: "@bbcpersian",
        sentiment: "neutral",
        topic: "economy",
        lat: 35.6892,
        lng: 51.389,
        location_name: "تهران",
        keywords: ["اقتصاد", "بازار", "تهران"],
      },
      {
        title: "پیشرفت‌های تکنولوژی",
        description: "آخرین دستاوردهای تکنولوژیکی در صنعت فناوری اطلاعات",
        source: "telegram",
        channel: "@irna_1313",
        sentiment: "positive",
        topic: "technology",
        lat: 32.6546,
        lng: 51.668,
        location_name: "اصفهان",
        keywords: ["تکنولوژی", "فناوری", "اصفهان"],
      },
      {
        title: "مسائل اجتماعی",
        description: "بررسی چالش‌های اجتماعی و راه‌حل‌های پیشنهادی",
        source: "telegram",
        channel: "@tasnimnews",
        sentiment: "negative",
        topic: "social",
        lat: 36.2605,
        lng: 59.6168,
        location_name: "مشهد",
        keywords: ["اجتماعی", "چالش", "مشهد"],
      },
      {
        title: "رویدادهای سیاسی",
        description: "تحلیل آخرین تحولات سیاسی در منطقه",
        source: "telegram",
        channel: "@farsnews",
        sentiment: "neutral",
        topic: "politics",
        lat: 38.0746,
        lng: 46.2919,
        location_name: "تبریز",
        keywords: ["سیاست", "تحولات", "تبریز"],
      },
      {
        title: "اخبار ورزشی",
        description: "نتایج مسابقات ورزشی و تحلیل عملکرد تیم‌ها",
        source: "telegram",
        channel: "@varzesh3",
        sentiment: "positive",
        topic: "sports",
        lat: 31.8974,
        lng: 54.3569,
        location_name: "یزد",
        keywords: ["ورزش", "مسابقات", "یزد"],
      },
      {
        title: "بحران آب در کشور",
        description: "هشدار درباره کاهش منابع آبی و راهکارهای مدیریت",
        source: "telegram",
        channel: "@mehrnews",
        sentiment: "negative",
        topic: "environment",
        lat: 29.5918,
        lng: 52.5836,
        location_name: "شیراز",
        keywords: ["آب", "محیط‌زیست", "شیراز"],
      },
      {
        title: "رشد صنعت گردشگری",
        description: "افزایش گردشگران داخلی و خارجی در فصل بهار",
        source: "telegram",
        channel: "@isna_farsi",
        sentiment: "positive",
        topic: "tourism",
        lat: 37.4563,
        lng: 49.4696,
        location_name: "رشت",
        keywords: ["گردشگری", "سفر", "رشت"],
      },
      {
        title: "نوآوری در آموزش",
        description: "معرفی روش‌های جدید آموزشی در مدارس",
        source: "telegram",
        channel: "@irna_1313",
        sentiment: "positive",
        topic: "education",
        lat: 34.6416,
        lng: 50.8746,
        location_name: "قم",
        keywords: ["آموزش", "نوآوری", "قم"],
      },
      {
        title: "مشکلات ترافیکی",
        description: "بررسی علل ترافیک سنگین و راهکارهای کاهش آن",
        source: "telegram",
        channel: "@tasnimnews",
        sentiment: "negative",
        topic: "transportation",
        lat: 35.6892,
        lng: 51.389,
        location_name: "تهران",
        keywords: ["ترافیک", "حمل‌ونقل", "تهران"],
      },
      {
        title: "پیشرفت در صنعت خودرو",
        description: "رونمایی از خودروهای جدید داخلی با فناوری پیشرفته",
        source: "telegram",
        channel: "@khabaronline",
        sentiment: "positive",
        topic: "automotive",
        lat: 35.8018,
        lng: 50.9746,
        location_name: "کرج",
        keywords: ["خودرو", "صنعت", "کرج"],
      },
      {
        title: "بحران انرژی",
        description: "کمبود برق و گاز در فصل سرما و راهکارهای مقابله",
        source: "telegram",
        channel: "@mehrnews",
        sentiment: "negative",
        topic: "energy",
        lat: 36.5659,
        lng: 53.0586,
        location_name: "ساری",
        keywords: ["انرژی", "برق", "ساری"],
      },
      {
        title: "توسعه زیرساخت‌های شهری",
        description: "افتتاح پروژه‌های عمرانی جدید در شهرها",
        source: "telegram",
        channel: "@irna_1313",
        sentiment: "positive",
        topic: "infrastructure",
        lat: 30.2839,
        lng: 57.0834,
        location_name: "کرمان",
        keywords: ["زیرساخت", "عمران", "کرمان"],
      },
      {
        title: "افزایش قیمت مواد غذایی",
        description: "تحلیل دلایل گرانی و تأثیر آن بر معیشت مردم",
        source: "telegram",
        channel: "@bbcpersian",
        sentiment: "negative",
        topic: "economy",
        lat: 32.4279,
        lng: 53.688,
        location_name: "اصفهان",
        keywords: ["قیمت", "مواد‌غذایی", "اصفهان"],
      },
      {
        title: "موفقیت دانشمندان ایرانی",
        description: "کشف علمی جدید توسط محققان دانشگاهی",
        source: "telegram",
        channel: "@farsnews",
        sentiment: "positive",
        topic: "science",
        lat: 36.2605,
        lng: 59.6168,
        location_name: "مشهد",
        keywords: ["علم", "تحقیق", "مشهد"],
      },
      {
        title: "آلودگی هوا در کلانشهرها",
        description: "هشدار درباره افزایش آلودگی و تأثیر آن بر سلامت",
        source: "telegram",
        channel: "@isna_farsi",
        sentiment: "negative",
        topic: "environment",
        lat: 35.6892,
        lng: 51.389,
        location_name: "تهران",
        keywords: ["آلودگی", "هوا", "تهران"],
      },
    ];

    for (const news of sampleNews) {
      await client.query(
        `
        INSERT INTO news (
          title, description, source, channel, sentiment, topic,
          location_lat, location_lng, location_name, location_city, location_country,
          published_at, keywords, metadata
        ) VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10, $11,
          NOW() - INTERVAL '1 hour', $12, $13
        )
      `,
        [
          news.title,
          news.description,
          news.source,
          news.channel,
          news.sentiment,
          news.topic,
          news.lat,
          news.lng,
          news.location_name,
          news.location_name,
          "Iran",
          news.keywords,
          JSON.stringify({ sample: true }),
        ]
      );
    }

    console.log(`✅ ${sampleNews.length} news items created`);

    await client.end();
    console.log("✅ Seeding complete!");
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

seed();
