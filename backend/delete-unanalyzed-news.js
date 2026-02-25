import pg from "pg";
const { Client } = pg;

const client = new Client({
  host: "localhost",
  port: 5432,
  database: "news_intelligence",
  user: "postgres",
  password: "Aa@123456@",
});

async function deleteUnanalyzedNews() {
  try {
    await client.connect();
    console.log("Connected to database\n");

    // چک کردن تعداد اخبار تحلیل نشده
    const countResult = await client.query(`
      SELECT COUNT(*) as count 
      FROM news 
      WHERE metadata->'analysis'->>'analyzedByAPI' IS NULL
        OR metadata->'analysis'->>'analyzedByAPI' != 'true'
    `);

    const unanalyzedCount = countResult.rows[0].count;
    console.log(`📊 Found ${unanalyzedCount} unanalyzed news items`);

    if (unanalyzedCount === 0) {
      console.log("✅ No unanalyzed news to delete!");
      return;
    }

    // حذف اخبار تحلیل نشده
    console.log("\n🗑️  Deleting unanalyzed news...");
    const deleteResult = await client.query(`
      DELETE FROM news 
      WHERE metadata->'analysis'->>'analyzedByAPI' IS NULL
        OR metadata->'analysis'->>'analyzedByAPI' != 'true'
    `);

    console.log(`✅ Deleted ${deleteResult.rowCount} unanalyzed news items`);

    // نمایش آمار نهایی
    const finalCount = await client.query("SELECT COUNT(*) as count FROM news");
    console.log(`\n📊 Remaining news: ${finalCount.rows[0].count}`);
  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    await client.end();
  }
}

deleteUnanalyzedNews();
