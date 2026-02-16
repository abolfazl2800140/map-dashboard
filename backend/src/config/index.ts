import dotenv from "dotenv";

dotenv.config();

export const config = {
  server: {
    port: parseInt(process.env.PORT || "3001"),
    nodeEnv: process.env.NODE_ENV || "development",
    corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  },
  database: {
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || "5432"),
    name: process.env.DB_NAME || "news_intelligence",
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "password",
    url: process.env.DATABASE_URL,
  },
  auth: {
    jwtSecret: process.env.JWT_SECRET || "your-super-secret-jwt-key",
    jwtExpiresIn: "7d",
  },
  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN,
    webhookUrl: process.env.TELEGRAM_WEBHOOK_URL,
  },
  apis: {
    newsApiKey: process.env.NEWS_API_KEY,
    openaiApiKey: process.env.OPENAI_API_KEY,
  },
  crawling: {
    intervalMinutes: parseInt(process.env.CRAWL_INTERVAL_MINUTES || "5"),
    maxNewsPerCrawl: parseInt(process.env.MAX_NEWS_PER_CRAWL || "100"),
  },
  logging: {
    level: process.env.LOG_LEVEL || "info",
    file: process.env.LOG_FILE || "logs/app.log",
  },
};
