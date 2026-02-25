import pg from "pg";
const { Client } = pg;

const client = new Client({
  host: "localhost",
  port: 5432,
  database: "news_intelligence",
  user: "postgres",
  password: "Aa@123456@",
});

async function clearAllNews() {
  try {
    console.log("🔌 Connecting to database...");
    await client.connect();
    console.log("✅ Connected!\n");

    // شمارش اخبار قبل از پاک کردن
    const countResult = await client.query("SELECT COUNT(*) FROM news");
    const totalNews = parseInt(countResult.rows[0].count);

    console.log(`📊 Total news in database: ${totalNews}`);

    if (totalNews === 0) {
      console.log("✨ Database is already empty!");
      return;
    }

    console.log("\n⚠️  WARNING: This will delete ALL news from the database!");
    console.log("🗑️  Deleting all news...\n");

    // پاک کردن همه اخبار
    const result = await client.query("DELETE FROM news");

    console.log(`✅ Deleted ${result.rowCount} news items`);
    console.log("✨ Database cleared successfully!\n");

    // بررسی نهایی
    const finalCount = await client.query("SELECT COUNT(*) FROM news");
    console.log(`📊 Remaining news: ${finalCount.rows[0].count}`);
  } catch (error) {
    console.error("❌ Error:", error.message);
  } finally {
    await client.end();
    console.log("\n🔌 Disconnected from database");
  }
}

clearAllNews();
