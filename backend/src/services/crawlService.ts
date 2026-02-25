import { db } from "../database/connection.js";
import { CrawlSource } from "../types/index.js";
import { logger } from "../utils/logger.js";
import { TelegramCrawler } from "./telegramCrawler.js";
import { RSSCrawler } from "./rssCrawler.js";
import { WebCrawler } from "./webCrawler.js";
import cron from "node-cron";

export class CrawlService {
  private telegramCrawler: TelegramCrawler | null = null;
  private rssCrawler: RSSCrawler;
  private webCrawler: WebCrawler;
  private crawlIntervals: Map<string, NodeJS.Timeout> = new Map();
  private isRunning = false;

  constructor() {
    this.rssCrawler = new RSSCrawler();
    this.webCrawler = new WebCrawler();
    this.initializeTelegramCrawler();
    // شروع خودکار crawling
    this.autoStartCrawling();
  }

  private async autoStartCrawling() {
    try {
      // صبر کنیم تا دیتابیس آماده بشه
      setTimeout(async () => {
        await this.startCrawling();
        logger.info("Auto-started crawling on service initialization");
      }, 2000);
    } catch (error) {
      logger.error("Failed to auto-start crawling", error);
    }
  }

  private async initializeTelegramCrawler() {
    try {
      this.telegramCrawler = new TelegramCrawler();
      logger.info("Telegram crawler initialized");
    } catch (error) {
      logger.error("Failed to initialize Telegram crawler", error);
    }
  }

  async getCrawlSources(): Promise<CrawlSource[]> {
    const query = `
      SELECT id, name, type, url, channel_id, is_active, last_crawled_at,
             crawl_interval_minutes, metadata, created_at, updated_at
      FROM crawl_sources
      ORDER BY created_at DESC
    `;

    const result = await db.query(query);
    return result.rows.map(this.mapRowToCrawlSource);
  }

  async createCrawlSource(
    sourceData: Partial<CrawlSource>,
  ): Promise<CrawlSource> {
    const query = `
      INSERT INTO crawl_sources (name, type, url, channel_id, is_active, crawl_interval_minutes, metadata)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;

    const params = [
      sourceData.name,
      sourceData.type,
      sourceData.url,
      sourceData.channelId,
      true, // همیشه فعال
      sourceData.crawlIntervalMinutes || 15,
      JSON.stringify(sourceData.metadata || {}),
    ];

    const result = await db.query(query, params);
    const source = this.mapRowToCrawlSource(result.rows[0]);

    // به محض اضافه شدن، schedule کن
    if (this.isRunning) {
      this.scheduleCrawlSource(source);
      // یک crawl فوری هم انجام بده
      this.crawlSource(source).catch((error) => {
        logger.error("Initial crawl failed", { sourceId: source.id, error });
      });
    }

    logger.info("Crawl source created and scheduled", {
      sourceId: source.id,
      name: source.name,
    });

    return source;
  }

  async updateCrawlSource(
    id: string,
    sourceData: Partial<CrawlSource>,
  ): Promise<CrawlSource | null> {
    const updates: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (sourceData.name !== undefined) {
      updates.push(`name = $${paramIndex}`);
      params.push(sourceData.name);
      paramIndex++;
    }

    if (sourceData.url !== undefined) {
      updates.push(`url = $${paramIndex}`);
      params.push(sourceData.url);
      paramIndex++;
    }

    if (sourceData.channelId !== undefined) {
      updates.push(`channel_id = $${paramIndex}`);
      params.push(sourceData.channelId);
      paramIndex++;
    }

    if (sourceData.isActive !== undefined) {
      updates.push(`is_active = $${paramIndex}`);
      params.push(sourceData.isActive);
      paramIndex++;
    }

    if (sourceData.crawlIntervalMinutes !== undefined) {
      updates.push(`crawl_interval_minutes = $${paramIndex}`);
      params.push(sourceData.crawlIntervalMinutes);
      paramIndex++;
    }

    if (sourceData.metadata !== undefined) {
      updates.push(`metadata = $${paramIndex}`);
      params.push(JSON.stringify(sourceData.metadata));
      paramIndex++;
    }

    if (updates.length === 0) {
      return this.getCrawlSourceById(id);
    }

    const query = `
      UPDATE crawl_sources 
      SET ${updates.join(", ")}, updated_at = NOW()
      WHERE id = $${paramIndex}
      RETURNING *
    `;
    params.push(id);

    const result = await db.query(query, params);

    if (result.rows.length === 0) {
      return null;
    }

    const source = this.mapRowToCrawlSource(result.rows[0]);

    // Reschedule if needed
    if (this.isRunning) {
      this.unscheduleCrawlSource(id);
      if (source.isActive) {
        this.scheduleCrawlSource(source);
      }
    }

    return source;
  }

  async deleteCrawlSource(id: string): Promise<boolean> {
    // Unschedule first
    this.unscheduleCrawlSource(id);

    const query = "DELETE FROM crawl_sources WHERE id = $1";
    const result = await db.query(query, [id]);
    return result.rowCount > 0;
  }

  async startCrawling(): Promise<void> {
    if (this.isRunning) {
      logger.warn("Crawling is already running");
      return;
    }

    try {
      // Start Telegram crawler
      if (this.telegramCrawler) {
        await this.telegramCrawler.startPolling();
      }

      // Get all active sources
      const sources = await this.getCrawlSources();
      const activeSources = sources.filter((s) => s.isActive);

      // Schedule batch crawling for all sources together
      this.scheduleBatchCrawl(activeSources);

      this.isRunning = true;
      logger.info("Crawling started successfully");
    } catch (error) {
      logger.error("Failed to start crawling", error);
      throw error;
    }
  }

  async stopCrawling(): Promise<void> {
    if (!this.isRunning) {
      logger.warn("Crawling is not running");
      return;
    }

    try {
      // Stop Telegram crawler
      if (this.telegramCrawler) {
        await this.telegramCrawler.stop();
      }

      // Stop all intervals
      for (const [sourceId, interval] of this.crawlIntervals) {
        clearInterval(interval);
        this.crawlIntervals.delete(sourceId);
      }

      this.isRunning = false;
      logger.info("Crawling stopped successfully");
    } catch (error) {
      logger.error("Failed to stop crawling", error);
      throw error;
    }
  }

  async getCrawlingStatus() {
    const sources = await this.getCrawlSources();
    const activeSources = sources.filter((s) => s.isActive);
    const scheduledJobs = this.crawlIntervals.size;

    return {
      isRunning: this.isRunning,
      totalSources: sources.length,
      activeSources: activeSources.length,
      scheduledJobs,
      telegramCrawlerActive: this.telegramCrawler?.isActive() || false,
      sources: sources.map((source) => ({
        id: source.id,
        name: source.name,
        type: source.type,
        isActive: source.isActive,
        lastCrawledAt: source.lastCrawledAt,
        isScheduled: this.crawlIntervals.has(source.id),
      })),
    };
  }

  async triggerManualCrawl(sourceId?: string) {
    if (sourceId) {
      const source = await this.getCrawlSourceById(sourceId);
      if (!source) {
        throw new Error("Crawl source not found");
      }
      return this.crawlSource(source);
    } else {
      // Crawl all active sources
      const sources = await this.getCrawlSources();
      const activeSources = sources.filter((s) => s.isActive);

      const results = await Promise.allSettled(
        activeSources.map((source) => this.crawlSource(source)),
      );

      return {
        total: activeSources.length,
        successful: results.filter((r) => r.status === "fulfilled").length,
        failed: results.filter((r) => r.status === "rejected").length,
      };
    }
  }

  private async getCrawlSourceById(id: string): Promise<CrawlSource | null> {
    const query = `
      SELECT id, name, type, url, channel_id, is_active, last_crawled_at,
             crawl_interval_minutes, metadata, created_at, updated_at
      FROM crawl_sources
      WHERE id = $1
    `;

    const result = await db.query(query, [id]);

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToCrawlSource(result.rows[0]);
  }

  private scheduleBatchCrawl(sources: CrawlSource[]) {
    if (sources.length === 0) return;

    // استفاده از کمترین interval از بین همه sources
    const minInterval = Math.min(...sources.map((s) => s.crawlIntervalMinutes));
    const intervalMs = minInterval * 60 * 1000;

    // اجرای فوری برای اولین بار
    this.crawlAllSources(sources).catch((error) => {
      logger.error("Initial batch crawl failed", { error });
    });

    // زمان‌بندی crawl دوره‌ای
    const interval = setInterval(async () => {
      try {
        await this.crawlAllSources(sources);
      } catch (error) {
        logger.error("Scheduled batch crawl failed", { error });
      }
    }, intervalMs);

    // ذخیره interval با یک کلید مشترک
    this.crawlIntervals.set("batch-crawl", interval);

    logger.info("Batch crawl scheduled", {
      sourcesCount: sources.length,
      intervalMinutes: minInterval,
    });
  }

  private async crawlAllSources(sources: CrawlSource[]): Promise<void> {
    logger.info("Starting batch crawl for all sources", {
      count: sources.length,
    });

    // همه sources را همزمان crawl می‌کنیم
    const crawlPromises = sources.map((source) =>
      this.crawlSource(source).catch((error) => {
        logger.error("Crawl failed for source", {
          sourceId: source.id,
          name: source.name,
          error,
        });
        return null;
      }),
    );

    await Promise.all(crawlPromises);

    logger.info("Batch crawl completed for all sources");
  }

  private scheduleCrawlSource(source: CrawlSource) {
    const intervalMs = source.crawlIntervalMinutes * 60 * 1000;

    // Run immediately first
    this.crawlSource(source).catch((error) => {
      logger.error("Initial crawl failed", {
        sourceId: source.id,
        error,
      });
    });

    // Then schedule recurring crawls
    const interval = setInterval(async () => {
      try {
        await this.crawlSource(source);
      } catch (error) {
        logger.error("Scheduled crawl failed", {
          sourceId: source.id,
          error,
        });
      }
    }, intervalMs);

    this.crawlIntervals.set(source.id, interval);

    logger.info("Crawl source scheduled", {
      sourceId: source.id,
      name: source.name,
      interval: source.crawlIntervalMinutes,
    });
  }

  private unscheduleCrawlSource(sourceId: string) {
    const interval = this.crawlIntervals.get(sourceId);
    if (interval) {
      clearInterval(interval);
      this.crawlIntervals.delete(sourceId);
      logger.info("Crawl source unscheduled", { sourceId });
    }
  }

  private async crawlSource(source: CrawlSource) {
    logger.info("Starting crawl", {
      sourceId: source.id,
      name: source.name,
      type: source.type,
    });

    try {
      let crawledCount = 0;

      switch (source.type) {
        case "telegram":
          crawledCount = await this.crawlTelegramSource(source);
          break;
        case "rss":
          crawledCount = await this.crawlRSSSource(source);
          break;
        case "website":
        case "web":
          crawledCount = await this.crawlWebSource(source);
          break;
        default:
          throw new Error(`Unsupported source type: ${source.type}`);
      }

      // Update last crawled timestamp
      await db.query(
        "UPDATE crawl_sources SET last_crawled_at = NOW() WHERE id = $1",
        [source.id],
      );

      logger.info("Crawl completed", {
        sourceId: source.id,
        name: source.name,
        crawledCount,
      });

      return { sourceId: source.id, crawledCount };
    } catch (error) {
      logger.error("Crawl failed", { sourceId: source.id, error });
      throw error;
    }
  }

  private async crawlTelegramSource(source: CrawlSource): Promise<number> {
    // Telegram crawling is handled by the TelegramCrawler service
    // This is just a placeholder for manual triggers
    logger.info("Telegram source crawl triggered", { sourceId: source.id });
    return 0;
  }

  private async crawlRSSSource(source: CrawlSource): Promise<number> {
    if (!source.url) {
      throw new Error("RSS source requires a URL");
    }

    const savedCount = await this.rssCrawler.crawlRSSFeed(
      source.url,
      source.name,
    );

    return savedCount;
  }

  private async crawlWebSource(source: CrawlSource): Promise<number> {
    if (!source.url) {
      throw new Error("Web source requires a URL");
    }

    const savedCount = await this.webCrawler.crawlAndSaveNews(
      source.url,
      source.name,
      "website",
    );

    return savedCount;
  }

  private mapRowToCrawlSource(row: any): CrawlSource {
    return {
      id: row.id,
      name: row.name,
      type: row.type,
      url: row.url,
      channelId: row.channel_id,
      isActive: row.is_active,
      lastCrawledAt: row.last_crawled_at
        ? new Date(row.last_crawled_at)
        : undefined,
      crawlIntervalMinutes: row.crawl_interval_minutes,
      metadata: row.metadata || {},
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}
