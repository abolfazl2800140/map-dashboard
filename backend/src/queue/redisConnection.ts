import { Redis } from "ioredis";
import { logger } from "../utils/logger.js";

class RedisConnection {
  private static instance: Redis;

  private constructor() {}

  public static getInstance(): Redis {
    if (!RedisConnection.instance) {
      const redisHost = process.env.REDIS_HOST || "localhost";
      const redisPort = parseInt(process.env.REDIS_PORT || "6379");
      const redisPassword = process.env.REDIS_PASSWORD;

      RedisConnection.instance = new Redis({
        host: redisHost,
        port: redisPort,
        password: redisPassword,
        maxRetriesPerRequest: null,
        retryStrategy: (times: number) => {
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
      });

      RedisConnection.instance.on("connect", () => {
        logger.info("Redis connected successfully", {
          host: redisHost,
          port: redisPort,
        });
      });

      RedisConnection.instance.on("error", (error) => {
        logger.error("Redis connection error", { error: error.message });
      });

      RedisConnection.instance.on("close", () => {
        logger.warn("Redis connection closed");
      });
    }

    return RedisConnection.instance;
  }

  public static async testConnection(): Promise<boolean> {
    try {
      const redis = RedisConnection.getInstance();
      await redis.ping();
      logger.info("Redis connection test successful");
      return true;
    } catch (error) {
      logger.error("Redis connection test failed", error);
      return false;
    }
  }

  public static async close(): Promise<void> {
    if (RedisConnection.instance) {
      await RedisConnection.instance.quit();
      logger.info("Redis connection closed");
    }
  }
}

export const redis = RedisConnection.getInstance();
export default RedisConnection;
