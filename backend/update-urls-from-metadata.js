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

async function updateUrlsFromMetadata() {
  const client = await pool.connect();

  try {
    console.log("Updating news URLs from metadata...");

    // Get all news with metadata containing articleUrl
    const result = await client.query(`
      SELECT id, metadata, source_url 
      FROM news 
      WHERE metadata IS NOT NULL 
        AND metadata->>'articleUrl' IS NOT NULL
        AND (source_url IS NULL OR source_url = '')
    `);

    console.log(
      `Found ${result.rows.length} news items with articleUrl in metadata`,
    );

    let updatedCount = 0;

    // Update each with URL from metadata
    for (const row of result.rows) {
      const articleUrl = row.metadata.articleUrl;

      if (articleUrl && articleUrl.trim() !== "") {
        await client.query(`UPDATE news SET source_url = $1 WHERE id = $2`, [
          articleUrl,
          row.id,
        ]);
        updatedCount++;
      }
    }

    console.log(`✓ Updated ${updatedCount} news items with URLs from metadata`);
  } catch (error) {
    console.error("Error updating URLs:", error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

updateUrlsFromMetadata()
  .then(() => {
    console.log("\n✓ Update completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n✗ Update failed:", error);
    process.exit(1);
  });
