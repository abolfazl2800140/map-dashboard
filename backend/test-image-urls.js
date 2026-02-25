import pg from "pg";
import axios from "axios";

const { Pool } = pg;

const pool = new Pool({
  host: "localhost",
  port: 5432,
  database: "news_intelligence",
  user: "postgres",
  password: "Aa@123456@",
});

async function testImageUrls() {
  try {
    // Get sample news with images
    const result = await pool.query(`
      SELECT id, title, image_url 
      FROM news 
      WHERE image_url IS NOT NULL AND image_url != ''
      LIMIT 10
    `);

    console.log(`Testing ${result.rows.length} image URLs...\n`);

    let successCount = 0;
    let failCount = 0;

    for (const news of result.rows) {
      try {
        const response = await axios.head(news.image_url, {
          timeout: 5000,
          validateStatus: (status) => status < 500,
        });

        if (response.status === 200) {
          console.log(`✓ ${news.title.substring(0, 50)}...`);
          console.log(
            `  Status: ${response.status}, Type: ${response.headers["content-type"]}`,
          );
          successCount++;
        } else {
          console.log(`✗ ${news.title.substring(0, 50)}...`);
          console.log(`  Status: ${response.status}`);
          failCount++;
        }
      } catch (error) {
        console.log(`✗ ${news.title.substring(0, 50)}...`);
        console.log(`  Error: ${error.message}`);
        failCount++;
      }
      console.log("");
    }

    console.log(`\n=== Summary ===`);
    console.log(`Success: ${successCount}`);
    console.log(`Failed: ${failCount}`);
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await pool.end();
  }
}

testImageUrls();
