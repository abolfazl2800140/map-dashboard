import dotenv from "dotenv";
import { logger } from "./utils/logger.js";
import { db } from "./database/connection.js";
import RedisConnection from "./queue/redisConnection.js";
import { analysisWorker } from "./queue/analysis.worker.js";
import { workerHealthService } from "./services/workerHealthService.js";
import { stuckJobRecoveryService } from "./services/stuckJobRecoveryService.js";

dotenv.config();

async function startWorker() {
  try {
    logger.info("Starting analysis worker...");

    // Test database connection
    const dbConnected = await db.testConnection();
    if (!dbConnected) {
      throw new Error("Failed to connect to database");
    }

    // Test Redis connection
    const redisConnected = await RedisConnection.testConnection();
    if (!redisConnected) {
      throw new Error("Failed to connect to Redis");
    }

    // Start worker health monitoring
    await workerHealthService.start();

    // Start stuck job recovery service
    stuckJobRecoveryService.start();

    logger.info("Analysis worker started successfully", {
      workerId: workerHealthService.getWorkerId(),
      concurrency: 5,
      healthMonitoring: true,
      stuckJobRecovery: true,
    });

    // Keep process alive
    process.on("SIGTERM", async () => {
      logger.info("SIGTERM received, shutting down worker gracefully");
      await shutdown();
    });

    process.on("SIGINT", async () => {
      logger.info("SIGINT received, shutting down worker gracefully");
      await shutdown();
    });

    // Handle uncaught errors
    process.on("uncaughtException", async (error) => {
      logger.error("Uncaught exception", {
        error: error.message,
        stack: error.stack,
      });
      await shutdown();
      process.exit(1);
    });

    process.on("unhandledRejection", async (reason, promise) => {
      logger.error("Unhandled rejection", { reason, promise });
      await shutdown();
      process.exit(1);
    });
  } catch (error) {
    logger.error("Failed to start worker", error);
    process.exit(1);
  }
}

async function shutdown() {
  try {
    logger.info("Shutting down worker...");

    // Stop services
    stuckJobRecoveryService.stop();
    await workerHealthService.stop();
    await analysisWorker.close();
    await RedisConnection.close();
    await db.close();

    logger.info("Worker shutdown complete");
    process.exit(0);
  } catch (error) {
    logger.error("Error during shutdown", error);
    process.exit(1);
  }
}

startWorker();
