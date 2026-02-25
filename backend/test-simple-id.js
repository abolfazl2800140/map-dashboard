import axios from "axios";

const API_URL = "http://78.39.182.49:8000/analyze";

console.log("🧪 Testing with Simple ID\n");

const news = {
  id: "news_123",
  title: "تست خبر",
  description: "توضیحات تست",
  content: "محتوای تست",
  source: "rss",
  channel: "تست",
  publishedAt: new Date().toISOString(),
};

console.log("ID:", news.id);
console.log("📤 Sending to API...\n");

try {
  const startTime = Date.now();

  const response = await axios.post(
    API_URL,
    { news: [news] },
    {
      headers: {
        "Content-Type": "application/json",
      },
      timeout: 60000,
    },
  );

  const duration = Date.now() - startTime;

  console.log("✅ SUCCESS!");
  console.log(`⏱️  Duration: ${duration}ms`);
  console.log(`📝 Response:`, JSON.stringify(response.data, null, 2));
} catch (error) {
  console.log("❌ FAILED!");
  console.log(`Error: ${error.message}`);

  if (error.response) {
    console.log(`Status: ${error.response.status}`);
    console.log(`Response:`, error.response.data);
  }
}
