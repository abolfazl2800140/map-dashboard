import pg from "pg";

const { Client } = pg;

async function testCrawl() {
  const client = new Client({
    host: "localhost",
    port: 5432,
    user: "postgres",
    password: "Aa@123456@",
    database: "news_intelligence",
  });

  try {
    await client.connect();
    console.log("✅ Connected to database");

    // Sample crawl sources for Iranian news websites
    const crawlSources = [
      {
        name: "ایرنا",
        type: "rss",
        url: "https://www.irna.ir/rss",
        is_active: true,
        crawl_interval_minutes: 15,
      },
      {
        name: "خبرگزاری فارس",
        type: "rss",
        url: "https://www.farsnews.ir/rss",
        is_active: true,
        crawl_interval_minutes: 15,
      },
      {
        name: "تسنیم",
        type: "rss",
        url: "https://www.tasnimnews.com/fa/rss/feed/0/8/0/%D8%A2%D8%AE%D8%B1%DB%8C%D9%86-%D8%A7%D8%AE%D8%A8%D8%A7%D8%B1-%D8%A7%DB%8C%D8%B1%D8%A7%D9%86-%D9%88-%D8%AC%D9%87%D8%A7%D9%86",
        is_active: true,
        crawl_interval_minutes: 15,
      },
      {
        name: "BBC فارسی",
        type: "website",
        url: "https://www.bbc.com/persian",
        is_active: true,
        crawl_interval_minutes: 30,
      },
      {
        name: "رویترز",
        type: "rss",
        url: "https://www.reuters.com/rssfeed/worldNews",
        is_active: true,
        crawl_interval_minutes: 20,
      },
    ];

    console.log("\n📝 Adding crawl sources...");

    for (const source of crawlSources) {
      try {
        // Check if source already exists
        const checkQuery = "SELECT id FROM crawl_sources WHERE name = $1";
        const checkResult = await client.query(checkQuery, [source.name]);

        if (checkResult.rows.length > 0) {
          console.log(`⏭️  Source "${source.name}" already exists, skipping`);
          continue;
        }

        // Insert new source
        const insertQuery = `
          INSERT INTO crawl_sources (name, type, url, is_active, crawl_interval_minutes, metadata)
          VALUES ($1, $2, $3, $4, $5, $6)
          RETURNING id, name, type
        `;

        const result = await client.query(insertQuery, [
          source.name,
          source.type,
          source.url,
          source.is_active,
          source.crawl_interval_minutes,
          JSON.stringify({ addedBy: "test-script" }),
        ]);

        console.log(
          `✅ Added: ${result.rows[0].name} (${result.rows[0].type})`,
        );
      } catch (error) {
        console.error(`❌ Error adding ${source.name}:`, error.message);
      }
    }

    // Display all crawl sources
    console.log("\n📋 Current crawl sources:");
    const listQuery = `
      SELECT id, name, type, url, is_active, crawl_interval_minutes, last_crawled_at
      FROM crawl_sources
      ORDER BY created_at DESC
    `;
    const listResult = await client.query(listQuery);

    listResult.rows.forEach((row, index) => {
      console.log(`\n${index + 1}. ${row.name}`);
      console.log(`   Type: ${row.type}`);
      console.log(`   URL: ${row.url}`);
      console.log(`   Active: ${row.is_active ? "✅" : "❌"}`);
      console.log(`   Interval: ${row.crawl_interval_minutes} minutes`);
      console.log(`   Last Crawled: ${row.last_crawled_at || "Never"}`);
    });

    console.log("\n\n🎯 Next steps:");
    console.log("1. Start your backend server: npm run dev");
    console.log("2. Login as admin (admin@example.com / admin123)");
    console.log("3. Go to Settings > Crawl Sources");
    console.log("4. Click 'Start Crawling' to begin automatic news collection");
    console.log("5. Or use 'Manual Crawl' to test individual sources");

    await client.end();
    console.log("\n✅ Test complete!");
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

testCrawl();
