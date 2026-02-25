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

async function checkUnanalyzedNews() {
  try {
    // Check total news count
    const totalResult = await pool.query("SELECT COUNT(*) FROM news");
    const totalNews = parseInt(totalResult.rows[0].count);

    // Check news without sentiment (not analyzed)
    const unanalyzedResult = await pool.query(`
      SELECT COUNT(*) 
      FROM news 
      WHERE sentiment IS NULL OR sentiment = ''
    `);
    const unanalyzedCount = parseInt(unanalyzedResult.rows[0].count);

    // Check news without reasoning in metadata
    const noReasoningResult = await pool.query(`
      SELECT COUNT(*) 
      FROM news 
      WHERE metadata IS NULL 
         OR metadata->'analysis' IS NULL 
         OR metadata->'analysis'->>'reasoning' IS NULL
    `);
    const noReasoningCount = parseInt(noReasoningResult.rows[0].count);

    // Get sample of unanalyzed news
    const sampleResult = await pool.query(`
      SELECT id, title, source, channel, published_at, sentiment, 
             metadata->'analysis'->>'reasoning' as reasoning
      FROM news 
      WHERE sentiment IS NULL OR sentiment = ''
      ORDER BY published_at DESC
      LIMIT 5
    `);

    console.log("\n=== وضعیت تحلیل اخبار ===\n");
    console.log(`📊 تعداد کل اخبار: ${totalNews}`);
    console.log(`❌ اخبار بدون sentiment: ${unanalyzedCount}`);
    console.log(`📝 اخبار بدون reasoning: ${noReasoningCount}`);
    console.log(`✅ اخبار تحلیل شده: ${totalNews - unanalyzedCount}`);
    console.log(
      `\n📈 درصد تحلیل: ${(((totalNews - unanalyzedCount) / totalNews) * 100).toFixed(1)}%`,
    );

    if (sampleResult.rows.length > 0) {
      console.log("\n=== نمونه اخبار تحلیل نشده ===\n");
      sampleResult.rows.forEach((news, index) => {
        console.log(`${index + 1}. ${news.title}`);
        console.log(`   ID: ${news.id}`);
        console.log(`   منبع: ${news.source} - ${news.channel}`);
        console.log(`   تاریخ: ${news.published_at}`);
        console.log(`   Sentiment: ${news.sentiment || "NULL"}`);
        console.log(`   Reasoning: ${news.reasoning || "NULL"}`);
        console.log("");
      });
    }
  } catch (error) {
    console.error("خطا در بررسی اخبار:", error);
  } finally {
    await pool.end();
  }
}

checkUnanalyzedNews();
