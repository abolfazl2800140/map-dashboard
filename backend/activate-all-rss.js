import pg from "pg";
const { Client } = pg;

const client = new Client({
  host: "localhost",
  port: 5432,
  database: "news_intelligence",
  user: "postgres",
  password: "Aa@123456@",
});

async function activateAllRSS() {
  try {
    console.log("🔌 Connecting to database...");
    await client.connect();
    console.log("✅ Connected!\n");

    // نمایش منابع فعلی
    const currentSources = await client.query(
      "SELECT id, name, type, is_active FROM crawl_sources ORDER BY name",
    );

    console.log("📊 Current sources:");
    currentSources.rows.forEach((source) => {
      const status = source.is_active ? "✅" : "❌";
      console.log(`${status} ${source.name} (${source.type})`);
    });

    console.log("\n🔄 Activating all RSS sources...\n");

    // فعال کردن همه منابع RSS
    const result = await client.query(
      "UPDATE crawl_sources SET is_active = true WHERE type = 'rss' RETURNING name",
    );

    console.log(`✅ Activated ${result.rowCount} RSS sources:`);
    result.rows.forEach((source) => {
      console.log(`   ✓ ${source.name}`);
    });

    console.log("\n📊 Updated sources:");
    const updatedSources = await client.query(
      "SELECT id, name, type, is_active FROM crawl_sources ORDER BY name",
    );

    updatedSources.rows.forEach((source) => {
      const status = source.is_active ? "✅" : "❌";
      console.log(`${status} ${source.name} (${source.type})`);
    });

    console.log("\n✨ All RSS sources activated!");
  } catch (error) {
    console.error("❌ Error:", error.message);
  } finally {
    await client.end();
    console.log("\n🔌 Disconnected from database");
  }
}

activateAllRSS();
