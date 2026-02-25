import axios from "axios";
import { logger } from "../utils/logger.js";
import { NewsService } from "./newsService.js";
import { getSocketService } from "./socketService.js";
import { NewsItem, NewsSource } from "../types/index.js";

interface CrawlResult {
  title: string;
  description: string;
  content?: string;
  imageUrl?: string;
  publishedAt?: Date;
  author?: string;
  url: string;
}

export class WebCrawler {
  private newsService: NewsService;
  private userAgent =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

  constructor() {
    this.newsService = new NewsService();
  }

  async crawlWebsite(url: string, sourceName: string): Promise<CrawlResult[]> {
    try {
      logger.info("Starting web crawl", { url, sourceName });

      const response = await axios.get(url, {
        headers: {
          "User-Agent": this.userAgent,
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "fa,en-US;q=0.9,en;q=0.8",
        },
        timeout: 30000,
        maxRedirects: 5,
      });

      const html = response.data;
      const articles = await this.extractArticles(html, url, sourceName);

      logger.info("Web crawl completed", {
        url,
        articlesFound: articles.length,
      });

      return articles;
    } catch (error: any) {
      logger.error("Web crawl failed", {
        url,
        error: error.message,
      });
      throw error;
    }
  }

  private async extractArticles(
    html: string,
    baseUrl: string,
    sourceName: string,
  ): Promise<CrawlResult[]> {
    const articles: CrawlResult[] = [];

    // Extract articles using common patterns
    const articlePatterns = [
      // Pattern 1: Look for article tags
      /<article[^>]*>([\s\S]*?)<\/article>/gi,
      // Pattern 2: Look for divs with article/news classes
      /<div[^>]*class="[^"]*(?:article|news|post|story)[^"]*"[^>]*>([\s\S]*?)<\/div>/gi,
    ];

    for (const pattern of articlePatterns) {
      const matches = html.matchAll(pattern);

      for (const match of matches) {
        const articleHtml = match[0];
        const article = this.parseArticle(articleHtml, baseUrl, sourceName);

        if (article && article.title && article.description) {
          articles.push(article);
        }
      }
    }

    // If no articles found with patterns, try to extract from meta tags
    if (articles.length === 0) {
      const metaArticle = this.extractFromMetaTags(html, baseUrl, sourceName);
      if (metaArticle) {
        articles.push(metaArticle);
      }
    }

    return articles;
  }

  private parseArticle(
    articleHtml: string,
    baseUrl: string,
    sourceName: string,
  ): CrawlResult | null {
    try {
      // Extract title
      const titleMatch =
        articleHtml.match(/<h[1-3][^>]*>(.*?)<\/h[1-3]>/i) ||
        articleHtml.match(/<a[^>]*class="[^"]*title[^"]*"[^>]*>(.*?)<\/a>/i);
      const title = titleMatch ? this.stripHtml(titleMatch[1]).trim() : "";

      // Extract description/content
      const descMatch =
        articleHtml.match(/<p[^>]*>(.*?)<\/p>/i) ||
        articleHtml.match(
          /<div[^>]*class="[^"]*(?:desc|summary|excerpt)[^"]*"[^>]*>(.*?)<\/div>/i,
        );
      const description = descMatch ? this.stripHtml(descMatch[1]).trim() : "";

      // Extract image
      const imgMatch = articleHtml.match(/<img[^>]*src="([^"]+)"/i);
      let imageUrl = imgMatch ? imgMatch[1] : undefined;
      if (imageUrl && !imageUrl.startsWith("http")) {
        imageUrl = new URL(imageUrl, baseUrl).href;
      }

      // Extract link
      const linkMatch = articleHtml.match(/<a[^>]*href="([^"]+)"/i);
      let articleUrl = linkMatch ? linkMatch[1] : baseUrl;
      if (articleUrl && !articleUrl.startsWith("http")) {
        articleUrl = new URL(articleUrl, baseUrl).href;
      }

      if (!title || title.length < 10) {
        return null;
      }

      return {
        title,
        description: description || title,
        imageUrl,
        url: articleUrl,
        publishedAt: new Date(),
      };
    } catch (error) {
      logger.error("Error parsing article", error);
      return null;
    }
  }

  private extractFromMetaTags(
    html: string,
    baseUrl: string,
    sourceName: string,
  ): CrawlResult | null {
    try {
      // Extract Open Graph tags
      const ogTitle = this.extractMetaContent(html, 'property="og:title"');
      const ogDescription = this.extractMetaContent(
        html,
        'property="og:description"',
      );
      const ogImage = this.extractMetaContent(html, 'property="og:image"');

      // Extract Twitter Card tags
      const twitterTitle = this.extractMetaContent(
        html,
        'name="twitter:title"',
      );
      const twitterDescription = this.extractMetaContent(
        html,
        'name="twitter:description"',
      );
      const twitterImage = this.extractMetaContent(
        html,
        'name="twitter:image"',
      );

      // Extract standard meta tags
      const metaDescription = this.extractMetaContent(
        html,
        'name="description"',
      );

      const title = ogTitle || twitterTitle || this.extractTitle(html);
      const description =
        ogDescription || twitterDescription || metaDescription;
      const imageUrl = ogImage || twitterImage;

      if (!title || title.length < 10) {
        return null;
      }

      return {
        title,
        description: description || title,
        imageUrl,
        url: baseUrl,
        publishedAt: new Date(),
      };
    } catch (error) {
      logger.error("Error extracting from meta tags", error);
      return null;
    }
  }

  private extractMetaContent(html: string, attribute: string): string {
    const regex = new RegExp(
      `<meta[^>]*${attribute}[^>]*content="([^"]+)"`,
      "i",
    );
    const match = html.match(regex);
    return match ? this.stripHtml(match[1]) : "";
  }

  private extractTitle(html: string): string {
    const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i);
    return titleMatch ? this.stripHtml(titleMatch[1]).trim() : "";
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

  async crawlAndSaveNews(
    url: string,
    sourceName: string,
    sourceType: NewsSource = "website",
  ): Promise<number> {
    try {
      const articles = await this.crawlWebsite(url, sourceName);
      let savedCount = 0;
      const savedNewsIds: string[] = [];

      for (const article of articles) {
        try {
          // Create news item
          const newsData: Partial<NewsItem> = {
            title: article.title,
            description: article.description,
            content: article.content,
            source: sourceType,
            channel: sourceName,
            originalId: article.url,
            sentiment: "neutral",
            topic: "social", // Default topic
            imageUrl: article.imageUrl,
            sourceUrl: article.url,
            publishedAt: article.publishedAt || new Date(),
            keywords: [],
            metadata: {
              crawledUrl: url,
              articleUrl: article.url,
            },
          };

          // Save to database
          const news = await this.newsService.createNews(newsData);
          savedNewsIds.push(news.id);

          // Broadcast to connected clients
          try {
            const socketService = getSocketService();
            socketService.broadcastNews(news);
          } catch (error) {
            logger.warn("Could not broadcast news via socket", error);
          }

          savedCount++;

          logger.info("Created news from web crawl", {
            newsId: news.id,
            source: sourceName,
            title: news.title,
          });
        } catch (error: any) {
          logger.error("Error saving article", {
            title: article.title,
            error: error.message,
          });
        }
      }

      // تحلیل همه اخبار جدید یکجا
      if (savedNewsIds.length > 0) {
        try {
          const analysisService = (await import("./analysisService.js"))
            .default;
          await analysisService.analyzeAndSaveNews(savedNewsIds);
          logger.info("News analysis completed for web crawl", {
            count: savedNewsIds.length,
          });
        } catch (error) {
          logger.error("Failed to analyze news from web crawl", { error });
        }
      }

      return savedCount;
    } catch (error) {
      logger.error("Error in crawlAndSaveNews", error);
      throw error;
    }
  }

  private async classifyTopic(text: string): Promise<string> {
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

    return "social";
  }

  private extractKeywords(text: string): string[] {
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

    const keywords = words.filter((word) => !stopWords.has(word)).slice(0, 10);

    return keywords;
  }
}
