import pg from "pg";

const { Client } = pg;

async function clearNews() {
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

    // Delete related records first (to avoid foreign key constraint errors)
    const deleteEdits = await client.query("DELETE FROM user_news_edits");
    console.log(`✅ Deleted ${deleteEdits.rowCount} user edits`);

    // Delete all news
    const deleteResult = await client.query("DELETE FROM news");
    console.log(`✅ Deleted ${deleteResult.rowCount} news items`);

    await client.end();
    console.log("✅ Cleanup complete!");
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

clearNews();
