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

async function checkAnalyzedNews() {
  try {
    console.log("📊 بررسی اخبار تحلیل شده\n");
    console.log("=".repeat(60));

    // Total analyzed vs unanalyzed
    const statsResult = await pool.query(`
      SELECT 
        COUNT(*) FILTER (WHERE sentiment != 'neutral') as analyzed,
        COUNT(*) FILTER (WHERE sentiment = 'neutral') as unanalyzed,
        COUNT(*) as total
      FROM news
    `);

    const stats = statsResult.rows[0];
    console.log(`\n📈 آمار کلی:`);
    console.log(`   کل اخبار: ${stats.total}`);
    console.log(
      `   تحلیل شده: ${stats.analyzed} (${((stats.analyzed / stats.total) * 100).toFixed(1)}%)`,
    );
    console.log(
      `   تحلیل نشده: ${stats.unanalyzed} (${((stats.unanalyzed / stats.total) * 100).toFixed(1)}%)`,
    );

    // Sentiment distribution
    const sentimentResult = await pool.query(`
      SELECT sentiment, COUNT(*) as count
      FROM news
      WHERE sentiment != 'neutral'
      GROUP BY sentiment
      ORDER BY count DESC
    `);

    if (sentimentResult.rows.length > 0) {
      console.log(`\n😊 توزیع احساسات:`);
      sentimentResult.rows.forEach((row) => {
        const emoji =
          row.sentiment === "positive"
            ? "✅"
            : row.sentiment === "negative"
              ? "❌"
              : "➖";
        console.log(`   ${emoji} ${row.sentiment}: ${row.count}`);
      });
    }

    // Topic distribution
    const topicResult = await pool.query(`
      SELECT topic, COUNT(*) as count
      FROM news
      WHERE sentiment != 'neutral'
      GROUP BY topic
      ORDER BY count DESC
      LIMIT 10
    `);

    if (topicResult.rows.length > 0) {
      console.log(`\n📚 موضوعات تحلیل شده:`);
      topicResult.rows.forEach((row) => {
        console.log(`   ${row.topic}: ${row.count}`);
      });
    }

    // News with location
    const locationResult = await pool.query(`
      SELECT COUNT(*) as count
      FROM news
      WHERE location_name IS NOT NULL
    `);

    console.log(
      `\n📍 اخبار با موقعیت جغرافیایی: ${locationResult.rows[0].count}`,
    );

    // Recent analyzed news
    const recentResult = await pool.query(`
      SELECT 
        title, 
        channel, 
        sentiment, 
        topic,
        location_name,
        keywords,
        metadata->'analysis'->>'AlertScore' as alert_score,
        metadata->'analysis'->>'summary' as summary,
        created_at
      FROM news
      WHERE sentiment != 'neutral'
      ORDER BY created_at DESC
      LIMIT 5
    `);

    if (recentResult.rows.length > 0) {
      console.log(`\n🆕 آخرین اخبار تحلیل شده:\n`);
      recentResult.rows.forEach((row, i) => {
        console.log(
          `${i + 1}. [${row.channel}] ${row.title.substring(0, 60)}...`,
        );
        console.log(`   📊 Sentiment: ${row.sentiment} | Topic: ${row.topic}`);
        if (row.alert_score) {
          console.log(`   ⚠️  Alert Score: ${row.alert_score}`);
        }
        if (row.location_name) {
          console.log(`   📍 Location: ${row.location_name}`);
        }
        if (row.keywords && row.keywords.length > 0) {
          console.log(`   🔑 Keywords: ${row.keywords.slice(0, 5).join(", ")}`);
        }
        if (row.summary) {
          console.log(`   📝 Summary: ${row.summary.substring(0, 100)}...`);
        }
        console.log(`   🕐 ${row.created_at}`);
        console.log("");
      });
    } else {
      console.log(`\n⚠️  هیچ خبر تحلیل شده‌ای یافت نشد!`);
      console.log(`   احتمالاً API هنوز اخبار را تحلیل نکرده است.`);
    }

    // Check if analysis metadata exists
    const metadataResult = await pool.query(`
      SELECT COUNT(*) as count
      FROM news
      WHERE metadata->'analysis' IS NOT NULL
    `);

    console.log(
      `\n🔬 اخبار با metadata تحلیل: ${metadataResult.rows[0].count}`,
    );

    console.log("\n" + "=".repeat(60));
  } catch (error) {
    console.error("❌ خطا:", error.message);
  } finally {
    await pool.end();
  }
}

checkAnalyzedNews();
