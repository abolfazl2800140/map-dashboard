import pkg from "pg";
const { Pool } = pkg;
import dotenv from "dotenv";
dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432"),
  database: process.env.DB_NAME || "news_map",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
});

async function checkAPIAnalysis() {
  try {
    // Check total news count
    const totalResult = await pool.query("SELECT COUNT(*) FROM news");
    const totalNews = parseInt(totalResult.rows[0].count);

    // Check news that have been analyzed by API (have metadata.analysis)
    const apiAnalyzedResult = await pool.query(`
      SELECT COUNT(*) 
      FROM news 
      WHERE metadata->'analysis' IS NOT NULL
    `);
    const apiAnalyzedCount = parseInt(apiAnalyzedResult.rows[0].count);

    // Check news NOT analyzed by API (no metadata.analysis)
    const notApiAnalyzedResult = await pool.query(`
      SELECT COUNT(*) 
      FROM news 
      WHERE metadata IS NULL OR metadata->'analysis' IS NULL
    `);
    const notApiAnalyzedCount = parseInt(notApiAnalyzedResult.rows[0].count);

    // Get sample of NOT analyzed news
    const sampleResult = await pool.query(`
      SELECT 
        id, 
        title, 
        source, 
        channel, 
        published_at,
        crawled_at,
        sentiment,
        topic,
        metadata
      FROM news 
      WHERE metadata IS NULL OR metadata->'analysis' IS NULL
      ORDER BY crawled_at DESC
      LIMIT 10
    `);

    console.log("\n=== وضعیت تحلیل توسط API ===\n");
    console.log(`📊 تعداد کل اخبار: ${totalNews}`);
    console.log(`✅ تحلیل شده توسط API: ${apiAnalyzedCount}`);
    console.log(`❌ تحلیل نشده توسط API: ${notApiAnalyzedCount}`);
    console.log(
      `\n📈 درصد تحلیل API: ${((apiAnalyzedCount / totalNews) * 100).toFixed(1)}%`,
    );

    if (sampleResult.rows.length > 0) {
      console.log("\n=== نمونه اخبار تحلیل نشده توسط API (جدیدترین‌ها) ===\n");
      sampleResult.rows.forEach((news, index) => {
        console.log(`${index + 1}. ${news.title.substring(0, 80)}...`);
        console.log(`   ID: ${news.id}`);
        console.log(`   منبع: ${news.source} - ${news.channel}`);
        console.log(`   تاریخ انتشار: ${news.published_at}`);
        console.log(`   تاریخ crawl: ${news.crawled_at}`);
        console.log(`   Sentiment: ${news.sentiment || "NULL"}`);
        console.log(`   Topic: ${news.topic || "NULL"}`);
        console.log(`   Has metadata: ${news.metadata ? "YES" : "NO"}`);
        console.log(
          `   Has analysis: ${news.metadata?.analysis ? "YES" : "NO"}`,
        );
        console.log("");
      });

      // Check if there are recent news (last 24 hours) not analyzed
      const recentNotAnalyzedResult = await pool.query(`
        SELECT COUNT(*) 
        FROM news 
        WHERE (metadata IS NULL OR metadata->'analysis' IS NULL)
          AND crawled_at > NOW() - INTERVAL '24 hours'
      `);
      const recentNotAnalyzed = parseInt(recentNotAnalyzedResult.rows[0].count);

      console.log(
        `\n⚠️  اخبار 24 ساعت اخیر که تحلیل نشده‌اند: ${recentNotAnalyzed}`,
      );
    }
  } catch (error) {
    console.error("خطا در بررسی اخبار:", error);
  } finally {
    await pool.end();
  }
}

checkAPIAnalysis();
