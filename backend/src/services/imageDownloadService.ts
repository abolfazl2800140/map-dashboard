import { db } from "../database/connection.js";
import { imageProxyService } from "./imageProxyService.js";
import { logger } from "../utils/logger.js";

export class ImageDownloadService {
  private isRunning: boolean = false;
  private intervalId: NodeJS.Timeout | null = null;

  start(intervalMinutes: number = 5): void {
    if (this.isRunning) {
      logger.warn("Image download service is already running");
      return;
    }

    this.isRunning = true;
    logger.info("Starting image download service", {
      intervalMinutes,
    });

    // Run immediately
    this.downloadPendingImages();

    // Schedule periodic downloads
    this.intervalId = setInterval(
      () => {
        this.downloadPendingImages();
      },
      intervalMinutes * 60 * 1000,
    );
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    logger.info("Image download service stopped");
  }

  private async downloadPendingImages(): Promise<void> {
    try {
      logger.info("Starting image download batch");

      // Get news with external image URLs (not cached yet)
      const result = await db.query(`
        SELECT id, image_url 
        FROM news 
        WHERE image_url IS NOT NULL 
          AND image_url != ''
          AND image_url LIKE 'http%'
          AND (cached_image_url IS NULL OR cached_image_url = '')
        LIMIT 20
      `);

      if (result.rows.length === 0) {
        logger.debug("No pending images to download");
        return;
      }

      logger.info("Found pending images", { count: result.rows.length });

      let successCount = 0;
      let failCount = 0;

      for (const row of result.rows) {
        try {
          const cachedPath = await imageProxyService.downloadAndCacheImage(
            row.image_url,
          );

          if (cachedPath) {
            // Update database with cached URL
            await db.query(
              "UPDATE news SET cached_image_url = $1 WHERE id = $2",
              [cachedPath, row.id],
            );
            successCount++;
            logger.debug("Image cached and updated", {
              newsId: row.id,
              cachedPath,
            });
          } else {
            failCount++;
          }
        } catch (error: any) {
          logger.error("Failed to process image", {
            newsId: row.id,
            error: error.message,
          });
          failCount++;
        }

        // Small delay to avoid overwhelming the server
        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      logger.info("Image download batch completed", {
        total: result.rows.length,
        success: successCount,
        failed: failCount,
      });

      // Clean old cache periodically
      if (Math.random() < 0.1) {
        // 10% chance
        await imageProxyService.cleanOldCache();
      }
    } catch (error: any) {
      logger.error("Image download service error", {
        error: error.message,
      });
    }
  }

  async downloadImagesForNews(newsIds: string[]): Promise<void> {
    logger.info("Downloading images for specific news", {
      count: newsIds.length,
    });

    for (const newsId of newsIds) {
      try {
        const result = await db.query(
          "SELECT image_url FROM news WHERE id = $1",
          [newsId],
        );

        if (result.rows.length > 0 && result.rows[0].image_url) {
          const cachedPath = await imageProxyService.downloadAndCacheImage(
            result.rows[0].image_url,
          );

          if (cachedPath) {
            await db.query(
              "UPDATE news SET cached_image_url = $1 WHERE id = $2",
              [cachedPath, newsId],
            );
          }
        }
      } catch (error: any) {
        logger.error("Failed to download image for news", {
          newsId,
          error: error.message,
        });
      }
    }
  }
}

export const imageDownloadService = new ImageDownloadService();
