import { readFileSync } from "fs";
import { db } from "./src/database/connection.js";
import { logger } from "./src/utils/logger.js";

async function runMigration() {
  try {
    logger.info("Running migration: 001_add_analysis_status.sql");

    const migrationSQL = readFileSync(
      "./src/database/migrations/001_add_analysis_status.sql",
      "utf-8",
    );

    await db.query(migrationSQL);

    logger.info("Migration completed successfully");
    process.exit(0);
  } catch (error) {
    logger.error("Migration failed", error);
    process.exit(1);
  }
}

runMigration();
