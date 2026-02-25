import pg from "pg";
const { Client } = pg;

const client = new Client({
  host: "localhost",
  port: 5432,
  database: "news_intelligence",
  user: "postgres",
  password: "Aa@123456@",
});

async function checkAnalysisStatus() {
  try {
    await client.connect();
    console.log("Connected to database\n");

    // چک کردن تعداد کل اخبار
    const totalResult = await client.query(
      "SELECT COUNT(*) as count FROM news",
    );
    console.log(`📊 Total news: ${totalResult.rows[0].count}`);

    // چک کردن اخبار تحلیل شده توسط API
    const analyzedResult = await client.query(`
      SELECT COUNT(*) as count 
      FROM news 
      WHERE metadata->'analysis'->>'analyzedByAPI' = 'true'
    `);
    console.log(
      `✅ Analyzed news (by API ${process.env.ANALYSIS_API_URL || "http://78.39.182.49:8000/analyze"}): ${analyzedResult.rows[0].count}`,
    );

    // چک کردن اخبار تحلیل نشده
    const unanalyzedResult = await client.query(`
      SELECT COUNT(*) as count 
      FROM news 
      WHERE metadata->'analysis'->>'analyzedByAPI' IS NULL
        OR metadata->'analysis'->>'analyzedByAPI' != 'true'
    `);
    console.log(`⏳ Unanalyzed news: ${unanalyzedResult.rows[0].count}`);

    // نمونه از اخبار تحلیل شده توسط API
    console.log("\n📰 Sample of API-analyzed news:");
    const sampleAnalyzed = await client.query(`
      SELECT 
        id,
        title,
        sentiment,
        topic,
        keywords,
        location_name,
        metadata->'analysis'->>'AlertScore' as alert_score,
        metadata->'analysis'->>'analyzedAt' as analyzed_at,
        metadata->'analysis'->>'analyzedByAPI' as analyzed_by_api,
        metadata->'analysis'->>'apiUrl' as api_url
      FROM news 
      WHERE metadata->'analysis'->>'analyzedByAPI' = 'true'
      ORDER BY created_at DESC
      LIMIT 5
    `);

    if (sampleAnalyzed.rows.length === 0) {
      console.log("   No API-analyzed news found yet.");
    } else {
      sampleAnalyzed.rows.forEach((row, index) => {
        console.log(`\n${index + 1}. ${row.title.substring(0, 60)}...`);
        console.log(`   Sentiment: ${row.sentiment}, Topic: ${row.topic}`);
        console.log(`   Alert Score: ${row.alert_score}`);
        console.log(`   Location: ${row.location_name || "N/A"}`);
        console.log(`   Analyzed At: ${row.analyzed_at || "N/A"}`);
        console.log(`   API URL: ${row.api_url || "N/A"}`);
      });
    }

    // نمونه از اخبار تحلیل نشده
    console.log("\n\n⏳ Sample of unanalyzed news:");
    const sampleUnanalyzed = await client.query(`
      SELECT 
        id,
        title,
        sentiment,
        topic,
        created_at
      FROM news 
      WHERE metadata->'analysis'->>'analyzedByAPI' IS NULL
        OR metadata->'analysis'->>'analyzedByAPI' != 'true'
      ORDER BY created_at DESC
      LIMIT 5
    `);

    sampleUnanalyzed.rows.forEach((row, index) => {
      console.log(`\n${index + 1}. ${row.title.substring(0, 60)}...`);
      console.log(
        `   Sentiment: ${row.sentiment || "NULL"}, Topic: ${row.topic || "NULL"}`,
      );
      console.log(`   Created At: ${row.created_at}`);
    });
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await client.end();
  }
}

checkAnalysisStatus();
