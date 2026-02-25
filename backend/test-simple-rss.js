import Parser from "rss-parser";

const parser = new Parser({
  timeout: 10000,
  headers: {
    "User-Agent": "Mozilla/5.0",
  },
});

const feeds = [
  {
    name: "Tasnim",
    url: "https://www.tasnimnews.com/fa/rss/feed/0/8/0/%D8%A2%D8%AE%D8%B1%DB%8C%D9%86-%D8%A7%D8%AE%D8%A8%D8%A7%D8%B1-%D8%AA%D8%B3%D9%86%DB%8C%D9%85",
  },
  { name: "Mehr", url: "https://www.mehrnews.com/rss" },
  { name: "IRNA", url: "https://www.irna.ir/rss" },
];

async function testFeeds() {
  for (const feed of feeds) {
    try {
      console.log(`\nTesting ${feed.name}...`);
      console.log(`URL: ${feed.url}`);
      const result = await parser.parseURL(feed.url);
      console.log(`✓ Success! Found ${result.items.length} items`);
      if (result.items.length > 0) {
        console.log(
          `  First item: ${result.items[0].title?.substring(0, 60)}...`,
        );
      }
    } catch (error) {
      console.log(`✗ Failed: ${error.message}`);
    }
  }
}

testFeeds();
