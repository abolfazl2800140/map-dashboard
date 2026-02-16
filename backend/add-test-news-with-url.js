import pkg from "pg";
const { Pool } = pkg;
import dotenv from "dotenv";

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432"),
  database: process.env.DB_NAME || "news_map",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "password",
});

async function addTestNews() {
  const client = await pool.connect();

  try {
    console.log("Adding test news with source URL...");

    const result = await client.query(
      `
      INSERT INTO news (
        title, description, source, channel, sentiment, topic,
        image_url, source_url,
        location_lat, location_lng, location_name, location_city, location_country,
        published_at, engagement_score
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15
      ) RETURNING id, title, source_url
    `,
      [
        "خبر تستی با لینک منبع",
        "این یک خبر تستی است که برای آزمایش نمایش لینک منبع اضافه شده است. این خبر شامل لینک کامل به منبع اصلی می‌باشد.",
        "news_agency",
        "ایرنا",
        "neutral",
        "social",
        "https://picsum.photos/seed/test/400/300",
        "https://www.irna.ir/news/85368925/خبر-تستی-با-لینک-منبع",
        35.6892,
        51.389,
        "تهران",
        "تهران",
        "Iran",
        new Date(),
        100,
      ],
    );

    console.log("✓ Test news added successfully:");
    console.log(`  ID: ${result.rows[0].id}`);
    console.log(`  Title: ${result.rows[0].title}`);
    console.log(`  URL: ${result.rows[0].source_url}`);
  } catch (error) {
    console.error("Error adding test news:", error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

addTestNews()
  .then(() => {
    console.log("\n✓ Test completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n✗ Test failed:", error);
    process.exit(1);
  });
