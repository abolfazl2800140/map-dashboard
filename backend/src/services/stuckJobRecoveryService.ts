import { db } from "../database/connection.js";
import { logger } from "../utils/logger.js";
import { analysisQueue } from "../queue/analysis.queue.js";

export class StuckJobRecoveryService {
  private recoveryInterval: NodeJS.Timeout | null = null;
  private readonly RECOVERY_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes
  private readonly STUCK_THRESHOLD_MINUTES = 60; // 1 hour

  /**
   * Start stuck job recovery service
   */
  start(): void {
    this.recoveryInterval = setInterval(async () => {
      await this.recoverStuckJobs();
    }, this.RECOVERY_INTERVAL_MS);

    logger.info("Stuck job recovery service started", {
      intervalMinutes: this.RECOVERY_INTERVAL_MS / 60000,
      thresholdMinutes: this.STUCK_THRESHOLD_MINUTES,
    });

    // Run immediately on start
    this.recoverStuckJobs().catch((error) => {
      logger.error("Initial stuck job recovery failed", error);
    });
  }

  /**
   * Stop stuck job recovery service
   */
  stop(): void {
    if (this.recoveryInterval) {
      clearInterval(this.recoveryInterval);
      this.recoveryInterval = null;
      logger.info("Stuck job recovery service stopped");
    }
  }

  /**
   * Recover stuck jobs
   */
  async recoverStuckJobs(): Promise<void> {
    try {
      logger.info("Starting stuck job recovery check");

      // Find stuck jobs
      const stuckJobsQuery = `
        SELECT id, title, status, updated_at, analysis_attempts
        FROM news
        WHERE status = 'processing'
        AND updated_at < NOW() - INTERVAL '${this.STUCK_THRESHOLD_MINUTES} minutes'
        ORDER BY updated_at ASC
        LIMIT 100
      `;

      const result = await db.query(stuckJobsQuery);
      const stuckJobs = result.rows;

      if (stuckJobs.length === 0) {
        logger.info("No stuck jobs found");
        return;
      }

      logger.warn("Found stuck jobs", {
        count: stuckJobs.length,
        jobs: stuckJobs.map((j: any) => ({
          id: j.id,
          title: j.title,
          attempts: j.analysis_attempts,
          stuckSince: j.updated_at,
        })),
      });

      // Recover each stuck job
      let recoveredCount = 0;
      let failedCount = 0;

      for (const job of stuckJobs) {
        try {
          await this.recoverSingleJob(job.id, job.analysis_attempts);
          recoveredCount++;
        } catch (error) {
          failedCount++;
          logger.error("Failed to recover stuck job", {
            jobId: job.id,
            error,
          });
        }
      }

      logger.info("Stuck job recovery completed", {
        total: stuckJobs.length,
        recovered: recoveredCount,
        failed: failedCount,
      });
    } catch (error) {
      logger.error("Stuck job recovery check failed", error);
    }
  }

  /**
   * Recover a single stuck job
   */
  private async recoverSingleJob(
    newsId: string,
    currentAttempts: number,
  ): Promise<void> {
    await db.transaction(async (client) => {
      // Reset status to pending
      await client.query(
        `UPDATE news 
         SET status = 'pending', 
             last_error = 'Recovered from stuck processing state',
             updated_at = NOW()
         WHERE id = $1`,
        [newsId],
      );

      // Requeue job
      await analysisQueue.addJob(newsId);

      logger.info("Stuck job recovered and requeued", {
        newsId,
        previousAttempts: currentAttempts,
      });
    });
  }

  /**
   * Get stuck job statistics
   */
  async getStuckJobStats(): Promise<{
    count: number;
    oldestStuckAt: Date | null;
  }> {
    try {
      const result = await db.query(
        `SELECT 
          COUNT(*) as count,
          MIN(updated_at) as oldest_stuck_at
         FROM news
         WHERE status = 'processing'
         AND updated_at < NOW() - INTERVAL '${this.STUCK_THRESHOLD_MINUTES} minutes'`,
      );

      return {
        count: parseInt(result.rows[0].count),
        oldestStuckAt: result.rows[0].oldest_stuck_at,
      };
    } catch (error) {
      logger.error("Failed to get stuck job stats", error);
      return { count: 0, oldestStuckAt: null };
    }
  }
}

export const stuckJobRecoveryService = new StuckJobRecoveryService();
