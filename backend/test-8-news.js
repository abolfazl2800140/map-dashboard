import axios from "axios";

console.log("🧪 Testing Analysis API with 8 News Items\n");

async function testAnalyze() {
  const url = "http://78.39.182.49:8000/analyze";

  const testData = {
    news: Array.from({ length: 8 }, (_, i) => ({
      id: `test_${i + 1}`,
      title: `خبر تستی شماره ${i + 1}`,
      description: `توضیحات خبر ${i + 1}`,
      content: `محتوای کامل خبر تستی شماره ${i + 1}`,
      source: "test",
      channel: "test_channel",
      publishedAt: new Date().toISOString(),
    })),
  };

  console.log(`Testing: ${url}`);
  console.log(`Sending ${testData.news.length} news items`);
  console.log("Timeout: 60 seconds\n");

  const startTime = Date.now();

  try {
    const response = await axios.post(url, testData, {
      timeout: 60000, // 60 seconds
      headers: {
        "Content-Type": "application/json",
      },
    });

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log("✅ SUCCESS!");
    console.log(`Status: ${response.status}`);
    console.log(`Duration: ${duration} seconds`);
    console.log(
      `Average per news: ${(duration / testData.news.length).toFixed(2)} seconds`,
    );
    console.log(`\nAnalyzed ${response.data.analyzed_news.length} news items`);

    // نمایش نمونه
    console.log(`\nSample result:`);
    console.log(JSON.stringify(response.data.analyzed_news[0], null, 2));
  } catch (error) {
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log("❌ FAILED!");
    console.log(`Duration: ${duration} seconds`);
    console.log(`Error: ${error.message}`);
    console.log(`Code: ${error.code}`);

    if (error.response) {
      console.log(`\nResponse Status: ${error.response.status}`);
      console.log(`Response Data:`, error.response.data);
    }

    if (error.code === "ETIMEDOUT" || error.code === "ECONNABORTED") {
      console.log("\n💡 API is taking too long (>60 seconds for 8 news)");
      console.log("   The API is extremely slow!");
    }
  }
}

testAnalyze();
