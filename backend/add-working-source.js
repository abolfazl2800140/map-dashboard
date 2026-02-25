import pg from "pg";
import { v4 as uuidv4 } from "uuid";

const { Pool } = pg;

const pool = new Pool({
  host: "localhost",
  port: 5432,
  database: "news_intelligence",
  user: "postgres",
  password: "Aa@123456@",
});

async function addSource() {
  try {
    // Add BBC Persian RSS feed (usually reliable)
    const id = uuidv4();
    const result = await pool.query(
      "INSERT INTO crawl_sources (id, name, type, url, is_active) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [id, "BBC فارسی", "rss", "https://www.bbc.com/persian/index.xml", true],
    );

    console.log("Source added successfully:");
    console.log(JSON.stringify(result.rows[0], null, 2));
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await pool.end();
  }
}

addSource();
