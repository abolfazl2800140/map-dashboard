import { db } from "../database/connection.js";
import { logger } from "../utils/logger.js";
import os from "os";

export class WorkerHealthService {
  private workerId: string;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private readonly HEARTBEAT_INTERVAL_MS = 30000; // 30 seconds
  private jobsProcessed = 0;
  private jobsFailed = 0;
  private currentJobId: string | null = null;

  constructor() {
    this.workerId = `worker-${os.hostname()}-${process.pid}`;
  }

  /**
   * Start heartbeat mechanism
   */
  async start(): Promise<void> {
    try {
      // Register worker
      await this.registerWorker();

      // Start heartbeat
      this.heartbeatInterval = setInterval(async () => {
        await this.updateHeartbeat();
      }, this.HEARTBEAT_INTERVAL_MS);

      logger.info("Worker health monitoring started", {
        workerId: this.workerId,
        heartbeatInterval: this.HEARTBEAT_INTERVAL_MS,
      });
    } catch (error) {
      logger.error("Failed to start worker health monitoring", error);
      throw error;
    }
  }

  /**
   * Stop heartbeat mechanism
   */
  async stop(): Promise<void> {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    try {
      await db.query(
        "UPDATE worker_health SET status = $1, updated_at = NOW() WHERE worker_id = $2",
        ["dead", this.workerId],
      );

      logger.info("Worker health monitoring stopped", {
        workerId: this.workerId,
      });
    } catch (error) {
      logger.error("Failed to stop worker health monitoring", error);
    }
  }

  /**
   * Register worker in database
   */
  private async registerWorker(): Promise<void> {
    const query = `
      INSERT INTO worker_health (
        worker_id, 
        status, 
        jobs_processed, 
        jobs_failed,
        started_at,
        last_seen_at,
        metadata
      ) VALUES ($1, $2, $3, $4, NOW(), NOW(), $5)
      ON CONFLICT (worker_id) 
      DO UPDATE SET 
        status = $2,
        started_at = NOW(),
        last_seen_at = NOW(),
        jobs_processed = 0,
        jobs_failed = 0,
        metadata = $5,
        updated_at = NOW()
    `;

    const metadata = {
      hostname: os.hostname(),
      pid: process.pid,
      platform: os.platform(),
      nodeVersion: process.version,
    };

    await db.query(query, [
      this.workerId,
      "idle",
      0,
      0,
      JSON.stringify(metadata),
    ]);

    logger.info("Worker registered", {
      workerId: this.workerId,
      metadata,
    });
  }

  /**
   * Update heartbeat
   */
  private async updateHeartbeat(): Promise<void> {
    try {
      const status = this.currentJobId ? "busy" : "idle";

      await db.query(
        `UPDATE worker_health 
         SET last_seen_at = NOW(), 
             status = $1,
             current_job_id = $2,
             jobs_processed = $3,
             jobs_failed = $4,
             updated_at = NOW()
         WHERE worker_id = $5`,
        [
          status,
          this.currentJobId,
          this.jobsProcessed,
          this.jobsFailed,
          this.workerId,
        ],
      );

      logger.debug("Heartbeat updated", {
        workerId: this.workerId,
        status,
        jobsProcessed: this.jobsProcessed,
        jobsFailed: this.jobsFailed,
      });
    } catch (error) {
      logger.error("Heartbeat update failed", {
        workerId: this.workerId,
        error,
      });
    }
  }

  /**
   * Mark job as started
   */
  jobStarted(jobId: string): void {
    this.currentJobId = jobId;
    logger.info("Job started", { workerId: this.workerId, jobId });
  }

  /**
   * Mark job as completed
   */
  jobCompleted(jobId: string): void {
    this.currentJobId = null;
    this.jobsProcessed++;
    logger.info("Job completed", {
      workerId: this.workerId,
      jobId,
      totalProcessed: this.jobsProcessed,
    });
  }

  /**
   * Mark job as failed
   */
  jobFailed(jobId: string): void {
    this.currentJobId = null;
    this.jobsFailed++;
    logger.error("Job failed", {
      workerId: this.workerId,
      jobId,
      totalFailed: this.jobsFailed,
    });
  }

  /**
   * Get worker ID
   */
  getWorkerId(): string {
    return this.workerId;
  }

  /**
   * Get worker stats
   */
  getStats() {
    return {
      workerId: this.workerId,
      jobsProcessed: this.jobsProcessed,
      jobsFailed: this.jobsFailed,
      currentJobId: this.currentJobId,
    };
  }

  /**
   * Check for dead workers (static method)
   */
  static async checkDeadWorkers(): Promise<
    Array<{ worker_id: string; last_seen_at: Date }>
  > {
    try {
      const result = await db.query("SELECT * FROM check_dead_workers()");
      return result.rows;
    } catch (error) {
      logger.error("Failed to check dead workers", error);
      return [];
    }
  }

  /**
   * Get all workers status (static method)
   */
  static async getAllWorkers(): Promise<any[]> {
    try {
      const result = await db.query(
        `SELECT 
          worker_id,
          status,
          last_seen_at,
          current_job_id,
          jobs_processed,
          jobs_failed,
          started_at,
          EXTRACT(EPOCH FROM (NOW() - last_seen_at)) as seconds_since_last_seen
        FROM worker_health
        ORDER BY last_seen_at DESC`,
      );
      return result.rows;
    } catch (error) {
      logger.error("Failed to get all workers", error);
      return [];
    }
  }

  /**
   * Mark dead workers (static method)
   */
  static async markDeadWorkers(): Promise<number> {
    try {
      const result = await db.query(
        `UPDATE worker_health 
         SET status = 'dead', updated_at = NOW()
         WHERE last_seen_at < NOW() - INTERVAL '120 seconds'
         AND status != 'dead'
         RETURNING worker_id`,
      );

      if (result.rows.length > 0) {
        logger.warn("Marked workers as dead", {
          count: result.rows.length,
          workers: result.rows.map((r: any) => r.worker_id),
        });
      }

      return result.rows.length;
    } catch (error) {
      logger.error("Failed to mark dead workers", error);
      return 0;
    }
  }
}

export const workerHealthService = new WorkerHealthService();
