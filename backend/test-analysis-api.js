import axios from "axios";

const API_URL = "http://78.39.182.49:8000/analyze";

// تست با یک خبر ساده
const singleNews = {
  news: [
    {
      id: "test_1",
      title: "تست خبر",
      description: "این یک خبر تستی است",
      content: "محتوای کامل خبر تستی برای بررسی عملکرد API",
      source: "rss",
      channel: "تست",
      publishedAt: new Date().toISOString(),
    },
  ],
};

// تست با چند خبر
const multipleNews = {
  news: [
    {
      id: "test_1",
      title: "خبر اول",
      description: "توضیحات خبر اول",
      content: "محتوای کامل خبر اول",
      source: "rss",
      channel: "تست",
      publishedAt: new Date().toISOString(),
    },
    {
      id: "test_2",
      title: "خبر دوم",
      description: "توضیحات خبر دوم",
      content: "محتوای کامل خبر دوم",
      source: "rss",
      channel: "تست",
      publishedAt: new Date().toISOString(),
    },
  ],
};

async function testAPI(testName, payload) {
  console.log(`\n${"=".repeat(50)}`);
  console.log(`🧪 ${testName}`);
  console.log(`${"=".repeat(50)}`);
  console.log(`📊 Payload size: ${JSON.stringify(payload).length} bytes`);
  console.log(`📰 News count: ${payload.news.length}`);

  try {
    console.log(`\n⏳ Sending request to ${API_URL}...`);
    const startTime = Date.now();

    const response = await axios.post(API_URL, payload, {
      headers: {
        "Content-Type": "application/json",
      },
      timeout: 30000, // 30 seconds
    });

    const duration = Date.now() - startTime;

    console.log(`\n✅ SUCCESS!`);
    console.log(`⏱️  Duration: ${duration}ms`);
    console.log(`📊 Status: ${response.status}`);
    console.log(`📝 Response:`, JSON.stringify(response.data, null, 2));
  } catch (error) {
    console.log(`\n❌ FAILED!`);
    console.log(`Error: ${error.message}`);

    if (error.response) {
      console.log(`Status: ${error.response.status}`);
      console.log(`Response:`, error.response.data);
    } else if (error.code === "ETIMEDOUT") {
      console.log("⏱️  Request timed out");
    } else if (error.code === "ECONNREFUSED") {
      console.log("🔌 Connection refused - API server might not be running");
    }
  }
}

async function runTests() {
  console.log("🚀 Starting Analysis API Tests\n");

  // Test 1: Single news item
  await testAPI("Test 1: Single News Item", singleNews);

  // Wait a bit between tests
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // Test 2: Multiple news items
  await testAPI("Test 2: Multiple News Items", multipleNews);

  console.log(`\n${"=".repeat(50)}`);
  console.log("✨ Tests completed");
  console.log(`${"=".repeat(50)}\n`);
}

runTests();
