import pg from "pg";
import Parser from "rss-parser";
import axios from "axios";

const { Pool } = pg;

const pool = new Pool({
  host: "localhost",
  port: 5432,
  database: "news_intelligence",
  user: "postgres",
  password: "Aa@123456@",
});

const parser = new Parser({
  timeout: 30000,
  headers: {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    Accept: "application/rss+xml, application/xml, text/xml, */*",
    "Accept-Language": "fa-IR,fa;q=0.9,en-US;q=0.8,en;q=0.7",
    "Accept-Encoding": "gzip, deflate",
  },
});

async function manualCrawl() {
  try {
    console.log("=== Manual Crawl Test ===\n");

    // Get BBC Persian source
    const sourceResult = await pool.query(
      "SELECT * FROM crawl_sources WHERE name = 'BBC فارسی' AND is_active = true",
    );

    if (sourceResult.rows.length === 0) {
      console.log("BBC Persian source not found");
      return;
    }

    const source = sourceResult.rows[0];
    console.log(`Crawling: ${source.name}`);
    console.log(`URL: ${source.url}\n`);

    // Parse RSS feed
    console.log("Fetching RSS feed...");
    const feed = await parser.parseURL(source.url);
    console.log(`Found ${feed.items.length} items\n`);

    let savedCount = 0;
    let queuedCount = 0;

    // Process first 5 items
    const itemsToProcess = feed.items.slice(0, 5);
    console.log(`Processing first ${itemsToProcess.length} items...\n`);

    for (const item of itemsToProcess) {
      try {
        const title = item.title || "No title";
        const description =
          item.contentSnippet || item.content || item.description || "";
        const url = item.link || "";
        const publishedAt = item.pubDate ? new Date(item.pubDate) : new Date();

        console.log(`- ${title.substring(0, 60)}...`);

        // Save to database with status='pending'
        const insertResult = await pool.query(
          `
          INSERT INTO news (
            original_id, source, title, description, url, 
            published_at, status, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
          ON CONFLICT (original_id, source) DO NOTHING
          RETURNING id
        `,
          [
            url, // using URL as original_id
            source.name,
            title,
            description.substring(0, 500),
            url,
            publishedAt,
            "pending",
          ],
        );

        if (insertResult.rows.length > 0) {
          savedCount++;
          const newsId = insertResult.rows[0].id;

          // Add to Redis queue
          try {
            await axios.post(
              "http://localhost:3001/api/analysis/queue",
              {
                newsId: newsId,
              },
              {
                timeout: 5000,
                validateStatus: () => true,
              },
            );
            queuedCount++;
            console.log(`  ✓ Saved and queued (ID: ${newsId})`);
          } catch (queueError) {
            console.log(`  ✓ Saved but queue failed: ${queueError.message}`);
          }
        } else {
          console.log(`  - Already exists`);
        }
      } catch (itemError) {
        console.log(`  ✗ Error: ${itemError.message}`);
      }
    }

    console.log(`\n=== Summary ===`);
    console.log(`Saved: ${savedCount} news items`);
    console.log(`Queued: ${queuedCount} for analysis`);

    // Check database status
    console.log(`\n=== Database Status ===`);
    const statusResult = await pool.query(`
      SELECT status, COUNT(*) as count 
      FROM news 
      GROUP BY status 
      ORDER BY status
    `);
    statusResult.rows.forEach((r) => {
      console.log(`${r.status}: ${r.count}`);
    });
  } catch (error) {
    console.error("Error:", error.message);
    console.error(error.stack);
  } finally {
    await pool.end();
  }
}

manualCrawl();
