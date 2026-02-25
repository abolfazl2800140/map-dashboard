import axios from "axios";
import Parser from "rss-parser";

const feeds = [
  "https://www.khabaronline.ir/rss",
  "https://www.mehrnews.com/rss",
  "https://www.yjc.ir/fa/rss/allnews",
  "https://www.isna.ir/rss",
  "https://www.irna.ir/rss",
];

async function testFeed(url) {
  console.log(`\n${"=".repeat(60)}`);
  console.log(`Testing: ${url}`);
  console.log("=".repeat(60));

  try {
    // Test 1: Raw HTTP request
    console.log("\n1. Testing raw HTTP request...");
    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Accept: "application/rss+xml, application/xml, text/xml, */*",
      },
      httpsAgent: new (await import("https")).Agent({
        rejectUnauthorized: false,
      }),
    });

    console.log(`✓ HTTP Status: ${response.status}`);
    console.log(`✓ Content-Type: ${response.headers["content-type"]}`);
    console.log(`✓ Content Length: ${response.data.length} bytes`);
    console.log(`✓ First 200 chars: ${response.data.substring(0, 200)}`);

    // Test 2: RSS Parser
    console.log("\n2. Testing RSS Parser...");
    const parser = new Parser({
      timeout: 10000,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
      requestOptions: {
        rejectUnauthorized: false,
      },
      xml2js: {
        strict: false,
        trim: true,
        normalize: true,
        normalizeTags: true,
        explicitArray: false,
      },
    });

    const feed = await parser.parseURL(url);
    console.log(`✓ Feed Title: ${feed.title}`);
    console.log(`✓ Feed Items: ${feed.items.length}`);
    if (feed.items.length > 0) {
      console.log(`✓ First Item: ${feed.items[0].title}`);
    }

    console.log("\n✅ SUCCESS!");
  } catch (error) {
    console.log("\n❌ ERROR:");
    console.log(`   Message: ${error.message}`);
    if (error.response) {
      console.log(`   HTTP Status: ${error.response.status}`);
      console.log(`   Response: ${error.response.data?.substring(0, 200)}`);
    }
    if (error.code) {
      console.log(`   Code: ${error.code}`);
    }
  }
}

async function main() {
  console.log("🔍 RSS Feed Diagnostic Tool");
  console.log("Testing RSS feeds with VPN connection...\n");

  for (const feed of feeds) {
    await testFeed(feed);
    await new Promise((resolve) => setTimeout(resolve, 2000)); // Wait 2s between tests
  }

  console.log("\n" + "=".repeat(60));
  console.log("Testing completed!");
  console.log("=".repeat(60));
}

main().catch(console.error);
