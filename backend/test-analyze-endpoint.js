import axios from "axios";

console.log("🧪 Testing Analysis API Endpoint\n");

async function testAnalyze() {
  const url = "http://78.39.182.49:8000/analyze";

  const testData = {
    news: [
      {
        id: "test_1",
        title: "تست خبر اول",
        description: "این یک خبر تستی است",
        content: "محتوای کامل خبر تستی",
        source: "test",
        channel: "test_channel",
        publishedAt: new Date().toISOString(),
      },
    ],
  };

  console.log(`Testing: ${url}`);
  console.log(`Sending ${testData.news.length} news item(s)`);
  console.log("Timeout: 30 seconds\n");

  const startTime = Date.now();

  try {
    const response = await axios.post(url, testData, {
      timeout: 30000, // 30 seconds
      headers: {
        "Content-Type": "application/json",
      },
    });

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log("✅ SUCCESS!");
    console.log(`Status: ${response.status}`);
    console.log(`Duration: ${duration} seconds`);
    console.log(`\nResponse:`);
    console.log(JSON.stringify(response.data, null, 2));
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
      console.log("\n💡 API is taking too long to respond (>30 seconds)");
      console.log("   This means the API is very slow or stuck");
    }
  }
}

testAnalyze();
