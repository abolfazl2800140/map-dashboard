import pg from "pg";

const { Pool } = pg;

const pool = new Pool({
  host: "localhost",
  port: 5432,
  database: "news_intelligence",
  user: "postgres",
  password: "Aa@123456@",
});

async function checkImages() {
  try {
    // Check total news
    const totalResult = await pool.query("SELECT COUNT(*) as total FROM news");
    console.log(`Total news: ${totalResult.rows[0].total}\n`);

    // Check news with images
    const withImagesResult = await pool.query(
      "SELECT COUNT(*) as count FROM news WHERE image_url IS NOT NULL AND image_url != ''",
    );
    console.log(`News with images: ${withImagesResult.rows[0].count}`);

    // Check news without images
    const withoutImagesResult = await pool.query(
      "SELECT COUNT(*) as count FROM news WHERE image_url IS NULL OR image_url = ''",
    );
    console.log(`News without images: ${withoutImagesResult.rows[0].count}\n`);

    // Sample news with images
    console.log("=== Sample news WITH images ===");
    const withImages = await pool.query(
      "SELECT id, title, image_url FROM news WHERE image_url IS NOT NULL AND image_url != '' LIMIT 5",
    );
    withImages.rows.forEach((n) => {
      console.log(`\nTitle: ${n.title.substring(0, 60)}...`);
      console.log(`Image: ${n.image_url}`);
    });

    // Sample news without images
    console.log("\n\n=== Sample news WITHOUT images ===");
    const withoutImages = await pool.query(
      "SELECT id, title, source_url FROM news WHERE image_url IS NULL OR image_url = '' LIMIT 5",
    );
    withoutImages.rows.forEach((n) => {
      console.log(`\nTitle: ${n.title.substring(0, 60)}...`);
      console.log(`Source URL: ${n.source_url}`);
    });
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await pool.end();
  }
}

checkImages();
