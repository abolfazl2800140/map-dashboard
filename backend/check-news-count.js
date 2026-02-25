import pg from "pg";
const { Client } = pg;

const client = new Client({
  host: "localhost",
  port: 5432,
  database: "news_intelligence",
  user: "postgres",
  password: "Aa@123456@",
});

async function checkNewsCount() {
  try {
    await client.connect();

    const result = await client.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN sentiment IS NOT NULL THEN 1 END) as analyzed,
        COUNT(CASE WHEN sentiment IS NULL THEN 1 END) as not_analyzed
      FROM news
    `);

    const { total, analyzed, not_analyzed } = result.rows[0];

    console.log("\n📊 News Statistics:");
    console.log(`   Total: ${total}`);
    console.log(`   Analyzed: ${analyzed}`);
    console.log(`   Not Analyzed: ${not_analyzed}`);

    if (total > 0) {
      console.log(`\n📰 Latest 5 news:`);
      const latest = await client.query(`
        SELECT title, channel, sentiment, created_at
        FROM news
        ORDER BY created_at DESC
        LIMIT 5
      `);

      latest.rows.forEach((news, i) => {
        const status = news.sentiment ? `✅ ${news.sentiment}` : "⏳ pending";
        console.log(
          `   ${i + 1}. [${news.channel}] ${news.title.substring(0, 50)}...`,
        );
        console.log(`      ${status}`);
      });
    }
  } catch (error) {
    console.error("❌ Error:", error.message);
  } finally {
    await client.end();
  }
}

checkNewsCount();
