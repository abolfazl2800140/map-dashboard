import pg from "pg";
import { Queue } from "bullmq";
import Redis from "ioredis";

const { Pool } = pg;

const pool = new Pool({
  host: "localhost",
  port: 5432,
  database: "news_intelligence",
  user: "postgres",
  password: "Aa@123456@",
});

const redis = new Redis({
  host: "localhost",
  port: 6379,
  maxRetriesPerRequest: null,
});

const analysisQueue = new Queue("analysisQueue", { connection: redis });

async function requeuePendingNews() {
  try {
    console.log("=== Requeue Pending News ===\n");

    // 1. Clean failed jobs from Redis
    console.log("1. Cleaning failed jobs from Redis...");
    const failedJobs = await analysisQueue.getFailed();
    console.log(`   Found ${failedJobs.length} failed jobs`);

    for (const job of failedJobs) {
      await job.remove();
    }
    console.log(`   ✓ Removed all failed jobs\n`);

    // 2. Get pending news
    console.log("2. Getting pending news from database...");
    const result = await pool.query(`
      SELECT id, title 
      FROM news 
      WHERE status = 'pending' 
      ORDER BY created_at DESC
      LIMIT 10
    `);
    console.log(`   Found ${result.rows.length} pending news\n`);

    // 3. Add to queue
    console.log("3. Adding to queue...");
    let queuedCount = 0;

    for (const news of result.rows) {
      try {
        await analysisQueue.add(
          `analysis-${news.id}`,
          { newsId: news.id },
          {
            attempts: 3,
            backoff: {
              type: "exponential",
              delay: 2000,
            },
            removeOnComplete: { count: 100 },
            removeOnFail: { count: 500 },
          },
        );
        queuedCount++;
        console.log(`   ✓ Queued: ${news.title.substring(0, 50)}...`);
      } catch (error) {
        console.log(`   ✗ Failed to queue: ${error.message}`);
      }
    }

    console.log(`\n=== Summary ===`);
    console.log(`Queued: ${queuedCount} news items`);

    // 4. Check queue status
    console.log(`\n=== Queue Status ===`);
    const waiting = await analysisQueue.getWaitingCount();
    const active = await analysisQueue.getActiveCount();
    const failed = await analysisQueue.getFailedCount();

    console.log(`Waiting: ${waiting}`);
    console.log(`Active: ${active}`);
    console.log(`Failed: ${failed}`);
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await analysisQueue.close();
    await pool.end();
    await redis.quit();
  }
}

requeuePendingNews();
