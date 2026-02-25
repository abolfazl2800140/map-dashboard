import { Router, Request, Response } from "express";
import { db } from "../database/connection.js";
import RedisConnection from "../queue/redisConnection.js";
import analysisService from "../services/analysisService.js";
import { analysisQueue } from "../queue/analysis.queue.js";
import { WorkerHealthService } from "../services/workerHealthService.js";
import { stuckJobRecoveryService } from "../services/stuckJobRecoveryService.js";

const router = Router();

router.get("/", async (req: Request, res: Response) => {
  try {
    const checks = {
      database: false,
      redis: false,
      analysisAPI: false,
      queue: {
        waiting: 0,
        active: 0,
        failed: 0,
        delayed: 0,
      },
      circuitBreaker: {
        opened: false,
        halfOpen: false,
        closed: true,
      },
      workers: {
        total: 0,
        alive: 0,
        dead: 0,
        busy: 0,
        idle: 0,
        details: [] as any[],
      },
      stuckJobs: {
        count: 0,
        oldestStuckAt: null as Date | null,
      },
    };

    // Check database
    try {
      await db.query("SELECT 1");
      checks.database = true;
    } catch (error) {
      checks.database = false;
    }

    // Check Redis
    try {
      checks.redis = await RedisConnection.testConnection();
    } catch (error) {
      checks.redis = false;
    }

    // Check Analysis API
    try {
      checks.analysisAPI = await analysisService.checkAPIHealth();
    } catch (error) {
      checks.analysisAPI = false;
    }

    // Get queue stats
    try {
      const queueStats = await analysisQueue.getQueueStats();
      checks.queue = {
        waiting: queueStats.waiting,
        active: queueStats.active,
        failed: queueStats.failed,
        delayed: queueStats.delayed,
      };
    } catch (error) {
      // Queue stats unavailable
    }

    // Get circuit breaker stats
    try {
      const cbStats = analysisService.getCircuitBreakerStats();
      checks.circuitBreaker = {
        opened: cbStats.opened,
        halfOpen: cbStats.halfOpen,
        closed: cbStats.closed,
      };
    } catch (error) {
      // Circuit breaker stats unavailable
    }

    // Get worker health status
    try {
      const workers = await WorkerHealthService.getAllWorkers();
      checks.workers.total = workers.length;
      checks.workers.details = workers.map((w: any) => ({
        workerId: w.worker_id,
        status: w.status,
        lastSeenAt: w.last_seen_at,
        secondsSinceLastSeen: Math.floor(w.seconds_since_last_seen),
        jobsProcessed: w.jobs_processed,
        jobsFailed: w.jobs_failed,
        currentJobId: w.current_job_id,
      }));

      // Count by status
      workers.forEach((w: any) => {
        if (w.status === "dead") checks.workers.dead++;
        else if (w.status === "busy") checks.workers.busy++;
        else if (w.status === "idle") checks.workers.idle++;
        else checks.workers.alive++;
      });

      // Mark dead workers
      await WorkerHealthService.markDeadWorkers();
    } catch (error) {
      // Worker stats unavailable
    }

    // Get stuck job stats
    try {
      const stuckStats = await stuckJobRecoveryService.getStuckJobStats();
      checks.stuckJobs = stuckStats;
    } catch (error) {
      // Stuck job stats unavailable
    }

    // Determine overall health
    const criticalServicesHealthy =
      checks.database && checks.redis && !checks.circuitBreaker.opened;

    const workersHealthy = checks.workers.total > 0 && checks.workers.alive > 0;

    const allHealthy = criticalServicesHealthy && workersHealthy;

    const status = allHealthy
      ? "healthy"
      : criticalServicesHealthy
        ? "degraded"
        : "unhealthy";

    res.status(allHealthy ? 200 : 503).json({
      status,
      timestamp: new Date().toISOString(),
      checks,
    });
  } catch (error: any) {
    res.status(500).json({
      status: "error",
      timestamp: new Date().toISOString(),
      error: error.message,
    });
  }
});

export default router;
