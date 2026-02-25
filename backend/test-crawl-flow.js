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

async function testCrawlFlow() {
  console.log("=== Testing Complete Crawl Flow ===\n");

  try {
    // 1. Check current news count
    console.log("1. Checking current news count...");
    const countResult = await pool.query("SELECT COUNT(*) as total FROM news");
    console.log(`   Current news count: ${countResult.rows[0].total}\n`);

    // 2. Check crawl sources
    console.log("2. Checking crawl sources...");
    const sourcesResult = await pool.query(
      "SELECT id, name, type, url, is_active FROM crawl_sources",
    );
    console.log(`   Active sources: ${sourcesResult.rows.length}`);
    sourcesResult.rows.forEach((s) => {
      console.log(
        `   - ${s.name} (${s.type}): ${s.url} [${s.is_active ? "ACTIVE" : "INACTIVE"}]`,
      );
    });
    console.log("");

    // 3. Trigger manual crawl
    console.log("3. Triggering manual crawl...");
    try {
      const crawlResponse = await axios.post(
        "http://localhost:3001/api/crawl/start",
        {},
        {
          timeout: 5000,
          validateStatus: () => true,
        },
      );
      console.log(`   Crawl API response: ${crawlResponse.status}`);
      if (crawlResponse.data) {
        console.log(
          `   Response:`,
          JSON.stringify(crawlResponse.data, null, 2),
        );
      }
    } catch (e) {
      console.log(`   Crawl API error: ${e.message}`);
    }
    console.log("");

    // 4. Wait a bit for crawl to complete
    console.log("4. Waiting 10 seconds for crawl to complete...");
    await new Promise((resolve) => setTimeout(resolve, 10000));
    console.log("");

    // 5. Check news count again
    console.log("5. Checking news count after crawl...");
    const newCountResult = await pool.query(
      "SELECT COUNT(*) as total FROM news",
    );
    console.log(`   New news count: ${newCountResult.rows[0].total}`);
    console.log(
      `   News added: ${newCountResult.rows[0].total - countResult.rows[0].total}\n`,
    );

    // 6. Check news by status
    console.log("6. Checking news by status...");
    const statusResult = await pool.query(`
      SELECT status, COUNT(*) as count 
      FROM news 
      GROUP BY status 
      ORDER BY status
    `);
    if (statusResult.rows.length > 0) {
      statusResult.rows.forEach((r) => {
        console.log(`   ${r.status}: ${r.count}`);
      });
    } else {
      console.log("   No news found");
    }
    console.log("");

    // 7. Check queue status
    console.log("7. Checking Redis queue status...");
    try {
      const healthResponse = await axios.get(
        "http://localhost:3001/api/health",
        {
          validateStatus: () => true,
        },
      );
      if (
        healthResponse.data &&
        healthResponse.data.checks &&
        healthResponse.data.checks.queue
      ) {
        const queue = healthResponse.data.checks.queue;
        console.log(`   Waiting: ${queue.waiting}`);
        console.log(`   Active: ${queue.active}`);
        console.log(`   Failed: ${queue.failed}`);
        console.log(`   Delayed: ${queue.delayed}`);
      }
    } catch (e) {
      console.log(`   Health check error: ${e.message}`);
    }
    console.log("");

    // 8. Check worker status
    console.log("8. Checking worker status...");
    const workerResult = await pool.query(`
      SELECT worker_id, status, last_seen_at, jobs_processed, jobs_failed 
      FROM worker_health 
      ORDER BY last_seen_at DESC
    `);
    if (workerResult.rows.length > 0) {
      workerResult.rows.forEach((w) => {
        const lastSeen = new Date(w.last_seen_at);
        const secondsAgo = Math.floor((Date.now() - lastSeen.getTime()) / 1000);
        console.log(
          `   ${w.worker_id}: ${w.status} (last seen ${secondsAgo}s ago)`,
        );
        console.log(
          `     Jobs: ${w.jobs_processed} processed, ${w.jobs_failed} failed`,
        );
      });
    } else {
      console.log("   No workers found");
    }
    console.log("");

    // 9. Show sample news
    console.log("9. Sample news (latest 3)...");
    const newsResult = await pool.query(`
      SELECT id, title, status, analysis_attempts, created_at 
      FROM news 
      ORDER BY created_at DESC 
      LIMIT 3
    `);
    if (newsResult.rows.length > 0) {
      newsResult.rows.forEach((n) => {
        console.log(`   - ${n.title.substring(0, 60)}...`);
        console.log(
          `     Status: ${n.status}, Attempts: ${n.analysis_attempts}, Created: ${n.created_at}`,
        );
      });
    } else {
      console.log("   No news found");
    }
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await pool.end();
  }
}

testCrawlFlow();
