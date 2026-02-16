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

async function updateSampleUrls() {
  const client = await pool.connect();

  try {
    console.log("Updating sample news with source URLs...");

    // Get all news without source_url
    const result = await client.query(`
      SELECT id, source, channel FROM news WHERE source_url IS NULL LIMIT 100
    `);

    console.log(`Found ${result.rows.length} news items without URLs`);

    // Update each with a sample URL based on source
    for (const row of result.rows) {
      let sampleUrl = "";

      switch (row.source) {
        case "telegram":
          sampleUrl = `https://t.me/${row.channel.replace("@", "")}`;
          break;
        case "twitter":
          sampleUrl = `https://twitter.com/${row.channel.replace("@", "")}`;
          break;
        case "instagram":
          sampleUrl = `https://instagram.com/${row.channel.replace("@", "")}`;
          break;
        case "news_agency":
          sampleUrl = `https://www.irna.ir/news/${row.id}`;
          break;
        default:
          sampleUrl = `https://example.com/news/${row.id}`;
      }

      await client.query(`UPDATE news SET source_url = $1 WHERE id = $2`, [
        sampleUrl,
        row.id,
      ]);
    }

    console.log(`✓ Updated ${result.rows.length} news items with sample URLs`);
  } catch (error) {
    console.error("Error updating URLs:", error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

updateSampleUrls()
  .then(() => {
    console.log("\n✓ Update completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n✗ Update failed:", error);
    process.exit(1);
  });
