import pg from "pg";

const { Client } = pg;

async function clearNews() {
  const client = new Client({
    host: "localhost",
    port: 5432,
    user: "postgres",
    password: "Aa@123456@",
    database: "news_intelligence",
  });

  try {
    await client.connect();
    console.log("✅ Connected to database");

    // Delete all news
    const deleteResult = await client.query("DELETE FROM news");
    console.log(`✅ Deleted ${deleteResult.rowCount} news items`);

    // Reset crawl sources last_crawled_at
    const resetResult = await client.query(
      "UPDATE crawl_sources SET last_crawled_at = NULL",
    );
    console.log(`✅ Reset ${resetResult.rowCount} crawl sources`);

    await client.end();
    console.log("✅ Cleanup complete!");
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

clearNews();
