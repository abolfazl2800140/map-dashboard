import { logger } from "../utils/logger.js";
import analysisService from "./analysisService.js";

/**
 * سرویس batch processing برای تحلیل اخبار
 * اخبار رو جمع می‌کنه و هر چند دقیقه یکبار یکجا تحلیل می‌کنه
 */
class NewsBatchAnalyzer {
  private pendingNewsIds: Set<string> = new Set();
  private batchInterval: NodeJS.Timeout | null = null;
  private readonly BATCH_INTERVAL_MS = 2 * 60 * 1000; // 2 دقیقه
  private readonly MAX_BATCH_SIZE = 50; // حداکثر تعداد اخبار در هر batch

  /**
   * شروع batch processor
   */
  start() {
    if (this.batchInterval) {
      logger.warn("Batch analyzer already running");
      return;
    }

    this.batchInterval = setInterval(() => {
      this.processBatch();
    }, this.BATCH_INTERVAL_MS);

    logger.info("News batch analyzer started", {
      intervalMinutes: this.BATCH_INTERVAL_MS / 60000,
    });
  }

  /**
   * توقف batch processor
   */
  stop() {
    if (this.batchInterval) {
      clearInterval(this.batchInterval);
      this.batchInterval = null;
      logger.info("News batch analyzer stopped");
    }

    // پردازش اخبار باقی‌مانده
    if (this.pendingNewsIds.size > 0) {
      this.processBatch();
    }
  }

  /**
   * اضافه کردن خبر به صف تحلیل
   */
  addNews(newsId: string) {
    this.pendingNewsIds.add(newsId);
    logger.debug("News added to analysis queue", {
      newsId,
      queueSize: this.pendingNewsIds.size,
    });

    // اگر تعداد اخبار به حد maximum رسید، فوری پردازش کن
    if (this.pendingNewsIds.size >= this.MAX_BATCH_SIZE) {
      logger.info("Batch size limit reached, processing immediately");
      this.processBatch();
    }
  }

  /**
   * اضافه کردن چند خبر یکجا
   */
  addMultipleNews(newsIds: string[]) {
    newsIds.forEach((id) => this.pendingNewsIds.add(id));
    logger.debug("Multiple news added to analysis queue", {
      count: newsIds.length,
      queueSize: this.pendingNewsIds.size,
    });

    if (this.pendingNewsIds.size >= this.MAX_BATCH_SIZE) {
      this.processBatch();
    }
  }

  /**
   * پردازش batch فعلی
   */
  private async processBatch() {
    if (this.pendingNewsIds.size === 0) {
      return;
    }

    const newsIds = Array.from(this.pendingNewsIds);
    this.pendingNewsIds.clear();

    logger.info("Processing news batch", { count: newsIds.length });

    try {
      await analysisService.analyzeAndSaveNews(newsIds);
      logger.info("Batch analysis completed successfully", {
        count: newsIds.length,
      });
    } catch (error) {
      logger.error("Batch analysis failed", { error, count: newsIds.length });
      // در صورت خطا، اخبار رو دوباره به صف اضافه نمی‌کنیم
      // چون ممکنه مشکل از API باشه و باعث loop بشه
    }
  }

  /**
   * پردازش فوری اخبار موجود در صف
   */
  async processImmediately() {
    await this.processBatch();
  }

  /**
   * دریافت تعداد اخبار در صف
   */
  getQueueSize(): number {
    return this.pendingNewsIds.size;
  }
}

export default new NewsBatchAnalyzer();
