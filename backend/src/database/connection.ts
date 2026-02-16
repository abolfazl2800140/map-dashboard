import { Pool, PoolClient } from "pg";
import { config } from "../config/index.js";
import { logger } from "../utils/logger.js";

class Database {
  private pool: Pool;
  private static instance: Database;

  private constructor() {
    this.pool = new Pool({
      host: config.database.host,
      port: config.database.port,
      database: config.database.name,
      user: config.database.user,
      password: config.database.password,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    this.pool.on("error", (err) => {
      logger.error("Unexpected error on idle client", err);
    });

    this.pool.on("connect", () => {
      logger.info("Connected to PostgreSQL database");
    });
  }

  public static getInstance(): Database {
    if (!Database.instance) {
      Database.instance = new Database();
    }
    return Database.instance;
  }

  public async getClient(): Promise<PoolClient> {
    return this.pool.connect();
  }

  public async query(text: string, params?: any[]): Promise<any> {
    const start = Date.now();
    try {
      const res = await this.pool.query(text, params);
      const duration = Date.now() - start;
      logger.debug("Executed query", { text, duration, rows: res.rowCount });
      return res;
    } catch (error) {
      logger.error("Database query error", { text, params, error });
      throw error;
    }
  }

  public async transaction<T>(
    callback: (client: PoolClient) => Promise<T>
  ): Promise<T> {
    const client = await this.getClient();
    try {
      await client.query("BEGIN");
      const result = await callback(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  public async close(): Promise<void> {
    await this.pool.end();
    logger.info("Database connection pool closed");
  }

  public async testConnection(): Promise<boolean> {
    try {
      const result = await this.query("SELECT NOW()");
      logger.info("Database connection test successful", {
        timestamp: result.rows[0].now,
      });
      return true;
    } catch (error) {
      logger.error("Database connection test failed", error);
      return false;
    }
  }
}

export const db = Database.getInstance();
