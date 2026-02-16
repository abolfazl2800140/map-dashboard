import bcrypt from "bcryptjs";
import { db } from "./connection.js";
import { logger } from "../utils/logger.js";

async function seedDatabase() {
  try {
    logger.info("Starting database seeding...");

    // Create admin user
    const adminPassword = await bcrypt.hash("admin123", 12);
    await db.query(
      `
      INSERT INTO users (name, email, password_hash, role) 
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (email) DO NOTHING
    `,
      ["Admin User", "admin@example.com", adminPassword, "admin"]
    );

    // Create regular user
    const userPassword = await bcrypt.hash("user123", 12);
    await db.query(
      `
      INSERT INTO users (name, email, password_hash, role) 
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (email) DO NOTHING
    `,
      ["Test User", "user@example.com", userPassword, "user"]
    );

    // Create sample crawl sources
    const crawlSources = [
      {
        name: "BBC Persian",
        type: "telegram",
        channelId: "@bbcpersian",
        isActive: true,
        crawlInterval: 5,
      },
      {
        name: "IRNA News",
        type: "telegram",
        channelId: "@irna_1313",
        isActive: true,
        crawlInterval: 10,
      },
      {
        name: "Tasnim News",
        type: "telegram",
        channelId: "@tasnimnews",
        isActive: false,
        crawlInterval: 15,
      },
    ];

    for (const source of crawlSources) {
      await db.query(
        `
        INSERT INTO crawl_sources (name, type, channel_id, is_active, crawl_interval_minutes, metadata)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT DO NOTHING
      `,
        [
          source.name,
          source.type,
          source.channelId,
          source.isActive,
          source.crawlInterval,
          JSON.stringify({ description: `Sample ${source.name} source` }),
        ]
      );
    }

    // Create sample news items
    const sampleNews = [
      {
        title: "اخبار اقتصادی مهم",
        description: "گزارشی از وضعیت اقتصادی کشور و تحولات جدید در بازار",
        source: "telegram",
        channel: "@bbcpersian",
        sentiment: "neutral",
        topic: "economy",
        location: {
          lat: 35.6892,
          lng: 51.389,
          name: "تهران",
          city: "تهران",
          country: "Iran",
        },
        keywords: ["اقتصاد", "بازار", "تهران"],
      },
      {
        title: "پیشرفت‌های تکنولوژی",
        description: "آخرین دستاوردهای تکنولوژیکی در صنعت فناوری اطلاعات",
        source: "telegram",
        channel: "@irna_1313",
        sentiment: "positive",
        topic: "technology",
        location: {
          lat: 32.6546,
          lng: 51.668,
          name: "اصفهان",
          city: "اصفهان",
          country: "Iran",
        },
        keywords: ["تکنولوژی", "فناوری", "اصفهان"],
      },
      {
        title: "مسائل اجتماعی",
        description: "بررسی چالش‌های اجتماعی و راه‌حل‌های پیشنهادی",
        source: "telegram",
        channel: "@tasnimnews",
        sentiment: "negative",
        topic: "social",
        location: {
          lat: 36.2605,
          lng: 59.6168,
          name: "مشهد",
          city: "مشهد",
          country: "Iran",
        },
        keywords: ["اجتماعی", "چالش", "مشهد"],
      },
    ];

    for (const news of sampleNews) {
      await db.query(
        `
        INSERT INTO news (
          title, description, source, channel, sentiment, topic,
          location_point, location_name, location_city, location_country,
          published_at, keywords, metadata
        ) VALUES (
          $1, $2, $3, $4, $5, $6,
          ST_Point($7, $8), $9, $10, $11,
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
          news.location.lng,
          news.location.lat,
          news.location.name,
          news.location.city,
          news.location.country,
          news.keywords,
          JSON.stringify({ sample: true }),
        ]
      );
    }

    // Create sample rules
    const adminResult = await db.query(
      "SELECT id FROM users WHERE email = $1",
      ["admin@example.com"]
    );
    const adminId = adminResult.rows[0]?.id;

    if (adminId) {
      const sampleRules = [
        {
          name: "اخبار اقتصادی مهم",
          description: "پایش اخبار مهم اقتصادی",
          keywords: ["اقتصاد", "بازار", "تورم", "ارز"],
          sources: ["telegram"],
          topics: ["economy"],
          sentimentFilter: ["negative", "neutral"],
          alertThreshold: 2,
        },
        {
          name: "هشدارهای امنیتی",
          description: "پایش اخبار امنیتی و حوادث",
          keywords: ["حادثه", "امنیت", "تروریسم", "جنگ"],
          sources: ["telegram", "news_agency"],
          topics: ["politics", "accident"],
          sentimentFilter: ["negative"],
          alertThreshold: 1,
        },
      ];

      for (const rule of sampleRules) {
        await db.query(
          `
          INSERT INTO rules (
            name, description, keywords, sources, topics, sentiment_filter,
            alert_threshold, created_by
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `,
          [
            rule.name,
            rule.description,
            rule.keywords,
            rule.sources,
            rule.topics,
            rule.sentimentFilter,
            rule.alertThreshold,
            adminId,
          ]
        );
      }
    }

    // Create sample alerts
    const sampleAlerts = [
      {
        title: "هشدار اقتصادی",
        description: "افزایش نرخ تورم در ماه گذشته",
        severity: "high",
        alertType: "economic",
        location: { lat: 35.6892, lng: 51.389, name: "تهران" },
      },
      {
        title: "هشدار اجتماعی",
        description: "افزایش نارضایتی‌های اجتماعی",
        severity: "medium",
        alertType: "social",
        location: { lat: 32.6546, lng: 51.668, name: "اصفهان" },
      },
    ];

    for (const alert of sampleAlerts) {
      await db.query(
        `
        INSERT INTO alerts (
          title, description, severity, alert_type,
          location_point, location_name, related_news_ids
        ) VALUES (
          $1, $2, $3, $4,
          ST_Point($5, $6), $7, $8
        )
      `,
        [
          alert.title,
          alert.description,
          alert.severity,
          alert.alertType,
          alert.location.lng,
          alert.location.lat,
          alert.location.name,
          [],
        ]
      );
    }

    logger.info("Database seeding completed successfully");
  } catch (error) {
    logger.error("Database seeding failed", error);
    throw error;
  }
}

// Run seeding if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase()
    .then(() => {
      logger.info("Seeding script completed");
      process.exit(0);
    })
    .catch((error) => {
      logger.error("Seeding script failed", error);
      process.exit(1);
    });
}

export { seedDatabase };
