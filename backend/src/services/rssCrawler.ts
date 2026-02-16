import Parser from "rss-parser";
import { logger } from "../utils/logger.js";
import { NewsService } from "./newsService.js";
import { getSocketService } from "./socketService.js";
import { NewsItem } from "../types/index.js";

interface RSSItem {
  title?: string;
  link?: string;
  pubDate?: string;
  content?: string;
  contentSnippet?: string;
  guid?: string;
  categories?: string[];
  creator?: string;
  enclosure?: {
    url: string;
    type: string;
  };
}

export class RSSCrawler {
  private parser: Parser;
  private newsService: NewsService;

  constructor() {
    this.parser = new Parser({
      customFields: {
        item: [
          ["media:content", "mediaContent"],
          ["media:thumbnail", "mediaThumbnail"],
          ["description", "description"],
          ["content:encoded", "contentEncoded"],
        ],
      },
    });
    this.newsService = new NewsService();
  }

  async crawlRSSFeed(feedUrl: string, sourceName: string): Promise<number> {
    try {
      logger.info("Starting RSS crawl", { feedUrl, sourceName });

      const feed = await this.parser.parseURL(feedUrl);
      let savedCount = 0;

      for (const item of feed.items) {
        try {
          const newsItem = await this.processRSSItem(
            item as RSSItem,
            sourceName,
            feedUrl,
          );

          if (newsItem) {
            savedCount++;
          }
        } catch (error: any) {
          logger.error("Error processing RSS item", {
            title: item.title,
            error: error.message,
          });
        }
      }

      logger.info("RSS crawl completed", {
        feedUrl,
        totalItems: feed.items.length,
        savedCount,
      });

      return savedCount;
    } catch (error: any) {
      logger.error("RSS crawl failed", {
        feedUrl,
        error: error.message,
      });
      throw error;
    }
  }

  private async processRSSItem(
    item: RSSItem,
    sourceName: string,
    feedUrl: string,
  ): Promise<NewsItem | null> {
    try {
      // Extract title
      const title = item.title?.trim();
      if (!title || title.length < 10) {
        return null;
      }

      // Extract description/content
      const description = this.stripHtml(
        item.contentSnippet || item.content || item.title || "",
      );

      if (description.length < 10) {
        return null;
      }

      // Extract image URL
      let imageUrl: string | undefined;
      if (item.enclosure?.url) {
        imageUrl = item.enclosure.url;
      } else if ((item as any).mediaContent?.$?.url) {
        imageUrl = (item as any).mediaContent.$.url;
      } else if ((item as any).mediaThumbnail?.$?.url) {
        imageUrl = (item as any).mediaThumbnail.$.url;
      }

      // Extract published date
      const publishedAt = item.pubDate ? new Date(item.pubDate) : new Date();

      // Analyze sentiment
      const sentimentResult =
        await this.newsService.analyzeSentiment(description);

      // Classify topic
      const topic = await this.classifyTopic(description, item.categories);

      // Extract keywords
      const keywords = this.extractKeywords(description, item.categories);

      // Create news item
      const newsData: Partial<NewsItem> = {
        title,
        description,
        content: item.content,
        source: "rss",
        channel: sourceName,
        originalId: item.guid || item.link,
        sentiment: sentimentResult.sentiment,
        topic: topic as any,
        imageUrl,
        sourceUrl: item.link, // لینک اصلی خبر
        publishedAt,
        keywords,
        metadata: {
          feedUrl,
          articleUrl: item.link,
          author: item.creator,
          categories: item.categories,
          sentimentScore: sentimentResult.score,
          sentimentConfidence: sentimentResult.confidence,
        },
      };

      // Check if news already exists
      const existingNews = await this.newsService.getNewsByOriginalId(
        newsData.originalId!,
        newsData.source!,
      );

      if (existingNews) {
        logger.debug("News already exists, skipping", {
          originalId: newsData.originalId,
        });
        return null;
      }

      // Save to database
      const news = await this.newsService.createNews(newsData);

      // Broadcast to connected clients
      try {
        const socketService = getSocketService();
        socketService.broadcastNews(news);
      } catch (error) {
        logger.warn("Could not broadcast news via socket", error);
      }

      logger.info("Created news from RSS feed", {
        newsId: news.id,
        source: sourceName,
        title: news.title,
      });

      return news;
    } catch (error) {
      logger.error("Error processing RSS item", error);
      return null;
    }
  }

  private stripHtml(html: string): string {
    return html
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, " ")
      .trim();
  }

  private async classifyTopic(
    text: string,
    categories?: string[],
  ): Promise<string> {
    // First check RSS categories
    if (categories && categories.length > 0) {
      const categoryMap: Record<string, string> = {
        politics: "politics",
        سیاسی: "politics",
        economy: "economy",
        اقتصاد: "economy",
        sports: "sports",
        ورزش: "sports",
        health: "health",
        بهداشت: "health",
        technology: "technology",
        فناوری: "technology",
        science: "science",
        علم: "science",
        culture: "culture",
        فرهنگ: "culture",
      };

      for (const category of categories) {
        // اطمینان از اینکه category یک string است
        if (typeof category === "string") {
          const lowerCategory = category.toLowerCase();
          for (const [key, value] of Object.entries(categoryMap)) {
            if (lowerCategory.includes(key)) {
              return value;
            }
          }
        }
      }
    }

    // Fallback to keyword-based classification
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
      technology: [
        "فناوری",
        "تکنولوژی",
        "نرم‌افزار",
        "technology",
        "software",
        "digital",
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

    return "social";
  }

  private extractKeywords(text: string, categories?: string[]): string[] {
    const keywords: string[] = [];

    // Add categories as keywords
    if (categories) {
      keywords.push(...categories.slice(0, 3));
    }

    // Extract from text
    const words = text
      .toLowerCase()
      .replace(/[^\w\s\u0600-\u06FF]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 2);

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

    const textKeywords = words
      .filter((word) => !stopWords.has(word))
      .slice(0, 7);

    keywords.push(...textKeywords);

    return keywords.slice(0, 10);
  }
}
