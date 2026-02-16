import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { db } from "./connection.js";
import { logger } from "../utils/logger.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function runMigration() {
  try {
    logger.info("Starting database migration...");

    // Test connection first
    const connected = await db.testConnection();
    if (!connected) {
      throw new Error("Database connection failed");
    }

    // Read and execute schema
    const schemaPath = join(__dirname, "schema.sql");
    const schema = readFileSync(schemaPath, "utf8");

    // Split by semicolon and execute each statement
    const statements = schema
      .split(";")
      .map((stmt) => stmt.trim())
      .filter((stmt) => stmt.length > 0 && !stmt.startsWith("--"));

    for (const statement of statements) {
      try {
        await db.query(statement);
        logger.debug("Executed statement", {
          statement: statement.substring(0, 100) + "...",
        });
      } catch (error) {
        // Log but continue for statements that might already exist
        logger.warn("Statement execution warning", {
          statement: statement.substring(0, 100) + "...",
          error: error.message,
        });
      }
    }

    logger.info("Database migration completed successfully");
  } catch (error) {
    logger.error("Database migration failed", error);
    process.exit(1);
  }
}

// Run migration if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runMigration()
    .then(() => {
      logger.info("Migration script completed");
      process.exit(0);
    })
    .catch((error) => {
      logger.error("Migration script failed", error);
      process.exit(1);
    });
}

export { runMigration };
