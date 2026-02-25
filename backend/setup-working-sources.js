import pg from "pg";
import { v4 as uuidv4 } from "uuid";

const { Pool } = pg;

const pool = new Pool({
  host: "localhost",
  port: 5432,
  database: "news_intelligence",
  user: "postgres",
  password: "Aa@123456@",
});

async function setupSources() {
  try {
    // Delete old sources
    await pool.query("DELETE FROM crawl_sources");
    console.log("Cleared old sources\n");

    // Add working sources
    const sources = [
      { name: "مهر", url: "https://www.mehrnews.com/rss" },
      { name: "ایرنا", url: "https://www.irna.ir/rss" },
    ];

    for (const source of sources) {
      const id = uuidv4();
      await pool.query(
        "INSERT INTO crawl_sources (id, name, type, url, is_active) VALUES ($1, $2, $3, $4, $5)",
        [id, source.name, "rss", source.url, true],
      );
      console.log(`✓ Added: ${source.name}`);
    }

    console.log("\nSources setup complete!");
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await pool.end();
  }
}

setupSources();
