import { Worker, Job } from "bullmq";
import { redis } from "./redisConnection.js";
import { AnalysisJobData } from "./analysis.queue.js";
import analysisService from "../services/analysisService.js";
import { db } from "../database/connection.js";
import { logger } from "../utils/logger.js";
import { workerHealthService } from "../services/workerHealthService.js";

class AnalysisWorker {
  private worker: Worker<AnalysisJobData>;
  private readonly CONCURRENCY = 5;

  constructor() {
    this.worker = new Worker<AnalysisJobData>(
      "analysisQueue",
      async (job: Job<AnalysisJobData>) => {
        return this.processJob(job);
      },
      {
        connection: redis,
        concurrency: this.CONCURRENCY,
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 500 },
      },
    );

    this.setupEventHandlers();

    logger.info("Analysis worker initialized", {
      concurrency: this.CONCURRENCY,
    });
  }

  private async processJob(job: Job<AnalysisJobData>): Promise<void> {
    const { newsId } = job.data;
    const jobId = job.id || `job-${newsId}`;

    // Mark job as started in health service
    workerHealthService.jobStarted(jobId);

    logger.info("Job start", {
      jobId: job.id,
      newsId,
      attempt: job.attemptsMade + 1,
    });

    try {
      // CRITICAL: Atomic status check with race condition protection
      const statusCheck = await db.query(
        "SELECT status FROM news WHERE id = $1 FOR UPDATE SKIP LOCKED",
        [newsId],
      );

      if (statusCheck.rows.length === 0) {
        logger.warn("News not found, skipping", { newsId });
        workerHealthService.jobCompleted(jobId);
        return;
      }

      const currentStatus = statusCheck.rows[0].status;

      // Race condition protection: only process if pending
      if (currentStatus !== "pending") {
        logger.info("News already processed, skipping", {
          newsId,
          status: currentStatus,
        });
        workerHealthService.jobCompleted(jobId);
        return;
      }

      // Call analysis service (with transaction safety)
      await analysisService.analyzeNewsById(newsId);

      // Mark job as completed
      workerHealthService.jobCompleted(jobId);

      logger.info("Job success", {
        jobId: job.id,
        newsId,
        attempt: job.attemptsMade + 1,
      });
    } catch (error: any) {
      // Mark job as failed
      workerHealthService.jobFailed(jobId);

      logger.error("Job failure", {
        jobId: job.id,
        newsId,
        attempt: job.attemptsMade + 1,
        error: error.message,
        willRetry: job.attemptsMade + 1 < 3,
      });

      // Throw error so BullMQ can retry
      throw error;
    }
  }

  private setupEventHandlers(): void {
    this.worker.on("completed", (job) => {
      logger.info("Job completed successfully", {
        jobId: job.id,
        newsId: job.data.newsId,
        duration: job.finishedOn ? job.finishedOn - job.processedOn! : 0,
      });
    });

    this.worker.on("failed", (job, error) => {
      logger.error("Job failed permanently", {
        jobId: job?.id,
        newsId: job?.data.newsId,
        attempts: job?.attemptsMade,
        error: error.message,
      });
    });

    this.worker.on("error", (error) => {
      logger.error("Worker error", { error: error.message });
    });

    this.worker.on("stalled", (jobId) => {
      logger.warn("Job stalled", { jobId });
    });

    this.worker.on("active", (job) => {
      logger.info("Job active", {
        jobId: job.id,
        newsId: job.data.newsId,
      });
    });
  }

  async close(): Promise<void> {
    await this.worker.close();
    logger.info("Analysis worker closed");
  }

  getWorker(): Worker<AnalysisJobData> {
    return this.worker;
  }
}

export const analysisWorker = new AnalysisWorker();
export default analysisWorker;
