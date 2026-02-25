import axios from "axios";
import { parseStringPromise } from "xml2js";
import https from "https";
import { logger } from "../utils/logger.js";
import { NewsService } from "./newsService.js";
import { getSocketService } from "./socketService.js";
import { NewsItem } from "../types/index.js";

export class RSSCrawler {
  private newsService: NewsService;
  private httpsAgent: https.Agent;

  constructor() {
    this.newsService = new NewsService();
    this.httpsAgent = new https.Agent({
      rejectUnauthorized: false, // Ignore SSL certificate errors
    });
  }

  async crawlRSSFeed(feedUrl: string, sourceName: string): Promise<number> {
    try {
      logger.info("Starting RSS crawl", { feedUrl, sourceName });

      // Fetch RSS feed with retry logic
      let xmlData: string;
      let retryCount = 0;
      const maxRetries = 3;

      while (retryCount <= maxRetries) {
        try {
          const response = await axios.get(feedUrl, {
            timeout: 30000,
            headers: {
              "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
              Accept: "application/rss+xml, application/xml, text/xml, */*",
              "Accept-Encoding": "gzip, deflate",
              "Accept-Language": "fa-IR,fa;q=0.9,en-US;q=0.8,en;q=0.7",
            },
            httpsAgent: this.httpsAgent,
            responseType: "text",
          });

          xmlData = response.data;
          break;
        } catch (error: any) {
          retryCount++;
          if (retryCount > maxRetries) {
            throw error;
          }
          logger.warn(`RSS crawl retry ${retryCount}/${maxRetries}`, {
            feedUrl,
            error: error.message,
          });
          await new Promise((resolve) =>
            setTimeout(resolve, 2000 * retryCount),
          );
        }
      }

      if (!xmlData!) {
        throw new Error("Failed to fetch RSS feed after retries");
      }

      // Parse XML
      const parsedData = await parseStringPromise(xmlData, {
        trim: true,
        normalize: true,
        normalizeTags: true,
        explicitArray: false,
        mergeAttrs: true,
      });

      // Extract items from RSS structure
      const items = this.extractItems(parsedData);

      if (!items || items.length === 0) {
        logger.warn("No items found in RSS feed", { feedUrl });
        return 0;
      }

      let savedCount = 0;

      // Process each item and save immediately
      for (const item of items) {
        try {
          const newsData = await this.prepareNewsData(
            item,
            sourceName,
            feedUrl,
          );

          if (newsData) {
            // Save raw news with status = 'pending'
            const news = await this.newsService.createNews({
              ...newsData,
              status: "pending",
              sentiment: "neutral",
              topic: "social",
              keywords: [],
            });

            savedCount++;

            // Broadcast to connected clients
            try {
              const socketService = getSocketService();
              socketService.broadcastNews(news);
            } catch (error) {
              logger.warn("Could not broadcast news via socket", error);
            }

            logger.info("Created raw news from RSS feed", {
              newsId: news.id,
              source: sourceName,
              title: news.title,
              status: news.status,
            });

            // Push to analysis queue
            try {
              const { analysisQueue } =
                await import("../queue/analysis.queue.js");
              await analysisQueue.addJob(news.id);
              logger.info("News added to analysis queue", { newsId: news.id });
            } catch (queueError: any) {
              logger.error("Failed to add news to analysis queue", {
                newsId: news.id,
                error: queueError.message,
              });
            }
          }
        } catch (error: any) {
          // Check if it's a duplicate error
          if (error.code === "23505") {
            logger.debug("Duplicate news item, skipping", {
              title: item.title,
            });
          } else {
            logger.error("Error processing RSS item", {
              title: item.title,
              error: error.message,
            });
          }
        }
      }

      logger.info("RSS crawl completed", {
        feedUrl,
        totalItems: items.length,
        savedCount,
      });

      return savedCount;
    } catch (error: any) {
      logger.error("RSS crawl failed", {
        feedUrl,
        error: error.message,
        code: error.code,
      });
      throw error;
    }
  }

  private extractItems(parsedData: any): any[] {
    // Try different RSS structures
    if (parsedData.rss?.channel?.item) {
      const items = parsedData.rss.channel.item;
      return Array.isArray(items) ? items : [items];
    }

    if (parsedData.feed?.entry) {
      // Atom feed
      const entries = parsedData.feed.entry;
      return Array.isArray(entries) ? entries : [entries];
    }

    if (parsedData["rdf:rdf"]?.item) {
      // RSS 1.0
      const items = parsedData["rdf:rdf"].item;
      return Array.isArray(items) ? items : [items];
    }

    return [];
  }

  private async prepareNewsData(
    item: any,
    sourceName: string,
    feedUrl: string,
  ): Promise<any | null> {
    try {
      // Extract title (handle different formats)
      const title = (item.title?._ || item.title || "").trim();
      if (!title || title.length < 10) {
        return null;
      }

      // Extract description/content
      const description = this.stripHtml(
        item.description?._ ||
          item.description ||
          item["content:encoded"]?._ ||
          item["content:encoded"] ||
          item.summary?._ ||
          item.summary ||
          title,
      );

      if (description.length < 10) {
        return null;
      }

      // Extract link
      const link = item.link?._ || item.link || item.guid?._ || item.guid;

      // Extract image URL
      let imageUrl: string | undefined;
      if (item.enclosure?.url) {
        imageUrl = item.enclosure.url;
      } else if (item["media:content"]?.url) {
        imageUrl = item["media:content"].url;
      } else if (item["media:thumbnail"]?.url) {
        imageUrl = item["media:thumbnail"].url;
      }

      // Extract published date
      const pubDateStr =
        item.pubdate || item.pubDate || item.published || item.updated;
      const publishedAt = pubDateStr ? new Date(pubDateStr) : new Date();

      // Extract categories
      let categories: string[] = [];
      if (item.category) {
        if (Array.isArray(item.category)) {
          categories = item.category.map((c: any) =>
            typeof c === "string" ? c : c._ || c,
          );
        } else {
          categories = [
            typeof item.category === "string"
              ? item.category
              : item.category._ || item.category,
          ];
        }
      }

      const originalId = item.guid?._ || item.guid || link;

      // Check if news already exists
      const existingNews = await this.newsService.getNewsByOriginalId(
        originalId,
        "rss",
      );

      if (existingNews) {
        logger.debug("News already exists, skipping", {
          originalId,
        });
        return null;
      }

      // Prepare full content
      const fullContent =
        item["content:encoded"] || item.content || description;
      const content = this.stripHtml(fullContent);

      return {
        title,
        description,
        content,
        source: "rss",
        channel: sourceName,
        originalId,
        imageUrl,
        sourceUrl: link,
        publishedAt,
        metadata: {
          feedUrl,
          articleUrl: link,
          author: item.creator || item.author,
          categories,
        },
      };
    } catch (error) {
      logger.error("Error preparing RSS item", error);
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
}
