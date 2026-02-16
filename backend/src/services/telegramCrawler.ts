import { Telegraf, Context } from "telegraf";
import axios from "axios";
import { config } from "../config/index.js";
import { logger } from "../utils/logger.js";
import { NewsService } from "./newsService.js";
import { getSocketService } from "./socketService.js";
import { db } from "../database/connection.js";
import { NewsItem, CrawlSource } from "../types/index.js";

export class TelegramCrawler {
  private bot: Telegraf;
  private newsService: NewsService;
  private isRunning = false;

  constructor() {
    if (!config.telegram.botToken) {
      throw new Error("Telegram bot token is required");
    }

    this.bot = new Telegraf(config.telegram.botToken);
    this.newsService = new NewsService();
    this.setupBot();
  }

  private setupBot() {
    // Handle channel posts
    this.bot.on("channel_post", async (ctx) => {
      try {
        await this.processChannelPost(ctx);
      } catch (error) {
        logger.error("Error processing channel post", error);
      }
    });

    // Handle text messages
    this.bot.on("text", async (ctx) => {
      try {
        await this.processTextMessage(ctx);
      } catch (error) {
        logger.error("Error processing text message", error);
      }
    });

    // Handle photos with captions
    this.bot.on("photo", async (ctx) => {
      try {
        await this.processPhotoMessage(ctx);
      } catch (error) {
        logger.error("Error processing photo message", error);
      }
    });

    // Error handling
    this.bot.catch((err, ctx) => {
      logger.error("Telegram bot error", { error: err, update: ctx.update });
    });
  }

  private async processChannelPost(ctx: Context) {
    if (!ctx.channelPost) return;

    const post = ctx.channelPost;
    const chat = post.chat;

    logger.info("Processing channel post", {
      chatId: chat.id,
      chatTitle: chat.title,
      messageId: post.message_id,
    });

    await this.createNewsFromMessage(post, chat);
  }

  private async processTextMessage(ctx: Context) {
    if (!ctx.message || !("text" in ctx.message)) return;

    const message = ctx.message;
    const chat = message.chat;

    // Only process messages from channels or groups
    if (!["channel", "supergroup", "group"].includes(chat.type)) {
      return;
    }

    await this.createNewsFromMessage(message, chat);
  }

  private async processPhotoMessage(ctx: Context) {
    if (!ctx.message || !("photo" in ctx.message)) return;

    const message = ctx.message;
    const chat = message.chat;

    await this.createNewsFromMessage(message, chat);
  }

  private async createNewsFromMessage(message: any, chat: any) {
    try {
      // Extract text content
      let text = "";
      if (message.text) {
        text = message.text;
      } else if (message.caption) {
        text = message.caption;
      }

      if (!text || text.length < 10) {
        return; // Skip very short messages
      }

      // Get image URL if available
      let imageUrl: string | undefined;
      if (message.photo && message.photo.length > 0) {
        const photo = message.photo[message.photo.length - 1]; // Get largest photo
        imageUrl = await this.getFileUrl(photo.file_id);
      }

      // Analyze sentiment
      const sentimentResult = await this.newsService.analyzeSentiment(text);

      // Extract location (basic implementation)
      const location = await this.extractLocation(text);

      // Create news item
      const newsData: Partial<NewsItem> = {
        title: this.extractTitle(text),
        description: text,
        source: "telegram",
        channel: chat.username ? `@${chat.username}` : chat.title || "Unknown",
        originalId: message.message_id.toString(),
        sentiment: sentimentResult.sentiment,
        topic: (await this.classifyTopic(text)) as any,
        imageUrl,
        sourceUrl: chat.username
          ? `https://t.me/${chat.username}/${message.message_id}`
          : undefined, // لینک پست تلگرام
        location,
        publishedAt: new Date(message.date * 1000),
        engagementScore: this.calculateEngagementScore(message),
        keywords: this.extractKeywords(text),
        metadata: {
          chatId: chat.id,
          chatType: chat.type,
          messageId: message.message_id,
          sentimentScore: sentimentResult.score,
          sentimentConfidence: sentimentResult.confidence,
        },
      };

      // Save to database
      const news = await this.newsService.createNews(newsData);

      // Broadcast to connected clients
      try {
        const socketService = getSocketService();
        socketService.broadcastNews(news);
      } catch (error) {
        logger.warn("Could not broadcast news via socket", error);
      }

      logger.info("Created news from Telegram message", {
        newsId: news.id,
        channel: news.channel,
        sentiment: news.sentiment,
      });
    } catch (error) {
      logger.error("Error creating news from message", error);
    }
  }

  private async getFileUrl(fileId: string): Promise<string | undefined> {
    try {
      const file = await this.bot.telegram.getFile(fileId);
      if (file.file_path) {
        return `https://api.telegram.org/file/bot${config.telegram.botToken}/${file.file_path}`;
      }
    } catch (error) {
      logger.error("Error getting file URL", error);
    }
    return undefined;
  }

  private extractTitle(text: string): string {
    // Extract first line or first sentence as title
    const lines = text.split("\n");
    const firstLine = lines[0].trim();

    if (firstLine.length > 100) {
      // If first line is too long, take first sentence
      const sentences = firstLine.split(/[.!?]/);
      return sentences[0].trim().substring(0, 100);
    }

    return firstLine.substring(0, 100);
  }

  private async extractLocation(
    text: string,
  ): Promise<
    | { lat: number; lng: number; name: string; city: string; country: string }
    | undefined
  > {
    // Basic location extraction using common Persian/English location patterns
    const locationPatterns = [
      /(?:در|in)\s+([آ-ی\w\s]+?)(?:\s|$|،|,)/gi,
      /([آ-ی\w\s]+?)(?:\s*:\s*|\s*-\s*)/gi,
    ];

    for (const pattern of locationPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const locationName = match.replace(/^(در|in)\s+/i, "").trim();
          if (locationName.length > 2 && locationName.length < 50) {
            // Try to geocode the location
            const coordinates = await this.geocodeLocation(locationName);
            if (coordinates) {
              return {
                ...coordinates,
                name: locationName,
                city: locationName,
                country: "Iran", // Default for Persian content
              };
            }
          }
        }
      }
    }

    return undefined;
  }

  private async geocodeLocation(
    locationName: string,
  ): Promise<{ lat: number; lng: number } | undefined> {
    try {
      // This is a placeholder - you should implement actual geocoding
      // You can use services like OpenStreetMap Nominatim, Google Geocoding API, etc.

      // For now, return some sample coordinates for major Iranian cities
      const iranCities: Record<string, { lat: number; lng: number }> = {
        تهران: { lat: 35.6892, lng: 51.389 },
        اصفهان: { lat: 32.6546, lng: 51.668 },
        مشهد: { lat: 36.2605, lng: 59.6168 },
        شیراز: { lat: 29.5918, lng: 52.5837 },
        تبریز: { lat: 38.0962, lng: 46.2738 },
      };

      const normalizedName = locationName.toLowerCase().trim();
      for (const [city, coords] of Object.entries(iranCities)) {
        if (normalizedName.includes(city) || city.includes(normalizedName)) {
          return coords;
        }
      }

      return undefined;
    } catch (error) {
      logger.error("Geocoding error", error);
      return undefined;
    }
  }

  private async classifyTopic(text: string): Promise<string> {
    // Basic topic classification using keywords
    const topicKeywords = {
      politics: [
        "سیاسی",
        "دولت",
        "وزیر",
        "مجلس",
        "انتخابات",
        "political",
        "government",
        "minister",
      ],
      economy: [
        "اقتصاد",
        "بازار",
        "قیمت",
        "تورم",
        "ارز",
        "economy",
        "market",
        "price",
        "inflation",
      ],
      sports: [
        "ورزش",
        "فوتبال",
        "بازی",
        "تیم",
        "sports",
        "football",
        "game",
        "team",
      ],
      health: [
        "بهداشت",
        "درمان",
        "بیمارستان",
        "پزشک",
        "health",
        "medical",
        "hospital",
        "doctor",
      ],
      accident: [
        "حادثه",
        "تصادف",
        "آتش‌سوزی",
        "زلزله",
        "accident",
        "crash",
        "fire",
        "earthquake",
      ],
      social: ["اجتماعی", "فرهنگ", "جامعه", "social", "culture", "society"],
    };

    const lowerText = text.toLowerCase();

    for (const [topic, keywords] of Object.entries(topicKeywords)) {
      for (const keyword of keywords) {
        if (lowerText.includes(keyword.toLowerCase())) {
          return topic;
        }
      }
    }

    return "social"; // Default topic
  }

  private calculateEngagementScore(message: any): number {
    // Basic engagement calculation
    let score = 100; // Base score

    // Add points for views (if available)
    if (message.views) {
      score += Math.min(message.views / 10, 1000);
    }

    // Add points for forwards
    if (message.forwards) {
      score += message.forwards * 5;
    }

    // Add points for replies
    if (message.reply_to_message) {
      score += 50;
    }

    return Math.round(score);
  }

  private extractKeywords(text: string): string[] {
    // Basic keyword extraction
    const words = text
      .toLowerCase()
      .replace(/[^\w\s\u0600-\u06FF]/g, " ") // Keep Persian and English characters
      .split(/\s+/)
      .filter((word) => word.length > 2);

    // Remove common stop words
    const stopWords = new Set([
      "در",
      "به",
      "از",
      "که",
      "این",
      "آن",
      "با",
      "برای",
      "تا",
      "و",
      "یا",
      "the",
      "a",
      "an",
      "and",
      "or",
      "but",
      "in",
      "on",
      "at",
      "to",
      "for",
      "of",
      "with",
      "by",
    ]);

    const keywords = words.filter((word) => !stopWords.has(word)).slice(0, 10); // Limit to 10 keywords

    return keywords;
  }

  public async startWebhook(webhookUrl: string) {
    try {
      await this.bot.telegram.setWebhook(webhookUrl);
      logger.info("Telegram webhook set", { webhookUrl });
      this.isRunning = true;
    } catch (error) {
      logger.error("Failed to set Telegram webhook", error);
      throw error;
    }
  }

  public async startPolling() {
    try {
      await this.bot.launch();
      logger.info("Telegram bot started with polling");
      this.isRunning = true;
    } catch (error) {
      logger.error("Failed to start Telegram bot", error);
      throw error;
    }
  }

  public async stop() {
    try {
      this.bot.stop();
      this.isRunning = false;
      logger.info("Telegram bot stopped");
    } catch (error) {
      logger.error("Error stopping Telegram bot", error);
    }
  }

  public isActive(): boolean {
    return this.isRunning;
  }

  // Get webhook info
  public async getWebhookInfo() {
    try {
      return await this.bot.telegram.getWebhookInfo();
    } catch (error) {
      logger.error("Error getting webhook info", error);
      return null;
    }
  }

  // Process webhook update manually
  public async processUpdate(update: any) {
    try {
      await this.bot.handleUpdate(update);
    } catch (error) {
      logger.error("Error processing webhook update", error);
    }
  }
}
