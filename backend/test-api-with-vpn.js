import axios from "axios";
import { Agent as HttpAgent } from "http";

console.log("🧪 Testing Analysis API with VPN workaround...\n");

// ایجاد axios instance با تنظیمات خاص
const axiosInstance = axios.create({
  httpAgent: new HttpAgent({
    keepAlive: true,
    family: 4, // Force IPv4
  }),
  maxRedirects: 5,
  validateStatus: (status) => status < 500,
});

async function testConnection() {
  const apiUrl = "http://78.39.182.49:8000";

  console.log("1️⃣ Testing basic connection...");
  try {
    const response = await axiosInstance.get(`${apiUrl}/docs`, {
      timeout: 10000,
    });
    console.log(`   ✅ Connection successful! Status: ${response.status}\n`);
  } catch (error) {
    console.log(`   ❌ Connection failed: ${error.message}\n`);
    return false;
  }

  return true;
}

async function testAnalyzeEndpoint() {
  const apiUrl = "http://78.39.182.49:8000/analyze";

  console.log("2️⃣ Testing /analyze endpoint...");

  const testNews = [
    {
      id: "test-1",
      title: "زلزله شدید در تهران",
      description: "یک زلزله ۵.۵ ریشتری صبح امروز تهران را لرزاند",
      content:
        "زلزله شدیدی با قدرت ۵.۵ ریشتر صبح امروز ساعت ۸ صبح در شمال تهران احساس شد.",
      source: "rss",
      channel: "ایسنا",
      publishedAt: new Date().toISOString(),
    },
  ];

  try {
    console.log(`   📤 Sending ${testNews.length} news item(s)...`);
    const startTime = Date.now();

    const response = await axiosInstance.post(
      apiUrl,
      { news: testNews },
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 120000, // 2 minutes
      },
    );

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log(`   ✅ Analysis completed in ${duration}s`);
    console.log(`   📊 Status: ${response.status}`);

    if (response.data.analyzed_news) {
      console.log(
        `   📰 Analyzed news count: ${response.data.analyzed_news.length}`,
      );

      const news = response.data.analyzed_news[0];
      console.log(`\n   📋 Sample result:`);
      console.log(`      Sentiment: ${news.sentiment}`);
      console.log(`      Topic: ${news.topic}`);
      console.log(`      Alert Score: ${news.AlertScore}`);
      console.log(`      Keywords: ${news.keywords?.join(", ")}`);
      if (news.location) {
        console.log(`      Location: ${news.location.name}`);
      }
    }

    return true;
  } catch (error) {
    console.log(`   ❌ Analysis failed:`);
    if (error.response) {
      console.log(`      Status: ${error.response.status}`);
      console.log(`      Data:`, error.response.data);
    } else if (error.code === "ECONNREFUSED") {
      console.log(`      Connection refused - API server might be down`);
    } else if (error.code === "ETIMEDOUT") {
      console.log(`      Connection timeout - check network/VPN`);
    } else {
      console.log(`      Error: ${error.message}`);
    }
    return false;
  }
}

async function main() {
  console.log("🔍 VPN Status: Checking if VPN is active...");
  console.log("   (If you can access international sites, VPN is ON)\n");

  const connected = await testConnection();

  if (connected) {
    await testAnalyzeEndpoint();
  } else {
    console.log("\n💡 Troubleshooting tips:");
    console.log("   1. Make sure the API server is running");
    console.log(
      "   2. Check if 78.39.182.49:8000 is accessible from your network",
    );
    console.log("   3. Try temporarily disabling VPN");
    console.log("   4. Check firewall settings");
  }

  console.log("\n" + "=".repeat(60));
}

main();
