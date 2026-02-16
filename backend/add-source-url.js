import pkg from "pg";
const { Pool } = pkg;
import dotenv from "dotenv";

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432"),
  database: process.env.DB_NAME || "news_map",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "password",
});

async function addSourceUrlColumn() {
  const client = await pool.connect();

  try {
    console.log("Adding source_url column to news table...");

    // Add source_url column
    await client.query(`
      ALTER TABLE news 
      ADD COLUMN IF NOT EXISTS source_url TEXT;
    `);

    console.log("✓ source_url column added successfully");

    // Create index for better performance
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_news_source_url ON news (source_url);
    `);

    console.log("✓ Index created successfully");
  } catch (error) {
    console.error("Error adding source_url column:", error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

addSourceUrlColumn()
  .then(() => {
    console.log("\n✓ Migration completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n✗ Migration failed:", error);
    process.exit(1);
  });
