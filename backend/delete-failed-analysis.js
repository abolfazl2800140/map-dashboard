import pg from "pg";
const { Client } = pg;

const client = new Client({
  host: "localhost",
  port: 5432,
  database: "news_intelligence",
  user: "postgres",
  password: "Aa@123456@",
});

async function deleteFailedAnalysis() {
  try {
    await client.connect();
    console.log("Connected to database\n");

    // چک کردن اخبار با reasoning = "Analysis failed"
    const countResult = await client.query(`
      SELECT COUNT(*) as count 
      FROM news 
      WHERE metadata->'analysis'->>'reasoning' = 'Analysis failed'
    `);

    const failedCount = countResult.rows[0].count;
    console.log(`📊 Found ${failedCount} news with failed analysis`);

    if (failedCount === 0) {
      console.log("✅ No failed analysis news to delete!");
      return;
    }

    // نمایش نمونه
    console.log("\n📰 Sample of failed analysis news:");
    const sampleResult = await client.query(`
      SELECT title, metadata->'analysis'->>'reasoning' as reasoning
      FROM news 
      WHERE metadata->'analysis'->>'reasoning' = 'Analysis failed'
      LIMIT 3
    `);

    sampleResult.rows.forEach((row, i) => {
      console.log(`${i + 1}. ${row.title.substring(0, 60)}...`);
      console.log(`   Reasoning: ${row.reasoning}`);
    });

    // حذف اخبار با تحلیل ناموفق
    console.log("\n🗑️  Deleting news with failed analysis...");
    const deleteResult = await client.query(`
      DELETE FROM news 
      WHERE metadata->'analysis'->>'reasoning' = 'Analysis failed'
    `);

    console.log(
      `✅ Deleted ${deleteResult.rowCount} news items with failed analysis`,
    );

    // نمایش آمار نهایی
    const finalCount = await client.query("SELECT COUNT(*) as count FROM news");
    console.log(`\n📊 Remaining news: ${finalCount.rows[0].count}`);
  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    await client.end();
  }
}

deleteFailedAnalysis();
