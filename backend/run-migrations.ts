import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import { db } from "./src/database/connection.js";
import { logger } from "./src/utils/logger.js";

async function runMigrations() {
  try {
    logger.info("Starting database migrations...");

    const migrationsDir = "./src/database/migrations";
    const files = readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    logger.info(`Found ${files.length} migration files`);

    for (const file of files) {
      logger.info(`Running migration: ${file}`);

      const migrationSQL = readFileSync(join(migrationsDir, file), "utf-8");

      await db.query(migrationSQL);

      logger.info(`✓ Migration completed: ${file}`);
    }

    logger.info("All migrations completed successfully");
    process.exit(0);
  } catch (error) {
    logger.error("Migration failed", error);
    process.exit(1);
  }
}

runMigrations();
