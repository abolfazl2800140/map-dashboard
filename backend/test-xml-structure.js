import axios from "axios";
import { parseStringPromise } from "xml2js";

async function analyzeXML(url) {
  console.log(`\n${"=".repeat(60)}`);
  console.log(`Analyzing: ${url}`);
  console.log("=".repeat(60));

  try {
    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
      httpsAgent: new (await import("https")).Agent({
        rejectUnauthorized: false,
      }),
    });

    const xml = response.data;

    // Parse with xml2js
    const result = await parseStringPromise(xml, {
      trim: true,
      normalize: true,
      normalizeTags: true,
      explicitArray: false,
      mergeAttrs: true,
    });

    console.log("\n📋 XML Structure:");
    console.log(JSON.stringify(result, null, 2).substring(0, 1500));

    // Try to find items
    if (result.rss?.channel?.item) {
      const items = Array.isArray(result.rss.channel.item)
        ? result.rss.channel.item
        : [result.rss.channel.item];

      console.log(`\n✓ Found ${items.length} items`);
      if (items.length > 0) {
        console.log("\n📰 First Item:");
        console.log(JSON.stringify(items[0], null, 2).substring(0, 800));
      }
    }
  } catch (error) {
    console.log(`\n❌ Error: ${error.message}`);
  }
}

async function main() {
  const feeds = [
    "https://www.khabaronline.ir/rss",
    "https://www.mehrnews.com/rss",
  ];

  for (const feed of feeds) {
    await analyzeXML(feed);
  }
}

main().catch(console.error);
