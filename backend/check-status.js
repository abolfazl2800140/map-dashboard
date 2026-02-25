import pg from "pg";

const { Pool } = pg;

const pool = new Pool({
  host: "localhost",
  port: 5432,
  database: "news_intelligence",
  user: "postgres",
  password: "Aa@123456@",
});

async function checkStatus() {
  try {
    const result = await pool.query(`
      SELECT status, COUNT(*) as count 
      FROM news 
      GROUP BY status 
      ORDER BY status
    `);

    console.log("=== News Status ===");
    result.rows.forEach((row) => {
      console.log(`${row.status}: ${row.count}`);
    });

    // Show sample analyzed news
    const analyzed = await pool.query(`
      SELECT id, title, status, analysis_attempts, last_error
      FROM news 
      WHERE status IN ('analyzed', 'failed')
      ORDER BY updated_at DESC
      LIMIT 5
    `);

    if (analyzed.rows.length > 0) {
      console.log("\n=== Sample Results ===");
      analyzed.rows.forEach((n) => {
        console.log(`\n${n.title.substring(0, 60)}...`);
        console.log(`  Status: ${n.status}`);
        console.log(`  Attempts: ${n.analysis_attempts}`);
        if (n.last_error) {
          console.log(`  Error: ${n.last_error.substring(0, 100)}...`);
        }
      });
    }
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await pool.end();
  }
}

checkStatus();
