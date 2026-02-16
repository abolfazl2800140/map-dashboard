import pg from "pg";

const { Client } = pg;

async function checkNews() {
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
      SELECT COUNT(*) as total,
             source,
             COUNT(*) as count
      FROM news
      GROUP BY source
    `);

    console.log("\n📰 News Statistics:");
    console.log("==================");

    let total = 0;
    result.rows.forEach((row) => {
      console.log(`${row.source}: ${row.count} news`);
      total += parseInt(row.count);
    });

    console.log(`\nTotal: ${total} news`);

    // Show latest 5 news
    const latest = await client.query(`
      SELECT title, source, published_at
      FROM news
      ORDER BY published_at DESC
      LIMIT 5
    `);

    console.log("\n📌 Latest 5 News:");
    console.log("==================");
    latest.rows.forEach((row, i) => {
      console.log(`${i + 1}. ${row.title}`);
      console.log(`   Source: ${row.source}`);
      console.log(
        `   Date: ${new Date(row.published_at).toLocaleString("fa-IR")}`,
      );
      console.log("");
    });

    await client.end();
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

checkNews();
