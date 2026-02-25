import analysisService from "./dist/services/analysisService.js";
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

async function testAnalysisService() {
  console.log("🧪 Testing Analysis Service\n");
  console.log("⚠️  IMPORTANT: VPN must be OFF or split-tunneled!\n");

  try {
    // Get unanalyzed news
    const result = await pool.query(`
      SELECT id, title, channel
      FROM news
      WHERE sentiment = 'neutral' OR sentiment IS NULL
      LIMIT 2
    `);

    if (result.rows.length === 0) {
      console.log("❌ No unanalyzed news found");
      return;
    }

    const newsIds = result.rows.map((r) => r.id);

    console.log(`📰 Analyzing ${newsIds.length} news items:`);
    result.rows.forEach((row, i) => {
      console.log(
        `   ${i + 1}. [${row.channel}] ${row.title.substring(0, 50)}...`,
      );
    });

    console.log("\n🔄 Sending to analysis API...");
    console.log(
      `   API URL: ${process.env.ANALYSIS_API_URL || "http://78.39.182.49:8000/analyze"}`,
    );

    const startTime = Date.now();

    await analysisService.analyzeAndSaveNews(newsIds);

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log(`\n✅ Analysis completed in ${duration}s`);

    // Check results
    const updatedResult = await pool.query(
      `
      SELECT id, title, sentiment, topic, keywords, location_name, 
             metadata->'analysis'->>'AlertScore' as alert_score
      FROM news
      WHERE id = ANY($1)
    `,
      [newsIds],
    );

    console.log("\n📊 Analysis Results:\n");
    updatedResult.rows.forEach((row, i) => {
      console.log(`${i + 1}. ${row.title.substring(0, 50)}...`);
      console.log(`   Sentiment: ${row.sentiment}`);
      console.log(`   Topic: ${row.topic}`);
      console.log(`   Alert Score: ${row.alert_score}`);
      console.log(`   Keywords: ${row.keywords?.join(", ")}`);
      if (row.location_name) {
        console.log(`   Location: ${row.location_name}`);
      }
      console.log("");
    });
  } catch (error) {
    console.error("\n❌ Error:", error.message);
    if (error.code === "ECONNREFUSED") {
      console.error("\n💡 Connection refused. Possible causes:");
      console.error("   1. Analysis API server is not running");
      console.error("   2. VPN is blocking access to internal IP");
      console.error("   3. Firewall is blocking the connection");
    } else if (error.code === "ETIMEDOUT") {
      console.error("\n💡 Connection timeout. Try:");
      console.error("   1. Turn off VPN temporarily");
      console.error("   2. Configure split tunneling in VPN");
      console.error("   3. Check if API server is responsive");
    }
  } finally {
    await pool.end();
  }
}

testAnalysisService();
