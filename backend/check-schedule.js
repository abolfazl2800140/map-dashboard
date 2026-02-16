import pg from "pg";

const { Client } = pg;

async function checkSchedule() {
  const client = new Client({
    host: "localhost",
    port: 5432,
    user: "postgres",
    password: "Aa@123456@",
    database: "news_intelligence",
  });

  try {
    await client.connect();

    const result = await client.query(`
      SELECT 
        name,
        type,
        is_active,
        crawl_interval_minutes,
        last_crawled_at,
        CASE 
          WHEN last_crawled_at IS NULL THEN 'هرگز'
          ELSE to_char(last_crawled_at + (crawl_interval_minutes || ' minutes')::interval, 'HH24:MI:SS')
        END as next_crawl_time
      FROM crawl_sources
      ORDER BY is_active DESC, crawl_interval_minutes ASC
    `);

    console.log("\n⏰ Crawl Schedule:");
    console.log("==================\n");

    result.rows.forEach((row, i) => {
      const status = row.is_active ? "✅ فعال" : "⏸ غیرفعال";
      const lastCrawl = row.last_crawled_at
        ? new Date(row.last_crawled_at).toLocaleTimeString("fa-IR")
        : "هرگز";

      console.log(`${i + 1}. ${row.name} (${row.type})`);
      console.log(`   وضعیت: ${status}`);
      console.log(`   بازه زمانی: هر ${row.crawl_interval_minutes} دقیقه`);
      console.log(`   آخرین crawl: ${lastCrawl}`);
      console.log(`   crawl بعدی: ${row.next_crawl_time}`);
      console.log("");
    });

    // Show current time
    const now = new Date();
    console.log(`⏱️  زمان فعلی: ${now.toLocaleTimeString("fa-IR")}`);
    console.log(`📅 تاریخ: ${now.toLocaleDateString("fa-IR")}`);

    await client.end();
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

checkSchedule();
