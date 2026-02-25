import { RSSCrawler } from "./dist/services/rssCrawler.js";

async function test() {
  console.log("🧪 Testing new RSS Crawler...\n");

  const crawler = new RSSCrawler();

  try {
    const count = await crawler.crawlRSSFeed(
      "https://www.mehrnews.com/rss",
      "مهر - تست",
    );

    console.log(`\n✅ Successfully crawled ${count} new items`);
  } catch (error) {
    console.error(`\n❌ Error: ${error.message}`);
  }
}

test();
