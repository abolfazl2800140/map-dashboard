import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432"),
  database: process.env.DB_NAME || "news_intelligence",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "password",
});

async function testAnalysis() {
  console.log("🧪 Manual Analysis Test\n");
  console.log(
    "⚠️  IMPORTANT: Make sure VPN is OFF or configured for split tunneling!\n",
  );

  try {
    // Get some unanalyzed news
    const result = await pool.query(`
      SELECT id, title, description, channel
      FROM news
      WHERE sentiment = 'neutral' OR sentiment IS NULL
      LIMIT 3
    `);

    if (result.rows.length === 0) {
      console.log("❌ No unanalyzed news found in database");
      console.log("   Run the crawler first to get some news");
      return;
    }

    console.log(`📰 Found ${result.rows.length} unanalyzed news items:\n`);
    result.rows.forEach((row, i) => {
      console.log(
        `${i + 1}. [${row.channel}] ${row.title.substring(0, 60)}...`,
      );
    });

    console.log("\n🔄 To analyze these news items, run:");
    console.log("   node test-analysis-service.js");
    console.log("\nOr use the API endpoint:");
    console.log("   POST http://localhost:3001/api/news/analyze");
    console.log('   Body: { "newsIds": ["id1", "id2", ...] }');
  } catch (error) {
    console.error("❌ Error:", error.message);
  } finally {
    await pool.end();
  }
}

testAnalysis();
