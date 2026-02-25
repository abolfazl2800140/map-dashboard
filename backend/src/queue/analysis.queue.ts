import { Queue } from "bullmq";
import { redis } from "./redisConnection.js";
import { logger } from "../utils/logger.js";

export interface AnalysisJobData {
  newsId: string;
}

class AnalysisQueue {
  private queue: Queue<AnalysisJobData>;

  constructor() {
    this.queue = new Queue<AnalysisJobData>("analysisQueue", {
      connection: redis,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 2000,
        },
        removeOnComplete: true,
        removeOnFail: false,
      },
    });

    this.queue.on("error", (error) => {
      logger.error("Analysis queue error", { error: error.message });
    });

    logger.info("Analysis queue initialized");
  }

  async addJob(newsId: string): Promise<void> {
    try {
      await this.queue.add(
        "analyze",
        { newsId },
        {
          jobId: `analysis-${newsId}`,
        },
      );

      logger.info("Job added to analysis queue", { newsId });
    } catch (error: any) {
      logger.error("Failed to add job to queue", {
        newsId,
        error: error.message,
      });
      throw error;
    }
  }

  async addBulkJobs(newsIds: string[]): Promise<void> {
    try {
      const jobs = newsIds.map((newsId) => ({
        name: "analyze",
        data: { newsId },
        opts: {
          jobId: `analysis-${newsId}`,
        },
      }));

      await this.queue.addBulk(jobs);

      logger.info("Bulk jobs added to analysis queue", {
        count: newsIds.length,
      });
    } catch (error: any) {
      logger.error("Failed to add bulk jobs to queue", {
        count: newsIds.length,
        error: error.message,
      });
      throw error;
    }
  }

  async getQueueStats() {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      this.queue.getWaitingCount(),
      this.queue.getActiveCount(),
      this.queue.getCompletedCount(),
      this.queue.getFailedCount(),
      this.queue.getDelayedCount(),
    ]);

    return {
      waiting,
      active,
      completed,
      failed,
      delayed,
      total: waiting + active + delayed,
    };
  }

  async close(): Promise<void> {
    await this.queue.close();
    logger.info("Analysis queue closed");
  }

  getQueue(): Queue<AnalysisJobData> {
    return this.queue;
  }
}

export const analysisQueue = new AnalysisQueue();
export default analysisQueue;
