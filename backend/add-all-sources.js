import pg from "pg";
const { Client } = pg;

const client = new Client({
  host: "localhost",
  port: 5432,
  database: "news_intelligence",
  user: "postgres",
  password: "Aa@123456@",
});

const sources = [
  {
    name: "ایرنا",
    type: "rss",
    url: "https://www.irna.ir/rss",
  },
  {
    name: "مهر",
    type: "rss",
    url: "https://www.mehrnews.com/rss",
  },
  {
    name: "ایسنا",
    type: "rss",
    url: "https://www.isna.ir/rss",
  },
  {
    name: "تسنیم",
    type: "rss",
    url: "https://www.tasnimnews.com/fa/rss/feed/0/8/0/%D8%A2%D8%AE%D8%B1%DB%8C%D9%86-%D8%A7%D8%AE%D8%A8%D8%A7%D8%B1",
  },
  {
    name: "فارس",
    type: "rss",
    url: "https://www.farsnews.ir/rss",
  },
  {
    name: "خبر آنلاین",
    type: "rss",
    url: "https://www.khabaronline.ir/rss",
  },
  {
    name: "باشگاه خبرنگاران جوان",
    type: "rss",
    url: "https://www.yjc.ir/fa/rss/allnews",
  },
];

async function addAllSources() {
  try {
    console.log("🔌 Connecting to database...");
    await client.connect();
    console.log("✅ Connected!\n");

    console.log("🗑️  Clearing existing sources...");
    await client.query("DELETE FROM crawl_sources");
    console.log("✅ Cleared!\n");

    console.log("➕ Adding sources...\n");

    for (const source of sources) {
      try {
        await client.query(
          `INSERT INTO crawl_sources (name, type, url, is_active, config)
           VALUES ($1, $2, $3, true, '{}')`,
          [source.name, source.type, source.url],
        );
        console.log(`✅ Added: ${source.name}`);
      } catch (error) {
        console.log(`❌ Failed to add ${source.name}: ${error.message}`);
      }
    }

    console.log("\n📊 Final sources:");
    const result = await client.query(
      "SELECT name, type, url, is_active FROM crawl_sources ORDER BY name",
    );

    result.rows.forEach((source) => {
      const status = source.is_active ? "✅" : "❌";
      console.log(`${status} ${source.name}`);
      console.log(`   URL: ${source.url}`);
    });

    console.log(`\n✨ Total: ${result.rowCount} sources added!`);
  } catch (error) {
    console.error("❌ Error:", error.message);
  } finally {
    await client.end();
    console.log("\n🔌 Disconnected from database");
  }
}

addAllSources();
