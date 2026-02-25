import axios from "axios";

const API_URL = "http://78.39.182.49:8000/analyze";
const BATCH_SIZE = 5;

// ایجاد 15 خبر تستی
function createTestNews(count) {
  const news = [];
  for (let i = 1; i <= count; i++) {
    news.push({
      id: `test_${i}`,
      title: `خبر شماره ${i}`,
      description: `توضیحات خبر شماره ${i}`,
      content: `محتوای کامل خبر شماره ${i}`,
      source: "rss",
      channel: "تست",
      publishedAt: new Date().toISOString(),
    });
  }
  return news;
}

async function testBatching() {
  console.log("🚀 Testing Batching Strategy\n");

  const allNews = createTestNews(15);
  console.log(`📰 Created ${allNews.length} test news items`);

  // تقسیم به batch ها
  const batches = [];
  for (let i = 0; i < allNews.length; i += BATCH_SIZE) {
    batches.push(allNews.slice(i, i + BATCH_SIZE));
  }

  console.log(
    `📦 Split into ${batches.length} batches of max ${BATCH_SIZE} items\n`,
  );

  const allResults = [];
  let successCount = 0;
  let failCount = 0;

  for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
    const batch = batches[batchIndex];

    console.log(`${"=".repeat(50)}`);
    console.log(`📦 Batch ${batchIndex + 1}/${batches.length}`);
    console.log(`${"=".repeat(50)}`);
    console.log(`Items: ${batch.length}`);
    console.log(
      `Payload size: ${JSON.stringify({ news: batch }).length} bytes`,
    );

    try {
      console.log(`⏳ Sending to API...`);
      const startTime = Date.now();

      const response = await axios.post(
        API_URL,
        { news: batch },
        {
          headers: {
            "Content-Type": "application/json",
          },
          timeout: 30000,
        },
      );

      const duration = Date.now() - startTime;

      console.log(`✅ SUCCESS!`);
      console.log(`⏱️  Duration: ${duration}ms`);
      console.log(`📊 Analyzed: ${response.data.analyzed_news.length} items`);

      allResults.push(...response.data.analyzed_news);
      successCount++;

      // کمی صبر کنیم بین batch ها
      if (batchIndex < batches.length - 1) {
        console.log(`⏸️  Waiting 1 second before next batch...\n`);
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    } catch (error) {
      console.log(`❌ FAILED!`);
      console.log(`Error: ${error.message}`);
      if (error.response) {
        console.log(`Status: ${error.response.status}`);
      }
      failCount++;
    }
  }

  console.log(`\n${"=".repeat(50)}`);
  console.log("📊 Summary");
  console.log(`${"=".repeat(50)}`);
  console.log(`Total news items: ${allNews.length}`);
  console.log(`Total batches: ${batches.length}`);
  console.log(`Successful batches: ${successCount}`);
  console.log(`Failed batches: ${failCount}`);
  console.log(`Total analyzed: ${allResults.length}`);
  console.log(`${"=".repeat(50)}\n`);

  if (allResults.length === allNews.length) {
    console.log("✨ All news items were successfully analyzed!");
  } else {
    console.log(
      `⚠️  Some items were not analyzed (${allNews.length - allResults.length} missing)`,
    );
  }
}

testBatching();
